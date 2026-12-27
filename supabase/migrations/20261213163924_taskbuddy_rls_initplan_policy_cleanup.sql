-- Preserve policy semantics while evaluating auth helpers once per statement.
alter policy "Admins review legacy compliance records only"
on public.partner_compliance_documents
using ((select public.taskbuddy_app_role()) = 'admin')
with check (
  (select public.taskbuddy_app_role()) = 'admin'
  and status = any (array['under_review'::text,'verified'::text,'rejected'::text])
  and (
    status <> all (array['verified'::text,'rejected'::text])
    or (reviewed_by = (select auth.uid()) and reviewed_at is not null)
  )
);

alter policy "Partners read own identity verification status and admins revie"
on public.partner_identity_verifications
using (
  (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner')
  or (select public.taskbuddy_app_role()) = 'admin'
  or (select public.taskbuddy_admin_has_permission('kyc.read'::text))
);

alter policy "Admins review legacy personal KYC only"
on public.partner_kyc_submissions
using ((select public.taskbuddy_app_role()) = 'admin')
with check (
  (select public.taskbuddy_app_role()) = 'admin'
  and status = any (array['under_review'::text,'approved'::text,'rejected'::text])
  and (
    status <> all (array['approved'::text,'rejected'::text])
    or (reviewed_by = (select auth.uid()) and reviewed_at is not null)
  )
);

alter policy "Partners select own service categories"
on public.partner_service_categories
with check (
  partner_user_id = (select auth.uid())
  and (select public.taskbuddy_app_role()) = 'partner'
  and exists (
    select 1 from public.service_categories c
    where c.id = partner_service_categories.service_category_id
      and c.activation_status = 'active'
  )
  and not exists (
    select 1
    from public.partner_profiles pp
    join public.service_categories c on c.id = partner_service_categories.service_category_id
    where pp.user_id = (select auth.uid())
      and pp.vehicle_type = 'two_wheeler'
      and c.slug = 'pickup-drop'
      and not exists (
        select 1 from public.partner_identity_verifications v
        where v.partner_user_id = (select auth.uid())
          and v.identity_type = 'vehicle_rc'
          and v.status = 'verified'
      )
  )
);

alter policy "TaskBuddy Admin can read diagnostics"
on public.taskbuddy_error_events
using (
  ((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin'
  or (select public.taskbuddy_admin_has_permission('diagnostics.read'::text))
);

alter policy "TaskBuddy Admin can update diagnostics"
on public.taskbuddy_error_events
using (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin')
with check (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');

alter policy "taskbuddy finance admin select"
on public.taskbuddy_finance_ledger
using (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');

alter policy "taskbuddy approvals admin insert"
on public.taskbuddy_founder_approvals
with check (
  ((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin'
  and requested_by = (select auth.uid())
);

alter policy "taskbuddy approvals admin select"
on public.taskbuddy_founder_approvals
using (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');

alter policy "taskbuddy approvals admin update"
on public.taskbuddy_founder_approvals
using (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin')
with check (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');
