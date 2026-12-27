-- Keep OTA controls restricted to Founder Super Admin while avoiding per-row JWT evaluation.
drop policy if exists "Super admins manage OTA releases" on public.taskbuddy_ota_releases;
create policy "Super admins manage OTA releases" on public.taskbuddy_ota_releases
  for all to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');

drop policy if exists "Super admins read OTA device events" on public.taskbuddy_ota_device_events;
create policy "Super admins read OTA device events" on public.taskbuddy_ota_device_events
  for select to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');

-- Preserve the existing customer-own/admin-read rule with initPlan-friendly auth calls.
drop policy if exists "Customers and admins read payment orders" on public.taskbuddy_payment_orders;
create policy "Customers and admins read payment orders" on public.taskbuddy_payment_orders
  for select to authenticated
  using (
    customer_user_id = (select auth.uid())
    or (select public.taskbuddy_app_role()) = 'admin'
  );
