-- Do not expose a pending booking's complete row to every Partner who receives an offer.
-- The taskbuddy-partner-offers Edge Function returns only the minimal fields needed to decide.
drop policy if exists "Booking participants admins and offered partners read bookings" on public.bookings;
drop policy if exists "Booking participants and admins read bookings" on public.bookings;
create policy "Booking participants and admins read bookings" on public.bookings
for select to authenticated using(
 (customer_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='customer')
 or (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner')
 or (select public.taskbuddy_app_role())='admin'
);
