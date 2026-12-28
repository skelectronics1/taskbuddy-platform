-- Admin-controlled Partner skill grants. Document approval and skill eligibility are separate decisions.
begin;

create table if not exists public.partner_approved_skill_grants (
 id uuid primary key default gen_random_uuid(),
 partner_user_id uuid not null references auth.users(id) on delete cascade,
 source_skill_document_id uuid references public.partner_skill_documents(id) on delete set null,
 service_category_id uuid references public.service_categories(id) on delete set null,
 approved_skill_name text not null check(char_length(trim(approved_skill_name)) between 2 and 120),
 grant_status text not null default 'active' check(grant_status in ('active','suspended','revoked','expired')),
 granted_by uuid not null references auth.users(id),
 grant_reason text not null check(char_length(trim(grant_reason)) between 8 and 1000),
 granted_at timestamptz not null default now(),
 valid_until timestamptz,
 updated_by uuid references auth.users(id),
 change_reason text,
 updated_at timestamptz not null default now(),
 unique(partner_user_id,approved_skill_name),
 check(valid_until is null or valid_until>granted_at)
);
create index if not exists partner_skill_grants_active_idx
 on public.partner_approved_skill_grants(partner_user_id,grant_status,valid_until);
create index if not exists partner_skill_grants_category_idx
 on public.partner_approved_skill_grants(service_category_id,grant_status);

create table if not exists public.partner_skill_grant_audit (
 id uuid primary key default gen_random_uuid(),
 grant_id uuid not null references public.partner_approved_skill_grants(id) on delete restrict,
 partner_user_id uuid not null references auth.users(id) on delete cascade,
 actor_user_id uuid not null references auth.users(id),
 action text not null check(action in ('grant','suspend','resume','revoke','expire','edit')),
 before_state jsonb not null default '{}'::jsonb,
 after_state jsonb not null default '{}'::jsonb,
 reason text not null check(char_length(trim(reason)) between 8 and 1000),
 created_at timestamptz not null default now()
);
create index if not exists partner_skill_grant_audit_partner_idx
 on public.partner_skill_grant_audit(partner_user_id,created_at desc);

alter table public.partner_approved_skill_grants enable row level security;
alter table public.partner_skill_grant_audit enable row level security;
revoke all on public.partner_approved_skill_grants,public.partner_skill_grant_audit from public,anon;
grant select on public.partner_approved_skill_grants to authenticated;
grant select,insert,update on public.partner_approved_skill_grants to authenticated;
grant select,insert on public.partner_skill_grant_audit to authenticated;

drop policy if exists "Partners read own granted skills and admins manage" on public.partner_approved_skill_grants;
create policy "Partners read own granted skills and admins manage"
on public.partner_approved_skill_grants for select to authenticated
using (
 (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner')
 or (select public.taskbuddy_app_role())='admin'
);
drop policy if exists "Only admins insert skill grants" on public.partner_approved_skill_grants;
create policy "Only admins insert skill grants"
on public.partner_approved_skill_grants for insert to authenticated
with check ((select public.taskbuddy_app_role())='admin' and granted_by=(select auth.uid()));
drop policy if exists "Only admins update skill grants" on public.partner_approved_skill_grants;
create policy "Only admins update skill grants"
on public.partner_approved_skill_grants for update to authenticated
using ((select public.taskbuddy_app_role())='admin')
with check ((select public.taskbuddy_app_role())='admin' and updated_by=(select auth.uid()));
drop policy if exists "Admins read skill grant audit" on public.partner_skill_grant_audit;
create policy "Admins read skill grant audit"
on public.partner_skill_grant_audit for select to authenticated
using ((select public.taskbuddy_app_role())='admin');
drop policy if exists "Admins append skill grant audit" on public.partner_skill_grant_audit;
create policy "Admins append skill grant audit"
on public.partner_skill_grant_audit for insert to authenticated
with check ((select public.taskbuddy_app_role())='admin' and actor_user_id=(select auth.uid()));

create or replace function public.audit_partner_skill_grant_change()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare v_action text; v_before jsonb; v_after jsonb; v_actor uuid;
begin
 v_actor:=auth.uid();
 if tg_op='INSERT' then
  v_action:='grant'; v_before:='{}'::jsonb;
  v_after:=to_jsonb(new);
 elsif tg_op='UPDATE' then
  if new.partner_user_id is distinct from old.partner_user_id
   or new.source_skill_document_id is distinct from old.source_skill_document_id
   or new.approved_skill_name is distinct from old.approved_skill_name
   or new.granted_by is distinct from old.granted_by
   or new.grant_reason is distinct from old.grant_reason
   or new.granted_at is distinct from old.granted_at then
   raise exception 'Skill grant identity and original approval metadata are immutable';
  end if;
  v_action:=case when new.grant_status='revoked' then 'revoke'
    when new.grant_status='suspended' then 'suspend'
    when old.grant_status='suspended' and new.grant_status='active' then 'resume'
    when new.grant_status='expired' then 'expire' else 'edit' end;
  v_before:=to_jsonb(old); v_after:=to_jsonb(new);
 else return old;
 end if;
 if v_actor is null or (select public.taskbuddy_app_role())<>'admin' then raise exception 'Authenticated Admin actor required'; end if;
 if tg_op='UPDATE' and (new.change_reason is null or char_length(trim(new.change_reason))<8) then raise exception 'A reason of at least 8 characters is required for skill grant changes'; end if;
 insert into public.partner_skill_grant_audit(grant_id,partner_user_id,actor_user_id,action,before_state,after_state,reason)
 values(new.id,new.partner_user_id,v_actor,v_action,v_before,v_after,
  case when tg_op='INSERT' then new.grant_reason else coalesce(nullif(new.change_reason,''),'Admin updated skill grant status') end);
 return new;
end;
$function$;
drop trigger if exists partner_skill_grant_audit_trigger on public.partner_approved_skill_grants;
create trigger partner_skill_grant_audit_trigger
after insert or update on public.partner_approved_skill_grants
for each row execute function public.audit_partner_skill_grant_change();

-- A submitted/approved certificate alone no longer grants a specialist job eligibility.
create or replace function private.apply_partner_offer_response()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
 v_booking record;
 v_partner record;
 v_role text;
 v_required_skill text;
begin
 if new.offer_status is distinct from old.offer_status and new.offer_status='accepted' then
  v_role := (select public.taskbuddy_app_role());
  if auth.uid() is distinct from new.partner_user_id and v_role<>'admin' then raise exception 'OFFER_FORBIDDEN'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_live_offers' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then
   raise exception 'PARTNER_ACCEPTANCE_DISABLED';
  end if;
  select id,partner_user_id,booking_status,required_skill_name into v_booking
   from public.bookings where id=new.booking_id for update;
  if not found then raise exception 'BOOKING_NOT_FOUND'; end if;
  if v_booking.partner_user_id is not null or v_booking.booking_status not in ('requested','matching') then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;
  select onboarding_status,availability_status into v_partner
   from public.partner_profiles where user_id=new.partner_user_id for update;
  if not found or v_partner.onboarding_status<>'verified' or v_partner.availability_status<>'available' then
   raise exception 'PARTNER_NOT_AVAILABLE';
  end if;
  v_required_skill := lower(regexp_replace(btrim(coalesce(v_booking.required_skill_name,'')), '[[:space:]]+', ' ', 'g'));
  if v_required_skill<>'' then
   if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
    or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skill_documents' and enabled) then
    raise exception 'PARTNER_SKILL_MATCHING_DISABLED';
   end if;
   if not exists(
    select 1 from public.partner_approved_skill_grants g
    where g.partner_user_id=new.partner_user_id and g.grant_status='active'
     and (g.valid_until is null or g.valid_until>now())
     and lower(regexp_replace(btrim(g.approved_skill_name), '[[:space:]]+', ' ', 'g'))=v_required_skill
   ) then raise exception 'PARTNER_SPECIALIST_SKILL_NOT_ADMIN_GRANTED'; end if;
  end if;
  update public.bookings set partner_user_id=new.partner_user_id,booking_status='assigned',updated_at=now()
   where id=new.booking_id and partner_user_id is null;
  if not found then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;
  new.responded_at=now();
  update public.booking_partner_offers set offer_status='withdrawn',responded_at=now()
   where booking_id=new.booking_id and id<>new.id and offer_status='pending';
  insert into public.booking_events(booking_id,actor_user_id,actor_role,event_type,details)
   values(new.booking_id,new.partner_user_id,'partner','partner_accepted',jsonb_build_object('offer_id',new.id));
 elsif new.offer_status is distinct from old.offer_status then
  new.responded_at=now();
 end if;
 return new;
end;
$function$;

comment on table public.partner_approved_skill_grants is
 'Exact service skills/categories explicitly granted by authorized Admin; certificate approval alone is not job eligibility.';
comment on table public.partner_skill_grant_audit is
 'Audit of every Admin grant, suspend, resume, revoke or expiry of Partner service skills.';
commit;
