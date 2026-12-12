create or replace function public.guard_partner_profile_activation_changes()
returns trigger language plpgsql set search_path = '' as $$
begin
 if (select public.taskbuddy_app_role())='partner' and (
  new.onboarding_status is distinct from old.onboarding_status
  or new.availability_status is distinct from old.availability_status
 ) then raise exception 'Partner cannot change activation or availability status'; end if;
 return new;
end; $$;
drop trigger if exists guard_partner_profile_activation_changes on public.partner_profiles;
create trigger guard_partner_profile_activation_changes before update on public.partner_profiles
for each row execute function public.guard_partner_profile_activation_changes();
drop policy if exists "Partners submit own skill documents" on public.partner_skill_documents;
create policy "Partners submit own skill documents" on public.partner_skill_documents for insert to authenticated
with check (
 partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner'
 and status='pending' and reviewed_by is null
 and exists(select 1 from public.partner_kyc_submissions k where k.partner_user_id=(select auth.uid()) and k.status in ('pending','under_review','approved'))
);
comment on function public.guard_partner_profile_activation_changes() is 'Prevents Partner clients from self-approving or self-activating availability.';
