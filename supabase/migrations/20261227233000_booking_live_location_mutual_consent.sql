-- Booking-scoped mutual consent for live location (CUS live-location rules).
-- Additive only. Do not apply to Production without the approved migration gate.

create table if not exists public.booking_live_location_consents (
  booking_id uuid primary key references public.bookings(id) on delete cascade,
  customer_user_id uuid not null references auth.users(id),
  partner_user_id uuid not null references auth.users(id),
  customer_consented_at timestamptz,
  partner_consented_at timestamptz,
  session_started_at timestamptz,
  stopped_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint booking_live_location_consents_distinct_parties
    check (customer_user_id <> partner_user_id)
);

alter table public.booking_live_location_consents enable row level security;
revoke all on table public.booking_live_location_consents from public, anon, authenticated;

create or replace function public.taskbuddy_set_booking_location_consent(
  p_booking_id uuid,
  p_consented boolean
)
returns table(session_active boolean, consent_updated_at timestamptz)
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_customer_id uuid;
  v_partner_id uuid;
  v_status text;
  v_customer_consent timestamptz;
  v_partner_consent timestamptz;
  v_started_at timestamptz;
  v_stopped_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  v_role := public.taskbuddy_app_role();
  select b.customer_user_id, b.partner_user_id, b.booking_status
    into v_customer_id, v_partner_id, v_status
  from public.bookings b
  where b.id = p_booking_id
  for update;
  if not found or v_status not in ('assigned','partner_en_route','in_progress') then
    raise exception 'Booking is not active for live location consent' using errcode = '42501';
  end if;
  if not ((v_role = 'customer' and v_customer_id = v_user_id)
       or (v_role = 'partner' and v_partner_id = v_user_id)) then
    raise exception 'Only the current booking participants can manage consent' using errcode = '42501';
  end if;

  insert into public.booking_live_location_consents
    (booking_id, customer_user_id, partner_user_id, updated_at)
  values (p_booking_id, v_customer_id, v_partner_id, now())
  on conflict (booking_id) do update
    set customer_user_id = excluded.customer_user_id,
        partner_user_id = excluded.partner_user_id,
        updated_at = now();

  select c.customer_consented_at, c.partner_consented_at,
         c.session_started_at, c.stopped_at
    into v_customer_consent, v_partner_consent, v_started_at, v_stopped_at
  from public.booking_live_location_consents c
  where c.booking_id = p_booking_id
  for update;

  if not p_consented then
    update public.booking_live_location_consents
      set customer_consented_at = null,
          partner_consented_at = null,
          session_started_at = null,
          stopped_at = now(),
          updated_at = now()
    where booking_id = p_booking_id;
    delete from public.booking_live_locations where booking_id = p_booking_id;
    return query select false, now();
    return;
  end if;

  if v_role = 'customer' then
    v_customer_consent := now();
  else
    v_partner_consent := now();
  end if;

  update public.booking_live_location_consents
    set customer_consented_at = v_customer_consent,
        partner_consented_at = v_partner_consent,
        session_started_at = case
          when v_customer_consent is not null and v_partner_consent is not null
            then coalesce(v_started_at, now())
          else null
        end,
        stopped_at = null,
        updated_at = now()
  where booking_id = p_booking_id;

  return query
    select (v_customer_consent is not null and v_partner_consent is not null),
           now();
end;
$function$;

revoke all on function public.taskbuddy_set_booking_location_consent(uuid, boolean) from public, anon;
grant execute on function public.taskbuddy_set_booking_location_consent(uuid, boolean) to authenticated;

create or replace function public.taskbuddy_publish_booking_location(
  p_booking_id uuid,
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m double precision default null,
  p_heading_degrees double precision default null,
  p_speed_mps double precision default null,
  p_captured_at timestamptz default now()
)
returns timestamptz
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  v_booking public.bookings%rowtype;
  v_captured_at timestamptz := coalesce(p_captured_at, now());
begin
  if auth.uid() is null then
    raise exception 'Authenticated Partner session required.' using errcode = '42501';
  end if;
  if coalesce(public.taskbuddy_app_role(), '') <> 'partner' then
    raise exception 'Only the assigned Partner can publish booking location.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.taskbuddy_feature_controls
    where feature_key = 'maps_provider' and enabled is true
  ) or not exists (
    select 1 from public.taskbuddy_feature_controls
    where feature_key = 'live_location_tracking' and enabled is true
  ) or not exists (
    select 1 from public.taskbuddy_feature_controls
    where feature_key = 'partner_live_updates' and enabled is true
  ) then
    raise exception 'Live location sharing is disabled by Founder Admin.' using errcode = '42501';
  end if;
  if p_booking_id is null
    or p_latitude is null or p_longitude is null
    or p_latitude < -90 or p_latitude > 90
    or p_longitude < -180 or p_longitude > 180
    or (p_accuracy_m is not null and (p_accuracy_m < 0 or p_accuracy_m > 500))
    or (p_heading_degrees is not null and (p_heading_degrees < 0 or p_heading_degrees > 360))
    or (p_speed_mps is not null and (p_speed_mps < 0 or p_speed_mps > 100)) then
    raise exception 'Invalid GPS coordinates or sensor values.' using errcode = '22023';
  end if;
  if v_captured_at < now() - interval '3 minutes' or v_captured_at > now() + interval '30 seconds' then
    raise exception 'GPS sample is too old or has an invalid device timestamp.' using errcode = '22023';
  end if;
  select * into v_booking from public.bookings
  where id = p_booking_id and partner_user_id = auth.uid()
    and booking_status in ('assigned','partner_en_route','in_progress')
  for update;
  if not found then
    raise exception 'No active booking is assigned to this Partner.' using errcode = '42501';
  end if;
  if not exists (
    select 1
    from public.booking_live_location_consents c
    where c.booking_id = p_booking_id
      and c.customer_user_id = v_booking.customer_user_id
      and c.partner_user_id = v_booking.partner_user_id
      and c.customer_consented_at is not null
      and c.partner_consented_at is not null
      and c.session_started_at is not null
      and c.stopped_at is null
  ) then
    raise exception 'Mutual Customer and Partner consent is required for live location.' using errcode = '42501';
  end if;
  insert into public.booking_live_locations (
    booking_id, partner_user_id, latitude, longitude,
    accuracy_m, heading_degrees, speed_mps, captured_at, updated_at
  ) values (
    p_booking_id, auth.uid(), p_latitude, p_longitude,
    p_accuracy_m, p_heading_degrees, p_speed_mps, v_captured_at, now()
  )
  on conflict (booking_id) do update set
    partner_user_id = excluded.partner_user_id,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    accuracy_m = excluded.accuracy_m,
    heading_degrees = excluded.heading_degrees,
    speed_mps = excluded.speed_mps,
    captured_at = excluded.captured_at,
    updated_at = now()
  where public.booking_live_locations.partner_user_id = auth.uid()
    and public.booking_live_locations.captured_at < excluded.captured_at;
  return v_captured_at;
end;
$function$;

revoke all on function public.taskbuddy_publish_booking_location(uuid, double precision, double precision, double precision, double precision, double precision, timestamptz) from public, anon;
grant execute on function public.taskbuddy_publish_booking_location(uuid, double precision, double precision, double precision, double precision, double precision, timestamptz) to authenticated;

create or replace function private.reset_booking_live_location_on_lifecycle_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $function$
begin
  if new.partner_user_id is distinct from old.partner_user_id
     or new.booking_status in ('completed','cancelled','canceled') then
    delete from public.booking_live_locations where booking_id = new.id;
    delete from public.booking_live_location_consents where booking_id = new.id;
  end if;
  return new;
end;
$function$;

revoke all on function private.reset_booking_live_location_on_lifecycle_change() from public, anon, authenticated;
drop trigger if exists trg_reset_booking_live_location_on_lifecycle_change on public.bookings;
create trigger trg_reset_booking_live_location_on_lifecycle_change
after update of partner_user_id, booking_status on public.bookings
for each row
when (old.partner_user_id is distinct from new.partner_user_id
   or new.booking_status in ('completed','cancelled','canceled'))
execute function private.reset_booking_live_location_on_lifecycle_change();

drop policy if exists "Booking participants read mutually consented fresh live location" on public.booking_live_locations;
create policy "Booking participants read mutually consented fresh live location"
on public.booking_live_locations
for select
to authenticated
using (
  captured_at >= now() - interval '5 minutes'
  and exists (
    select 1
    from public.bookings b
    join public.booking_live_location_consents c
      on c.booking_id = b.id
     and c.customer_user_id = b.customer_user_id
     and c.partner_user_id = b.partner_user_id
    where b.id = booking_live_locations.booking_id
      and b.booking_status in ('assigned','partner_en_route','in_progress')
      and c.customer_consented_at is not null
      and c.partner_consented_at is not null
      and c.session_started_at is not null
      and c.stopped_at is null
      and (
        (public.taskbuddy_app_role() = 'customer' and b.customer_user_id = auth.uid())
        or
        (public.taskbuddy_app_role() = 'partner' and b.partner_user_id = auth.uid())
      )
  )
);

comment on table public.booking_live_location_consents is
  'Booking-scoped mutual consent. Either participant withdrawal clears both consents and the live location point; reassignment/completion/cancellation resets the session.';
