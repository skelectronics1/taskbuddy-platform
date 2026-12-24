-- Partner activation is fail-closed until the approved identity-verification
-- provider is enabled and Aadhaar address/identity verification is successful.
-- PAN and Driving Licence remain service-specific, not universal activation requirements.

create or replace function public.guard_partner_profile_activation_changes()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_role text;
begin
  v_role := (select public.taskbuddy_app_role());

  if v_role = 'partner' then
    if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then
      raise exception 'PARTNER_APP_DISABLED';
    end if;

    if new.onboarding_status is distinct from old.onboarding_status then
      raise exception 'Partner cannot change onboarding activation status';
    end if;

    if (new.display_name is distinct from old.display_name
        or new.city is distinct from old.city
        or new.state is distinct from old.state
        or new.vehicle_type is distinct from old.vehicle_type
        or new.pet_care_opt_in is distinct from old.pet_care_opt_in)
       and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_profile_setup' and enabled) then
      raise exception 'PARTNER_PROFILE_SETUP_DISABLED';
    end if;

    if new.availability_status is distinct from old.availability_status then
      if old.onboarding_status <> 'verified' then
        raise exception 'Partner activation is required before going available';
      end if;
      if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then
        raise exception 'PARTNER_AVAILABILITY_DISABLED';
      end if;
      if new.availability_status not in ('available','offline') then
        raise exception 'Invalid Partner availability status';
      end if;
    end if;

  elsif v_role = 'admin' and new.onboarding_status = 'verified' and old.onboarding_status is distinct from new.onboarding_status then
    if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then
      raise exception 'PARTNER_APP_DISABLED';
    end if;

    if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_kyc_provider' and enabled) then
      raise exception 'PARTNER_KYC_PROVIDER_DISABLED: Partner activation is blocked until identity verification is configured.';
    end if;

    if not exists(
      select 1 from public.partner_identity_verifications v
      where v.partner_user_id = new.user_id
        and v.identity_type = 'aadhaar'
        and v.status = 'verified'
    ) then
      raise exception 'PARTNER_ADDRESS_VERIFICATION_INCOMPLETE';
    end if;

    if length(btrim(coalesce(new.display_name,''))) = 0
      or length(btrim(coalesce(new.city,''))) = 0
      or length(btrim(coalesce(new.state,''))) = 0 then
      raise exception 'PARTNER_PROFILE_INCOMPLETE';
    end if;

    if (select count(distinct d.skill_key)
        from public.partner_basic_skill_declarations d
        where d.partner_user_id = new.user_id and d.can_perform = true) <> 5 then
      raise exception 'PARTNER_BASIC_SKILLS_INCOMPLETE';
    end if;

    if not exists(
      select 1 from public.partner_live_photos p
      where p.partner_user_id = new.user_id and p.status = 'reviewed'
    ) then
      raise exception 'PARTNER_LIVE_PHOTO_NOT_REVIEWED';
    end if;

    -- Driving Licence and vehicle RC are checked only by the matching
    -- service-specific guards; they are not universal Partner activation KYC.
    if new.availability_status <> 'offline' then
      raise exception 'Newly activated Partner must start offline';
    end if;
  end if;

  return new;
end;
$function$;

comment on function public.guard_partner_profile_activation_changes() is
  'Partner activation requires provider-enabled verified Aadhaar and all five basic skill declarations; PAN/DL remain service-specific.';
