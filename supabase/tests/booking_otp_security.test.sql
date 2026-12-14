-- Run after migration 20261214150000_service_specific_non_expiring_booking_otp.sql.
-- Read-only assertions: no live booking or OTP data is created.
do $$
declare
  v_rls boolean;
begin
  if to_regclass('public.booking_otp_challenges') is null then
    raise exception 'booking_otp_challenges table is missing';
  end if;
  if exists (
    select 1 from information_schema.columns
     where table_schema='public' and table_name='booking_otp_challenges'
       and column_name='expires_at'
  ) then
    raise exception 'OTP challenge must not have an expiry column';
  end if;
  select relrowsecurity into v_rls
    from pg_class where oid='public.booking_otp_challenges'::regclass;
  if not coalesce(v_rls,false) then
    raise exception 'OTP challenge RLS must be enabled';
  end if;
  if has_table_privilege('anon','public.booking_otp_challenges','SELECT')
     or has_table_privilege('authenticated','public.booking_otp_challenges','SELECT') then
    raise exception 'Client roles must not read encrypted OTP challenges directly';
  end if;
  if has_function_privilege('anon','public.taskbuddy_booking_otp_customer_code(uuid,text,uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.taskbuddy_booking_otp_verify(uuid,text,uuid,text)','EXECUTE') then
    raise exception 'OTP RPCs must not be directly callable by client roles';
  end if;
  if not has_function_privilege('service_role','public.taskbuddy_booking_otp_verify(uuid,text,uuid,text)','EXECUTE') then
    raise exception 'service_role must execute OTP verification RPC';
  end if;
  if not exists (
    select 1 from pg_trigger
     where tgrelid='public.bookings'::regclass
       and tgname='reset_booking_stage_on_partner_reassignment' and not tgisinternal
  ) then
    raise exception 'Partner reassignment stage reset trigger is missing';
  end if;
  if not exists (
    select 1 from pg_trigger
     where tgrelid='public.bookings'::regclass
       and tgname='enforce_booking_otp_workflow' and not tgisinternal
  ) then
    raise exception 'Trusted OTP workflow guard is missing';
  end if;
  if not exists (
    select 1 from pg_trigger
     where tgrelid='public.bookings'::regclass
       and tgname='taskbuddy_booking_otp_lifecycle' and not tgisinternal
  ) then
    raise exception 'Booking OTP lifecycle trigger is missing';
  end if;
  if position('bike-ride' in pg_get_functiondef('private.guard_booking_participant_updates()'::regprocedure)) = 0
     or position('ride_start' in pg_get_functiondef('private.guard_booking_participant_updates()'::regprocedure)) = 0 then
    raise exception 'Bike Ride completion must be limited to verified Ride Start OTP';
  end if;
  if not exists (
    select 1 from pg_trigger
     where tgrelid='public.bookings'::regclass
       and tgname='enforce_booking_completion_otp' and not tgisinternal
  ) then
    raise exception 'Booking completion OTP guard is missing';
  end if;
  if position('extensions.hmac' in pg_get_functiondef('private.taskbuddy_create_booking_otp(uuid,text)'::regprocedure)) = 0
     or position('extensions.hmac' in pg_get_functiondef('public.taskbuddy_booking_otp_verify(uuid,text,uuid,text)'::regprocedure)) = 0 then
    raise exception 'OTP hashes must use the keyed HMAC-SHA256 function';
  end if;
  if not exists (
    select 1 from vault.decrypted_secrets where name='taskbuddy_booking_otp_key'
  ) then
    raise exception 'OTP encryption key is missing from Vault';
  end if;
end;
$$;
