-- Service-specific, non-expiring booking OTPs.
-- Legacy challenge tables intentionally retain their NOT NULL expires_at contract.
-- Versioned v2 endpoints below never read or write these legacy tables.
comment on table public.booking_start_challenges is
  'LEGACY: used only by the pre-v2 10-minute start OTP endpoint. New service-specific OTPs use public.booking_otp_challenges.';
comment on column public.booking_start_challenges.expires_at is
  'LEGACY expiry field. Do not use this table for non-expiring or stage-based OTP challenges.';
comment on table public.booking_completion_challenges is
  'LEGACY: used only by the pre-v2 10-minute completion OTP endpoint. New service-specific OTPs use public.booking_otp_challenges.';
comment on column public.booking_completion_challenges.expires_at is
  'LEGACY expiry field. Do not use this table for non-expiring or stage-based OTP challenges.';

-- Codes are encrypted with a key stored in Supabase Vault; only service_role RPCs can read them.
create table if not exists public.booking_otp_challenges (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  stage text not null check (stage in ('arrival','pickup','completion','delivery','ride_start')),
  customer_user_id uuid not null references auth.users(id) on delete cascade,
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  code_hash bytea not null,
  code_ciphertext bytea not null,
  attempts integer not null default 0 check (attempts between 0 and 5),
  created_at timestamptz not null default now(),
  consumed_at timestamptz,
  verified_at timestamptz
);

create unique index if not exists booking_otp_one_active_stage
  on public.booking_otp_challenges (booking_id, stage)
  where consumed_at is null;
create index if not exists booking_otp_booking_stage_created
  on public.booking_otp_challenges (booking_id, stage, created_at desc);

alter table public.booking_otp_challenges enable row level security;
revoke all on table public.booking_otp_challenges from public, anon, authenticated;
grant all on table public.booking_otp_challenges to service_role;

do $$
begin
  if not exists (
    select 1 from vault.decrypted_secrets where name = 'taskbuddy_booking_otp_key'
  ) then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'taskbuddy_booking_otp_key',
      'Encryption key for TaskBuddy booking OTP ciphertext',
      null
    );
  end if;
end;
$$;

create or replace function private.enforce_booking_otp_workflow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
  v_workflow text;
begin
  select slug into v_slug from public.service_categories where id=new.service_category_id;
  if v_slug = 'other-personal-tasks' then
    v_workflow := coalesce(new.scope_snapshot->>'otp_workflow','two_stage');
    if coalesce(auth.jwt()->>'role','') <> 'service_role'
       or v_workflow not in ('single_stage','two_stage') then
      v_workflow := 'two_stage';
    end if;
    new.scope_snapshot := coalesce(new.scope_snapshot,'{}'::jsonb)
      || jsonb_build_object('otp_workflow',v_workflow);
  else
    new.scope_snapshot := coalesce(new.scope_snapshot,'{}'::jsonb)
      || jsonb_build_object('otp_workflow','two_stage');
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_booking_otp_workflow on public.bookings;
create trigger enforce_booking_otp_workflow
before insert or update of scope_snapshot on public.bookings
for each row execute function private.enforce_booking_otp_workflow();

create or replace function private.taskbuddy_booking_otp_key()
returns text
language sql
security definer
set search_path = ''
as $$
  select decrypted_secret
  from vault.decrypted_secrets
  where name = 'taskbuddy_booking_otp_key'
  limit 1
$$;

create or replace function private.taskbuddy_booking_otp_new_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  b bytea;
  n bigint;
begin
  -- Rejection sampling avoids modulo bias while retaining cryptographic randomness.
  loop
    b := extensions.gen_random_bytes(4);
    n := get_byte(b,0)::bigint * 16777216
       + get_byte(b,1)::bigint * 65536
       + get_byte(b,2)::bigint * 256
       + get_byte(b,3)::bigint;
    exit when n < 4294000000;
  end loop;
  return lpad((n % 1000000)::text, 6, '0');
end;
$$;

create or replace function private.taskbuddy_create_booking_otp(p_booking_id uuid, p_stage text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  v_code text;
  v_key text;
  v_hmac_key bytea;
  v_hash bytea;
  v_row public.booking_otp_challenges%rowtype;
begin
  if p_stage not in ('arrival','pickup','completion','delivery','ride_start') then
    raise exception 'BOOKING_OTP_STAGE_INVALID';
  end if;

  select bk.id, bk.customer_user_id, bk.partner_user_id, bk.booking_status, sc.slug
    into b
    from public.bookings bk
    join public.service_categories sc on sc.id = bk.service_category_id
   where bk.id = p_booking_id
   for update of bk;

  if not found or b.partner_user_id is null then
    raise exception 'BOOKING_OTP_BOOKING_NOT_ASSIGNED';
  end if;

  if p_stage in ('pickup','delivery') and b.slug not in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery') then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;
  if p_stage = 'arrival' and b.slug in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery','bike-ride') then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;
  if p_stage = 'ride_start' and b.slug <> 'bike-ride' then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;
  if p_stage in ('completion') and b.slug in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery','bike-ride') then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;

  select * into v_row
    from public.booking_otp_challenges
   where booking_id = p_booking_id and stage = p_stage and consumed_at is null
   order by created_at desc limit 1;

  v_key := private.taskbuddy_booking_otp_key();
  if v_key is null or length(v_key) < 32 then
    raise exception 'BOOKING_OTP_ENCRYPTION_NOT_CONFIGURED';
  end if;
  v_hmac_key := extensions.digest(convert_to(v_key || ':booking-otp-hmac','UTF8'),'sha256');

  if found then
    return jsonb_build_object('success', true, 'stage', p_stage,
      'code', extensions.pgp_sym_decrypt(v_row.code_ciphertext, v_key),
      'created_at', v_row.created_at);
  end if;

  if exists (
    select 1 from public.booking_otp_challenges
     where booking_id=p_booking_id and stage=p_stage
       and partner_user_id=b.partner_user_id
       and consumed_at is not null and verified_at is null and attempts >= 5
  ) then
    raise exception 'BOOKING_OTP_ATTEMPTS_EXCEEDED';
  end if;

  v_code := private.taskbuddy_booking_otp_new_code();
  v_hash := extensions.hmac(
    convert_to(p_booking_id::text || ':' || p_stage || ':' || b.customer_user_id::text || ':' || b.partner_user_id::text || ':' || v_code, 'UTF8'),
    v_hmac_key,
    'sha256'
  );

  insert into public.booking_otp_challenges (
    booking_id, stage, customer_user_id, partner_user_id, code_hash, code_ciphertext
  ) values (
    p_booking_id, p_stage, b.customer_user_id, b.partner_user_id, v_hash,
    extensions.pgp_sym_encrypt(v_code, v_key)
  ) returning * into v_row;

  return jsonb_build_object('success', true, 'stage', p_stage, 'code', v_code, 'created_at', v_row.created_at);
end;
$$;

create or replace function private.reset_booking_stage_on_partner_reassignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.partner_user_id is not null
     and new.partner_user_id is distinct from old.partner_user_id
     and old.booking_status not in ('cancelled','completed') then
    -- A replacement Partner must go through the route/arrival transition again.
    new.booking_status := 'assigned';
  end if;
  return new;
end;
$$;

drop trigger if exists reset_booking_stage_on_partner_reassignment on public.bookings;
create trigger reset_booking_stage_on_partner_reassignment
before update of partner_user_id on public.bookings
for each row execute function private.reset_booking_stage_on_partner_reassignment();

create or replace function private.taskbuddy_booking_otp_booking_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
  v_stage text;
  v_should_generate boolean := false;
begin
  if tg_op = 'UPDATE' then
    if new.partner_user_id is distinct from old.partner_user_id then
      update public.booking_otp_challenges
         set consumed_at = coalesce(consumed_at, now())
       where booking_id = new.id and consumed_at is null;
    end if;
    v_should_generate := new.booking_status = 'partner_en_route'
      and (old.booking_status is distinct from new.booking_status
           or old.partner_user_id is distinct from new.partner_user_id);
  else
    v_should_generate := new.booking_status = 'partner_en_route';
  end if;

  if new.booking_status in ('cancelled','completed') then
    update public.booking_otp_challenges
       set consumed_at = coalesce(consumed_at, now())
     where booking_id = new.id and consumed_at is null;
    if tg_op = 'UPDATE' and old.booking_status = 'in_progress'
       and new.booking_status = 'completed' then
      select slug into v_slug from public.service_categories where id = new.service_category_id;
      if v_slug = 'bike-ride' then
        insert into public.booking_events(booking_id, actor_user_id, actor_role, event_type, details)
        values(new.id, coalesce(auth.uid(), new.partner_user_id), 'partner', 'ride_completed',
          jsonb_build_object('completion_method','verified_ride_start_otp','completion_otp_required',false));
      end if;
    end if;
    return new;
  end if;

  if v_should_generate and new.partner_user_id is not null then
    select slug into v_slug from public.service_categories where id = new.service_category_id;
    if v_slug = 'other-personal-tasks'
       and coalesce(new.scope_snapshot->>'otp_workflow','two_stage') = 'single_stage' then
      v_stage := null;
    else
      v_stage := case
        when v_slug in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery') then 'pickup'
        when v_slug = 'bike-ride' then 'ride_start'
        else 'arrival'
      end;
    end if;
    if v_stage is not null then
      perform private.taskbuddy_create_booking_otp(new.id, v_stage);
      insert into public.booking_events(booking_id, actor_user_id, actor_role, event_type, details)
      values(new.id, null, 'system', v_stage || '_otp_generated',
        jsonb_build_object('stage', v_stage, 'expires_at', null));
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists taskbuddy_booking_otp_lifecycle on public.bookings;
create trigger taskbuddy_booking_otp_lifecycle
after insert or update of booking_status, partner_user_id on public.bookings
for each row execute function private.taskbuddy_booking_otp_booking_trigger();

create or replace function public.taskbuddy_booking_otp_customer_code(
  p_booking_id uuid, p_stage text, p_customer_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  c public.booking_otp_challenges%rowtype;
  v_key text;
begin
  select id, customer_user_id, partner_user_id, booking_status
    into b from public.bookings where id = p_booking_id;
  if not found or b.customer_user_id <> p_customer_user_id then
    raise exception 'BOOKING_OTP_CUSTOMER_FORBIDDEN';
  end if;
  if b.booking_status not in ('partner_en_route') or b.partner_user_id is null then
    raise exception 'BOOKING_OTP_NOT_AVAILABLE';
  end if;
  select * into c from public.booking_otp_challenges
   where booking_id = p_booking_id and stage = p_stage
     and customer_user_id = p_customer_user_id
     and partner_user_id = b.partner_user_id and consumed_at is null
   order by created_at desc limit 1;
  if not found then raise exception 'BOOKING_OTP_NOT_AVAILABLE'; end if;
  v_key := private.taskbuddy_booking_otp_key();
  return jsonb_build_object('success', true, 'stage', p_stage,
    'code', extensions.pgp_sym_decrypt(c.code_ciphertext, v_key));
end;
$$;

create or replace function public.taskbuddy_booking_otp_customer_status(
  p_booking_id uuid, p_customer_user_id uuid, p_stage text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  v_verified boolean;
begin
  select id, customer_user_id, partner_user_id, booking_status
    into b from public.bookings where id=p_booking_id;
  if not found or b.customer_user_id <> p_customer_user_id then
    raise exception 'BOOKING_OTP_CUSTOMER_FORBIDDEN';
  end if;
  select exists(
    select 1 from public.booking_otp_challenges
     where booking_id=p_booking_id and stage=p_stage
       and customer_user_id=p_customer_user_id
       and partner_user_id=b.partner_user_id
       and verified_at is not null
  ) into v_verified;
  return jsonb_build_object('success',true,'stage',p_stage,'verified',v_verified,
    'booking_status',b.booking_status);
end;
$$;

create or replace function public.taskbuddy_booking_otp_generate_completion(
  p_booking_id uuid, p_customer_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  v_stage text;
begin
  select bk.id, bk.customer_user_id, bk.partner_user_id, bk.booking_status, sc.slug
    into b
    from public.bookings bk join public.service_categories sc on sc.id=bk.service_category_id
   where bk.id=p_booking_id;
  if not found or b.customer_user_id <> p_customer_user_id then
    raise exception 'BOOKING_OTP_CUSTOMER_FORBIDDEN';
  end if;
  if b.booking_status <> 'awaiting_customer_approval' or b.partner_user_id is null then
    raise exception 'BOOKING_OTP_NOT_READY_FOR_COMPLETION';
  end if;
  if b.slug = 'bike-ride' then
    raise exception 'BIKE_RIDE_USES_ONLY_RIDE_START_OTP';
  end if;
  v_stage := case
    when b.slug in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery') then 'delivery'
    else 'completion'
  end;
  return private.taskbuddy_create_booking_otp(p_booking_id, v_stage);
end;
$$;

create or replace function public.taskbuddy_booking_otp_verify(
  p_booking_id uuid, p_stage text, p_partner_user_id uuid, p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  c public.booking_otp_challenges%rowtype;
  v_expected bytea;
  v_key text;
  v_hmac_key bytea;
  v_next_status text;
  v_event text;
begin
  select bk.id, bk.customer_user_id, bk.partner_user_id, bk.booking_status, sc.slug
    into b
    from public.bookings bk join public.service_categories sc on sc.id=bk.service_category_id
   where bk.id=p_booking_id
   for update of bk;
  if not found or b.partner_user_id <> p_partner_user_id then
    raise exception 'BOOKING_OTP_PARTNER_FORBIDDEN';
  end if;

  if p_stage = 'pickup' and b.slug not in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery') then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;
  if p_stage = 'delivery' and b.slug not in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery') then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;
  if p_stage = 'ride_start' and b.slug <> 'bike-ride' then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;
  if p_stage = 'arrival' and (
    b.slug in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery','bike-ride')
    or (b.slug='other-personal-tasks' and coalesce((select scope_snapshot->>'otp_workflow' from public.bookings where id=p_booking_id),'two_stage')='single_stage')
  ) then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;
  if p_stage = 'completion' and b.slug in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery','bike-ride') then
    raise exception 'BOOKING_OTP_STAGE_NOT_VALID_FOR_SERVICE';
  end if;

  if p_stage in ('arrival','pickup','ride_start') and b.booking_status <> 'partner_en_route' then
    raise exception 'BOOKING_OTP_WRONG_BOOKING_STAGE';
  end if;
  if p_stage in ('completion','delivery') and b.booking_status <> 'awaiting_customer_approval' then
    raise exception 'BOOKING_OTP_WRONG_BOOKING_STAGE';
  end if;

  select * into c from public.booking_otp_challenges
   where booking_id=p_booking_id and stage=p_stage
     and customer_user_id=b.customer_user_id and partner_user_id=p_partner_user_id
     and consumed_at is null
   order by created_at desc limit 1
   for update;
  if not found then raise exception 'BOOKING_OTP_NOT_FOUND'; end if;
  if c.attempts >= 5 then raise exception 'BOOKING_OTP_ATTEMPTS_EXCEEDED'; end if;

  v_key := private.taskbuddy_booking_otp_key();
  v_hmac_key := extensions.digest(convert_to(v_key || ':booking-otp-hmac','UTF8'),'sha256');
  v_expected := extensions.hmac(
    convert_to(p_booking_id::text || ':' || p_stage || ':' || b.customer_user_id::text || ':' || p_partner_user_id::text || ':' || p_code, 'UTF8'),
    v_hmac_key,
    'sha256'
  );
  if c.code_hash <> v_expected then
    update public.booking_otp_challenges
       set attempts = attempts + 1,
           consumed_at = case when attempts + 1 >= 5 then now() else null end
     where id=c.id;
    return jsonb_build_object('success',false,'error','BOOKING_OTP_INVALID','attempts_remaining',greatest(0,4-c.attempts));
  end if;

  update public.booking_otp_challenges
     set consumed_at=now(), verified_at=now()
   where id=c.id and consumed_at is null;

  v_next_status := case
    when p_stage in ('pickup','ride_start') then 'in_progress'
    when p_stage in ('completion','delivery') then 'completed'
    else null
  end;
  v_event := p_stage || '_otp_verified';
  insert into public.booking_events(booking_id, actor_user_id, actor_role, event_type, details)
  values(p_booking_id,p_partner_user_id,'partner',v_event,jsonb_build_object('verification','success','stage',p_stage));

  if v_next_status is not null then
    update public.bookings set booking_status=v_next_status, updated_at=now()
     where id=p_booking_id and partner_user_id=p_partner_user_id;
  end if;

  return jsonb_build_object('success',true,'stage',p_stage,'booking_status',coalesce(v_next_status,b.booking_status));
end;
$$;

create or replace function public.taskbuddy_booking_otp_partner_status(
  p_booking_id uuid, p_partner_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  v_slug text;
  v_stage text;
  v_verified boolean;
begin
  select bk.id,bk.partner_user_id,bk.booking_status,sc.slug
    into b from public.bookings bk join public.service_categories sc on sc.id=bk.service_category_id
   where bk.id=p_booking_id;
  if not found or b.partner_user_id <> p_partner_user_id then
    raise exception 'BOOKING_OTP_PARTNER_FORBIDDEN';
  end if;
  if b.slug = 'other-personal-tasks' then
    -- Single-stage workflows use only the Customer completion OTP.
    select scope_snapshot->>'otp_workflow' into v_slug from public.bookings where id=p_booking_id;
    if coalesce(v_slug,'two_stage') = 'single_stage' then
      return jsonb_build_object('success',true,'stage','single_stage','arrival_verified',true,
        'can_start_work',b.booking_status='partner_en_route');
    end if;
  end if;
  v_stage := case
    when b.slug in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery') then 'pickup'
    when b.slug = 'bike-ride' then 'ride_start'
    else 'arrival'
  end;
  select exists(select 1 from public.booking_otp_challenges
    where booking_id=p_booking_id and stage=v_stage and partner_user_id=p_partner_user_id
      and verified_at is not null) into v_verified;
  return jsonb_build_object('success',true,'stage',v_stage,'arrival_verified',v_verified,
    'can_start_work',b.booking_status='partner_en_route' and v_verified);
end;
$$;

create or replace function private.guard_booking_participant_updates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_role text;
begin
 if coalesce(auth.jwt()->>'role','')='service_role' then return new; end if;
 v_role=(select public.taskbuddy_app_role());
 if v_role='admin' then return new; end if;

 -- Allow the pending-offer acceptance path to assign an unassigned booking.
 if v_role='partner'
    and old.partner_user_id is null
    and new.partner_user_id=(select auth.uid())
    and old.booking_status in ('requested','matching')
    and new.booking_status='assigned'
    and exists(
      select 1 from public.booking_partner_offers o
      where o.booking_id=old.id and o.partner_user_id=(select auth.uid())
        and o.offer_status='pending' and o.expires_at>now()
    )
    and (to_jsonb(new)-'partner_user_id'-'booking_status'-'updated_at')
        is not distinct from (to_jsonb(old)-'partner_user_id'-'booking_status'-'updated_at') then
   if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
      or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled)
      or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled) then
     raise exception 'PARTNER_ACCEPTANCE_DISABLED';
   end if;
   return new;
 end if;

 if v_role='partner' and old.partner_user_id=(select auth.uid()) then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then raise exception 'PARTNER_APP_DISABLED'; end if;
  if new.customer_user_id is distinct from old.customer_user_id or new.partner_user_id is distinct from old.partner_user_id
   or new.service_category_id is distinct from old.service_category_id or new.service_area_id is distinct from old.service_area_id
   or new.customer_address_id is distinct from old.customer_address_id or new.task_description is distinct from old.task_description
   or new.requested_date is distinct from old.requested_date or new.requested_time is distinct from old.requested_time
   or new.address_snapshot is distinct from old.address_snapshot or new.scope_snapshot is distinct from old.scope_snapshot
   or new.estimated_subtotal is distinct from old.estimated_subtotal or new.platform_fee is distinct from old.platform_fee
   or new.gst_amount is distinct from old.gst_amount or new.estimated_total is distinct from old.estimated_total
   or new.payment_status is distinct from old.payment_status or new.advance_percent is distinct from old.advance_percent
   or new.quote_approved_at is distinct from old.quote_approved_at
   or new.cancellation_reason is distinct from old.cancellation_reason then raise exception 'Partner may only update the assigned booking workflow status'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='booking_status_updates' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_booking_status_updates' and enabled) then raise exception 'BOOKING_STATUS_UPDATES_DISABLED'; end if;
  if not (
    (old.booking_status='assigned' and new.booking_status='partner_en_route')
    or (old.booking_status='partner_en_route' and new.booking_status='in_progress')
    or (old.booking_status='in_progress' and new.booking_status='awaiting_customer_approval')
    or (old.booking_status='in_progress' and new.booking_status='completed'
        and (select slug from public.service_categories where id=old.service_category_id)='bike-ride'
        and exists(select 1 from public.booking_otp_challenges
          where booking_id=old.id and stage='ride_start'
            and partner_user_id=old.partner_user_id and verified_at is not null))
  ) then raise exception 'Invalid Partner booking status transition'; end if;
  return new;
 end if;
 if v_role='customer' and old.customer_user_id=(select auth.uid()) then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_app' and enabled) then raise exception 'CUSTOMER_APP_DISABLED'; end if;
  if new.quote_approved_at is distinct from old.quote_approved_at then
   if old.quote_approved_at is not null or new.quote_approved_at is null or old.estimated_total<=0
    or old.booking_status in ('cancelled','completed')
    or (to_jsonb(new)-'quote_approved_at'-'updated_at') is distinct from (to_jsonb(old)-'quote_approved_at'-'updated_at') then
     raise exception 'Customer quote approval is not valid for this booking.';
   end if;
   insert into public.booking_events(booking_id,actor_user_id,actor_role,event_type,details)
   values(old.id,(select auth.uid()),'customer','quote_approved',jsonb_build_object('approved_total',old.estimated_total,'approved_at',new.quote_approved_at));
   return new;
  end if;
  if new.customer_user_id is distinct from old.customer_user_id or new.partner_user_id is distinct from old.partner_user_id
   or new.service_category_id is distinct from old.service_category_id or new.service_area_id is distinct from old.service_area_id
   or new.customer_address_id is distinct from old.customer_address_id or new.task_description is distinct from old.task_description
   or new.requested_date is distinct from old.requested_date or new.requested_time is distinct from old.requested_time
   or new.address_snapshot is distinct from old.address_snapshot or new.scope_snapshot is distinct from old.scope_snapshot
   or new.estimated_subtotal is distinct from old.estimated_subtotal or new.platform_fee is distinct from old.platform_fee
   or new.gst_amount is distinct from old.gst_amount or new.estimated_total is distinct from old.estimated_total
   or new.payment_status is distinct from old.payment_status or new.advance_percent is distinct from old.advance_percent
   or new.quote_approved_at is distinct from old.quote_approved_at then raise exception 'Customer may only approve a quote or cancel a booking'; end if;
  if old.booking_status not in ('requested','matching','assigned') or new.booking_status<>'cancelled' or length(btrim(coalesce(new.cancellation_reason,'')))<3 then raise exception 'Customer cancellation is not available at this booking stage or reason is missing'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_cancellation' and enabled) then raise exception 'CUSTOMER_CANCELLATION_DISABLED'; end if;
  return new;
 end if;
 raise exception 'Booking update is not permitted for this account';
end;
$$;

create or replace function private.require_booking_completion_otp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
begin
  if coalesce(auth.jwt()->>'role','') = 'service_role' then
    return new;
  end if;
  if (select public.taskbuddy_app_role()) = 'partner'
     and old.partner_user_id = (select auth.uid())
     and old.booking_status = 'in_progress'
     and new.booking_status = 'completed' then
    select slug into v_slug from public.service_categories where id=old.service_category_id;
    if v_slug = 'bike-ride' and exists (
      select 1 from public.booking_otp_challenges
       where booking_id=old.id and stage='ride_start'
         and partner_user_id=old.partner_user_id and verified_at is not null
    ) then
      return new;
    end if;
    raise exception using errcode='42501',
      message='BOOKING_COMPLETION_OTP_REQUIRED: Verify the Customer completion code before completing this booking.';
  end if;
  if (select public.taskbuddy_app_role()) = 'partner'
     and old.partner_user_id = (select auth.uid())
     and old.booking_status = 'awaiting_customer_approval'
     and new.booking_status = 'completed' then
    raise exception using errcode='42501',
      message='BOOKING_COMPLETION_OTP_REQUIRED: Verify the Customer completion code before completing this booking.';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_booking_completion_otp on public.bookings;
create trigger enforce_booking_completion_otp
before update of booking_status on public.bookings
for each row execute function private.require_booking_completion_otp();

-- Direct Partner work-start updates require a previously verified Arrival OTP.
create or replace function private.require_booking_start_otp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_slug text;
begin
  if coalesce(auth.jwt()->>'role','') = 'service_role' then return new; end if;
  if (select public.taskbuddy_app_role()) = 'partner'
     and old.partner_user_id = (select auth.uid())
     and old.booking_status = 'partner_en_route'
     and new.booking_status = 'in_progress' then
    select slug into v_slug from public.service_categories where id=old.service_category_id;
    if v_slug = 'other-personal-tasks'
       and coalesce(old.scope_snapshot->>'otp_workflow','two_stage') = 'single_stage' then
      return new;
    end if;
    if v_slug in ('pickup-drop','parcel-item-delivery','parcel-delivery','item-delivery') then
      raise exception using errcode='42501', message='BOOKING_PICKUP_OTP_REQUIRED: Verify the Customer pickup code before continuing delivery.';
    end if;
    if not exists (
      select 1 from public.booking_otp_challenges
       where booking_id=old.id and stage=case when v_slug='bike-ride' then 'ride_start' else 'arrival' end
         and partner_user_id=old.partner_user_id and verified_at is not null
    ) then
      raise exception using errcode='42501', message='BOOKING_ARRIVAL_OTP_REQUIRED: Verify the Customer arrival code before starting work.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_booking_start_otp on public.bookings;
create trigger enforce_booking_start_otp
before update of booking_status on public.bookings
for each row execute function private.require_booking_start_otp();

revoke all on function private.enforce_booking_otp_workflow() from public, anon, authenticated;
revoke all on function private.taskbuddy_booking_otp_key() from public, anon, authenticated;
revoke all on function private.taskbuddy_booking_otp_new_code() from public, anon, authenticated;
revoke all on function private.taskbuddy_create_booking_otp(uuid,text) from public, anon, authenticated;
revoke all on function private.reset_booking_stage_on_partner_reassignment() from public, anon, authenticated;
revoke all on function private.taskbuddy_booking_otp_booking_trigger() from public, anon, authenticated;
revoke all on function private.require_booking_start_otp() from public, anon, authenticated;
revoke all on function private.require_booking_completion_otp() from public, anon, authenticated;
revoke all on function public.taskbuddy_booking_otp_customer_code(uuid,text,uuid) from public, anon, authenticated;
revoke all on function public.taskbuddy_booking_otp_customer_status(uuid,uuid,text) from public, anon, authenticated;
revoke all on function public.taskbuddy_booking_otp_generate_completion(uuid,uuid) from public, anon, authenticated;
revoke all on function public.taskbuddy_booking_otp_verify(uuid,text,uuid,text) from public, anon, authenticated;
revoke all on function public.taskbuddy_booking_otp_partner_status(uuid,uuid) from public, anon, authenticated;
grant execute on function public.taskbuddy_booking_otp_customer_code(uuid,text,uuid) to service_role;
grant execute on function public.taskbuddy_booking_otp_customer_status(uuid,uuid,text) to service_role;
grant execute on function public.taskbuddy_booking_otp_generate_completion(uuid,uuid) to service_role;
grant execute on function public.taskbuddy_booking_otp_verify(uuid,text,uuid,text) to service_role;
grant execute on function public.taskbuddy_booking_otp_partner_status(uuid,uuid) to service_role;
