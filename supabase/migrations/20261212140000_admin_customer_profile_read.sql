-- Allow authorized Founder/Admin to view customer profiles for operational support.
-- Customer self-access remains unchanged; no other role can read these records.
drop policy if exists "Customers can read their own profile" on public.customer_profiles;
create policy "Customers and admins read permitted customer profiles"
on public.customer_profiles for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.taskbuddy_app_role()) = 'admin'
);
