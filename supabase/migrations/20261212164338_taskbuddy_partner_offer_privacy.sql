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

drop policy if exists "Partners read own booking offers" on public.booking_partner_offers;
create policy "Partners read own booking offers" on public.booking_partner_offers
for select to authenticated using(
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_live_offers' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled)
);
drop policy if exists "Partners respond to own pending booking offers" on public.booking_partner_offers;
create policy "Partners respond to own pending booking offers" on public.booking_partner_offers
for update to authenticated
using(
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and offer_status='pending' and expires_at>now()
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled)
)
with check(
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and offer_status in ('accepted','rejected')
);
