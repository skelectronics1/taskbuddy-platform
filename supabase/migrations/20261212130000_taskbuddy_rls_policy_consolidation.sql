-- Consolidate overlapping permissive SELECT policies without broadening access.
drop policy if exists "Authenticated users read active service categories" on public.service_categories;
drop policy if exists "Admins manage service categories" on public.service_categories;
create policy "Read active service categories or all as admin"
on public.service_categories for select to authenticated
using (activation_status = 'active' or (select public.taskbuddy_app_role()) = 'admin');
create policy "Admins insert service categories"
on public.service_categories for insert to authenticated
with check ((select public.taskbuddy_app_role()) = 'admin');
create policy "Admins update service categories"
on public.service_categories for update to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin');
create policy "Admins delete service categories"
on public.service_categories for delete to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');

drop policy if exists "Authenticated users read active service areas" on public.service_areas;
drop policy if exists "Admins manage service areas" on public.service_areas;
create policy "Read active service areas or all as admin"
on public.service_areas for select to authenticated
using (activation_status = 'active' or (select public.taskbuddy_app_role()) = 'admin');
create policy "Admins insert service areas"
on public.service_areas for insert to authenticated
with check ((select public.taskbuddy_app_role()) = 'admin');
create policy "Admins update service areas"
on public.service_areas for update to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin');
create policy "Admins delete service areas"
on public.service_areas for delete to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');

drop policy if exists "Partners read own partner profile" on public.partner_profiles;
drop policy if exists "Admins read partner profiles" on public.partner_profiles;
drop policy if exists "Admins update partner profiles" on public.partner_profiles;
create policy "Partners read own profile and admins read all profiles"
on public.partner_profiles for select to authenticated
using (
  (user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner')
  or (select public.taskbuddy_app_role()) = 'admin'
);

drop policy if exists "Partners read own service categories" on public.partner_service_categories;
drop policy if exists "Admins read partner service categories" on public.partner_service_categories;
create policy "Partners read own service categories and admins read all"
on public.partner_service_categories for select to authenticated
using (
  (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner')
  or (select public.taskbuddy_app_role()) = 'admin'
);

drop policy if exists "Partners read own service areas" on public.partner_service_areas;
drop policy if exists "Admins read partner service areas" on public.partner_service_areas;
create policy "Partners read own service areas and admins read all"
on public.partner_service_areas for select to authenticated
using (
  (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner')
  or (select public.taskbuddy_app_role()) = 'admin'
);

drop policy if exists "Customers manage own addresses" on public.customer_addresses;
drop policy if exists "Admins read customer addresses" on public.customer_addresses;
create policy "Customers read own addresses or admins read all"
on public.customer_addresses for select to authenticated
using (
  (customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer')
  or (select public.taskbuddy_app_role()) = 'admin'
);
create policy "Customers insert own addresses"
on public.customer_addresses for insert to authenticated
with check (customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer');
create policy "Customers update own addresses"
on public.customer_addresses for update to authenticated
using (customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer')
with check (customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer');
create policy "Customers delete own addresses"
on public.customer_addresses for delete to authenticated
using (customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer');

drop policy if exists "Customers read own bookings" on public.bookings;
drop policy if exists "Assigned partners read assigned bookings" on public.bookings;
drop policy if exists "Admins read all bookings" on public.bookings;
create policy "Booking participants and admins read bookings"
on public.bookings for select to authenticated
using (
  ((customer_user_id = (select auth.uid()) or partner_user_id = (select auth.uid()))
   and (select public.taskbuddy_app_role()) in ('customer','partner'))
  or (select public.taskbuddy_app_role()) = 'admin'
);

drop policy if exists "Partners read own KYC review outcome" on public.partner_kyc_review_cases;
drop policy if exists "Admin reads KYC review cases" on public.partner_kyc_review_cases;
create policy "Partners read own KYC outcome and admins read all"
on public.partner_kyc_review_cases for select to authenticated
using (
  (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner')
  or (select public.taskbuddy_app_role()) = 'admin'
);

drop policy if exists "Users read own support tickets" on public.support_tickets;
drop policy if exists "Admins read support tickets" on public.support_tickets;
create policy "Users read own support tickets or admins read all"
on public.support_tickets for select to authenticated
using (
  (requester_user_id = (select auth.uid()) and requester_role = (select public.taskbuddy_app_role()))
  or (select public.taskbuddy_app_role()) = 'admin'
);

drop policy if exists "Users read own app feedback" on public.app_feedback;
drop policy if exists "Admins read app feedback" on public.app_feedback;
create policy "Users read own feedback or admins read all"
on public.app_feedback for select to authenticated
using (
  (reporter_user_id = (select auth.uid()) and reporter_role = (select public.taskbuddy_app_role()))
  or (select public.taskbuddy_app_role()) = 'admin'
);
