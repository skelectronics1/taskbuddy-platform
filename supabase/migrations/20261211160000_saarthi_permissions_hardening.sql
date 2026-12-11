-- Tighten client grants on SAARTHI foundation tables.
-- Apply only after the base SAARTHI migration has been reviewed and tested.
revoke update on public.saarthi_alerts from authenticated;
grant update (status, acknowledged_at, resolved_at) on public.saarthi_alerts to authenticated;
drop policy if exists "Admin updates assigned SAARTHI alerts" on public.saarthi_alerts;
create policy "Admin updates assigned SAARTHI alert status"
on public.saarthi_alerts for update to authenticated
using (admin_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='admin')
with check (admin_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='admin');
revoke update on public.partner_kyc_review_cases from authenticated;
grant update (review_status, reviewed_at, reviewed_by) on public.partner_kyc_review_cases to authenticated;
create policy "Admin records final KYC review decision"
on public.partner_kyc_review_cases for update to authenticated
using ((select public.taskbuddy_app_role())='admin')
with check ((select public.taskbuddy_app_role())='admin' and reviewed_by=(select auth.uid()) and review_status in ('verified','rejected','manual_review'));
comment on column public.partner_kyc_review_cases.review_status is
'AI may set ai_reviewed/manual_review only. Final verified/rejected status requires an authorized human Admin.';
