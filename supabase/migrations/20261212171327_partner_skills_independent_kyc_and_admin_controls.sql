-- Allow Partner skill onboarding while optional personal KYC provider is OFF.
-- Keep Admin review, private storage, ownership, and per-feature controls enforced.

insert into public.taskbuddy_feature_controls
 (feature_key,display_name,description,enabled,category,is_locked)
values
 ('partner_profile_setup','Partner Profile Setup','Controls Partner profile creation and profile edits.',true,'partner_controls',false),
 ('partner_skills','Partner Skills & Onboarding','Controls Partner basic skills and skills onboarding section.',true,'partner_controls',false),
 ('partner_skill_documents','Partner Skill Document Upload','Controls private skill certificate/document uploads; Admin review remains mandatory.',true,'partner_controls',false),
 ('partner_job_history','Partner Assigned Jobs & History','Controls Partner visibility of assigned jobs and booking history.',true,'partner_controls',false),
 ('partner_rules_view','Partner Rules & Safety','Controls Partner rules and safety section visibility.',true,'partner_controls',false)
on conflict (feature_key) do nothing;

drop policy if exists "Partners submit own skill documents" on public.partner_skill_documents;
create policy "Partners submit own skill documents"
on public.partner_skill_documents
for insert to authenticated
with check (
 partner_user_id = (select auth.uid())
 and (select public.taskbuddy_app_role()) = 'partner'
 and status = 'pending'
 and reviewed_by is null
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_skill_documents' and enabled)
);

drop policy if exists "Partners create own partner profile" on public.partner_profiles;
create policy "Partners create own partner profile"
on public.partner_profiles
for insert to authenticated
with check (
 user_id = (select auth.uid())
 and (select public.taskbuddy_app_role()) = 'partner'
 and onboarding_status = 'draft'
 and availability_status = 'offline'
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_profile_setup' and enabled)
);

drop policy if exists "Partners update own nonapproval profile fields" on public.partner_profiles;
create policy "Partners update own nonapproval profile fields"
on public.partner_profiles
for update to authenticated
using (
 user_id = (select auth.uid())
 and (select public.taskbuddy_app_role()) = 'partner'
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_profile_setup' and enabled)
)
with check (
 user_id = (select auth.uid())
 and (select public.taskbuddy_app_role()) = 'partner'
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists (select 1 from public.taskbuddy_feature_controls where feature_key='partner_profile_setup' and enabled)
);

create or replace function public.guard_partner_profile_activation_changes()
returns trigger
language plpgsql
set search_path to ''
as $function$
begin
 if (select public.taskbuddy_app_role())='partner' then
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
 end if;
 return new;
end;
$function$;

drop policy if exists "Users create own support tickets" on public.support_tickets;
create policy "Users create own support tickets"
on public.support_tickets
for insert to authenticated
with check (
 requester_user_id = (select auth.uid())
 and requester_role = (select public.taskbuddy_app_role())
 and (
  (requester_role='customer' and exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_app' and enabled)
    and exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_support' and enabled))
  or
  (requester_role='partner' and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
    and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_support' and enabled))
 )
);

drop policy if exists "Users submit own app feedback" on public.app_feedback;
create policy "Users submit own app feedback"
on public.app_feedback
for insert to authenticated
with check (
 reporter_user_id = (select auth.uid())
 and reporter_role = (select public.taskbuddy_app_role())
 and (
  (reporter_role='customer' and exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_app' and enabled)
    and exists(select 1 from public.taskbuddy_feature_controls where feature_key='customer_feedback' and enabled))
  or
  (reporter_role='partner' and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
    and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_feedback' and enabled))
 )
);

drop policy if exists "Booking participants and admins read bookings" on public.bookings;
create policy "Booking participants and admins read bookings"
on public.bookings
for select to authenticated
using (
 ((customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role())='customer'))
 or
 ((partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role())='partner')
  and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
  and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_history' and enabled))
 or
 ((select public.taskbuddy_app_role())='admin')
);

drop policy if exists "Partners upload own skill documents" on storage.objects;
create policy "Partners upload own skill documents"
on storage.objects
for insert to authenticated
with check (
 bucket_id='partner-skills-private'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skill_documents' and enabled)
);

drop policy if exists "Partners upload own compliance documents" on storage.objects;
