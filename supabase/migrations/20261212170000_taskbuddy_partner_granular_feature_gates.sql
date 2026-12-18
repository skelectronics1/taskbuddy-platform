-- Partner granular Founder feature gates, safe offer mutation, and atomic feature-control audit.
insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked) values
('partner_preferences','Partner Service & Area Preferences','Allow Partners to edit their opted-in service categories and service areas.',true,'partner_controls',false),
('partner_support','Partner Support Tickets','Allow Partners to create support tickets.',true,'partner_controls',false),
('partner_feedback','Partner Feedback','Allow Partners to submit app and service feedback.',true,'partner_controls',false),
('partner_earnings_view','Partner Earnings Ledger View','Allow Partners to view recorded ledger entries. Payment and payout gateways remain separate.',true,'partner_controls',false),
('partner_live_offers','Partner Live Job Offers','Show eligible live booking offers to Partners.',true,'partner_controls',false),
('partner_booking_status_updates','Partner Booking Status Updates','Allow the assigned Partner to update the permitted booking workflow states.',true,'partner_controls',false),
('partner_completion_verification','Partner Completion OTP Verification','Allow the assigned Partner to complete a booking only after Customer OTP verification.',true,'partner_controls',false)
on conflict(feature_key) do update set display_name=excluded.display_name,description=excluded.description,category=excluded.category,updated_at=now();

create or replace function public.admin_set_taskbuddy_feature_control(p_feature_key text,p_enabled boolean,p_note text)
returns jsonb language plpgsql security invoker set search_path=''
as $$
declare v_old boolean; v_locked boolean; v_name text;
begin
 if (select public.taskbuddy_app_role())<>'admin' then raise exception 'ADMIN_REQUIRED'; end if;
 if p_note is null or length(btrim(p_note))<3 then raise exception 'ADMIN_ACTION_NOTE_REQUIRED'; end if;
 select enabled,is_locked,display_name into v_old,v_locked,v_name from public.taskbuddy_feature_controls where feature_key=p_feature_key for update;
 if not found then raise exception 'FEATURE_NOT_FOUND'; end if;
 if v_locked then raise exception 'FEATURE_CONTROL_LOCKED'; end if;
 update public.taskbuddy_feature_controls set enabled=p_enabled,updated_by=(select auth.uid()),updated_at=now() where feature_key=p_feature_key;
 insert into public.taskbuddy_feature_control_audit(feature_key,old_enabled,new_enabled,actor_user_id,note)
 values(p_feature_key,v_old,p_enabled,(select auth.uid()),btrim(p_note));
 return jsonb_build_object('success',true,'feature_key',p_feature_key,'enabled',p_enabled,'display_name',v_name);
end; $$;
revoke all on function public.admin_set_taskbuddy_feature_control(text,boolean,text) from public,anon;
grant execute on function public.admin_set_taskbuddy_feature_control(text,boolean,text) to authenticated;

create or replace function private.guard_booking_partner_offer_mutation()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='UPDATE' then
  if new.booking_id is distinct from old.booking_id or new.partner_user_id is distinct from old.partner_user_id
   or new.offered_at is distinct from old.offered_at or new.expires_at is distinct from old.expires_at then
   raise exception 'Offer identity and expiry are immutable.';
  end if;
  if (select public.taskbuddy_app_role())='partner' then
   if old.partner_user_id is distinct from (select auth.uid()) then raise exception 'OFFER_FORBIDDEN'; end if;
   if old.offer_status<>'pending' or old.expires_at<=now() or new.offer_status not in ('accepted','rejected') then
    raise exception 'Only an active pending offer can be accepted or rejected.';
   end if;
  end if;
 end if;
 return new;
end; $$;
revoke all on function private.guard_booking_partner_offer_mutation() from public,anon,authenticated;
drop trigger if exists trg_guard_booking_partner_offer_mutation on public.booking_partner_offers;
create trigger trg_guard_booking_partner_offer_mutation before update on public.booking_partner_offers
for each row execute function private.guard_booking_partner_offer_mutation();

create or replace function private.enforce_taskbuddy_customer_partner_feature_flags()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_key text; v_app text; v_actor_role text;
begin
 if tg_table_name='support_tickets' then
  v_actor_role=new.requester_role;
  v_key=case when v_actor_role='partner' then 'partner_support' else 'customer_support' end;
 elsif tg_table_name='app_feedback' then
  v_actor_role=new.reporter_role;
  v_key=case when v_actor_role='partner' then 'partner_feedback' else 'customer_feedback' end;
 else return new;
 end if;
 v_app=case when v_actor_role='partner' then 'partner_app' else 'customer_app' end;
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key=v_app and enabled) then raise exception 'APP_DISABLED'; end if;
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key=v_key and enabled) then raise exception 'FEATURE_DISABLED'; end if;
 return new;
end; $$;

create or replace function public.guard_partner_profile_activation_changes()
returns trigger language plpgsql set search_path=''
as $$
begin
 if (select public.taskbuddy_app_role())='partner' then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
  if new.onboarding_status is distinct from old.onboarding_status then raise exception 'Partner cannot change onboarding activation status'; end if;
  if new.availability_status is distinct from old.availability_status then
   if old.onboarding_status<>'verified' then raise exception 'Partner activation is required before going available'; end if;
   if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then raise exception 'PARTNER_AVAILABILITY_DISABLED'; end if;
   if new.availability_status not in ('available','offline') then raise exception 'Invalid Partner availability status'; end if;
  end if;
 end if;
 return new;
end; $$;

create or replace function private.guard_partner_preference_controls()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if (select public.taskbuddy_app_role())='partner' then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_preferences' and enabled) then raise exception 'PARTNER_PREFERENCES_DISABLED'; end if;
 end if;
 return case when tg_op='DELETE' then old else new end;
end; $$;
revoke all on function private.guard_partner_preference_controls() from public,anon,authenticated;
drop trigger if exists trg_partner_service_category_controls on public.partner_service_categories;
create trigger trg_partner_service_category_controls before insert or update or delete on public.partner_service_categories for each row execute function private.guard_partner_preference_controls();
drop trigger if exists trg_partner_service_area_controls on public.partner_service_areas;
create trigger trg_partner_service_area_controls before insert or update or delete on public.partner_service_areas for each row execute function private.guard_partner_preference_controls();

create or replace function private.guard_partner_booking_status_feature()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if (select public.taskbuddy_app_role())='partner' and new.booking_status is distinct from old.booking_status then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_booking_status_updates' and enabled) then raise exception 'PARTNER_BOOKING_STATUS_DISABLED'; end if;
 end if;
 return new;
end; $$;
revoke all on function private.guard_partner_booking_status_feature() from public,anon,authenticated;
drop trigger if exists trg_partner_booking_status_feature on public.bookings;
create trigger trg_partner_booking_status_feature before update of booking_status on public.bookings for each row execute function private.guard_partner_booking_status_feature();

drop policy if exists "Partners read own booking offers" on public.booking_partner_offers;
create policy "Partners read own booking offers" on public.booking_partner_offers for select to authenticated
using(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_live_offers' and enabled));
drop policy if exists "Partners respond to own pending booking offers" on public.booking_partner_offers;
create policy "Partners respond to own pending booking offers" on public.booking_partner_offers for update to authenticated
using(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and offer_status='pending' and expires_at>now()
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_live_offers' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled))
with check(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and offer_status in ('accepted','rejected'));
-- The finance-ledger table is not part of the currently tracked migration set.
-- Apply the Partner earnings policy only when the canonical table exists; do not
-- invent a ledger schema or let a missing optional module block unrelated migrations.
do $
begin
 if to_regclass('public.taskbuddy_finance_ledger') is not null then
  execute $policy$
   drop policy if exists "Partners read own recorded earnings" on public.taskbuddy_finance_ledger;
   create policy "Partners read own recorded earnings" on public.taskbuddy_finance_ledger for select to authenticated
   using(partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner'
    and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
    and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_earnings_view' and enabled))
  $policy$;
 else
  raise notice 'Skipping Partner earnings policy: public.taskbuddy_finance_ledger is not defined by tracked migrations.';
 end if;
end;
$;
create or replace function private.enforce_partner_offer_feature_switches()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
 if tg_op='INSERT' and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled) then raise exception 'PARTNER_MATCHING_DISABLED'; end if;
 if tg_op='UPDATE' and new.offer_status='accepted' and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled) then raise exception 'PARTNER_ACCEPTANCE_DISABLED'; end if;
 if tg_op='UPDATE' and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_live_offers' and enabled) then raise exception 'PARTNER_OFFERS_DISABLED'; end if;
 return new;
end; $$;
