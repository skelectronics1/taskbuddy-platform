-- Extend the existing Partner KYC audit taxonomy for provider checks.
alter table public.partner_kyc_access_audit
  drop constraint if exists partner_kyc_access_audit_resource_type_check;
alter table public.partner_kyc_access_audit
  add constraint partner_kyc_access_audit_resource_type_check
  check (resource_type in ('personal_kyc','skill_document','compliance_document','identity_verification'));

-- A two-wheeler Partner may add Pickup & Drop only after provider RC check
-- AND Founder/Admin review changes the provider result to status='verified'.
-- Cycle Partners remain exempt. No insurance or PUC fields are used.
drop policy if exists "Partners select own service categories" on public.partner_service_categories;
create policy "Partners select own service categories"
on public.partner_service_categories
for insert
with check (
  partner_user_id = auth.uid()
  and taskbuddy_app_role() = 'partner'
  and exists (
    select 1 from public.service_categories c
    where c.id = partner_service_categories.service_category_id
      and c.activation_status = 'active'
  )
  and not exists (
    select 1
    from public.partner_profiles pp
    join public.service_categories c on c.id = partner_service_categories.service_category_id
    where pp.user_id = auth.uid()
      and pp.vehicle_type = 'two_wheeler'
      and c.slug = 'pickup-drop'
      and not exists (
        select 1 from public.partner_identity_verifications v
        where v.partner_user_id = auth.uid()
          and v.identity_type = 'vehicle_rc'
          and v.status = 'verified'
      )
  )
);
