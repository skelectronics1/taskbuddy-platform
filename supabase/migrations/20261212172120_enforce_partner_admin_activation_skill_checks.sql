drop policy if exists "Partners declare own basic skills" on public.partner_basic_skill_declarations;
create policy "Partners declare own basic skills"
on public.partner_basic_skill_declarations for insert to authenticated
with check (
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.partner_profiles p where p.user_id=(select auth.uid()) and p.onboarding_status<>'verified')
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
);

drop policy if exists "Partners update own basic skill declarations" on public.partner_basic_skill_declarations;
create policy "Partners update own basic skill declarations"
on public.partner_basic_skill_declarations for update to authenticated
using (
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.partner_profiles p where p.user_id=(select auth.uid()) and p.onboarding_status<>'verified')
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
)
with check (
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.partner_profiles p where p.user_id=(select auth.uid()) and p.onboarding_status<>'verified')
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
);

create or replace function public.guard_partner_profile_activation_changes()
returns trigger
language plpgsql
set search_path to ''
as $function$
declare v_role text;
begin
 v_role := (select public.taskbuddy_app_role());

 if v_role='partner' then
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
   if old.onboarding_status<>'verified' then raise exception 'Partner activation is required before going available'; end if;
   if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then raise exception 'PARTNER_AVAILABILITY_DISABLED'; end if;
   if new.availability_status not in ('available','offline') then raise exception 'Invalid Partner availability status'; end if;
  end if;
 elsif v_role='admin' and new.onboarding_status='verified' and old.onboarding_status is distinct from new.onboarding_status then
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then
   raise exception 'PARTNER_APP_DISABLED';
  end if;
  if length(btrim(coalesce(new.display_name,'')))=0 or length(btrim(coalesce(new.city,'')))=0 or length(btrim(coalesce(new.state,'')))=0 then
   raise exception 'PARTNER_PROFILE_INCOMPLETE';
  end if;
  if (select count(distinct d.skill_key) from public.partner_basic_skill_declarations d
      where d.partner_user_id=new.user_id and d.can_perform=true)<>5 then
   raise exception 'PARTNER_BASIC_SKILLS_INCOMPLETE';
  end if;
  if exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_kyc_provider' and enabled) then
   if not (
    exists(select 1 from public.partner_identity_verifications v where v.partner_user_id=new.user_id and v.identity_type='aadhaar' and v.status='verified')
    and exists(select 1 from public.partner_identity_verifications v where v.partner_user_id=new.user_id and v.identity_type='pan' and v.status='verified')
    and exists(select 1 from public.partner_identity_verifications v where v.partner_user_id=new.user_id and v.identity_type='driving_license' and v.status='verified')
   ) then raise exception 'PARTNER_PROVIDER_KYC_INCOMPLETE'; end if;
  end if;
  if new.availability_status<>'offline' then
   raise exception 'Newly activated Partner must start offline';
  end if;
 end if;
 return new;
end;
$function$;
