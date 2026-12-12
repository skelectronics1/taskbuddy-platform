drop policy if exists "Admins review personal KYC" on public.partner_kyc_submissions;
drop policy if exists "Partners resubmit rejected personal KYC" on public.partner_kyc_submissions;
create policy "Partners resubmit rejected KYC or Admin review"
on public.partner_kyc_submissions for update to authenticated
using (
  (select public.taskbuddy_app_role()) = 'admin'
  or (
    partner_user_id = (select auth.uid())
    and (select public.taskbuddy_app_role()) = 'partner'
    and status = 'rejected'
  )
)
with check (
  (
    (select public.taskbuddy_app_role()) = 'admin'
    and status in ('under_review','approved','rejected')
    and (status not in ('approved','rejected') or (reviewed_by = (select auth.uid()) and reviewed_at is not null))
  )
  or (
    partner_user_id = (select auth.uid())
    and (select public.taskbuddy_app_role()) = 'partner'
    and status = 'pending'
    and reviewed_by is null
  )
);
