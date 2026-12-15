-- Read-only regression assertions for mandatory Partner Aadhaar address KYC.
-- Run after migration 20261215100500_partner_activation_requires_verified_aadhaar_address.sql.
-- This test creates no Partner records and changes no feature flags or production data.

do $$
declare
  v_guard text;
begin
  if to_regprocedure('public.guard_partner_profile_activation_changes()') is null then
    raise exception 'Partner activation guard function is missing';
  end if;

  v_guard := pg_get_functiondef('public.guard_partner_profile_activation_changes()'::regprocedure);

  if position('identity_type = ''aadhaar''' in lower(v_guard)) = 0
     or position('status = ''verified''' in lower(v_guard)) = 0 then
    raise exception 'Partner activation must require a verified Aadhaar address-verification result';
  end if;

  if position('partner_kyc_provider' in lower(v_guard)) > 0 then
    raise exception 'KYC provider availability must not bypass the mandatory Partner KYC activation gate';
  end if;

  if position('PARTNER_ADDRESS_VERIFICATION_INCOMPLETE' in v_guard) = 0 then
    raise exception 'Missing stable Partner address KYC activation error';
  end if;

  if position('PARTNER_BASIC_SKILLS_INCOMPLETE' in v_guard) = 0
     or position('PARTNER_LIVE_PHOTO_NOT_REVIEWED' in v_guard) = 0 then
    raise exception 'Existing Partner activation prerequisites were not preserved';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.partner_profiles'::regclass
      and tgfoid = 'public.guard_partner_profile_activation_changes()'::regprocedure
      and not tgisinternal
  ) then
    raise exception 'Partner profile activation guard trigger is missing';
  end if;
end;
$$;
