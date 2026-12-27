-- Booking-scoped live location: partner writes through a guarded RPC; only booking participants can read.
create table if not exists public.booking_live_locations (
  booking_id uuid primary key references public.bookings(id) on delete cascade,
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_m double precision check (accuracy_m is null or accuracy_m between 0 and 500),
  heading_degrees double precision check (heading_degrees is null or heading_degrees between 0 and 360),
  speed_mps double precision check (speed_mps is null or speed_mps between 0 and 100),
  captured_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists booking_live_locations_partner_idx
  on public.booking_live_locations(partner_user_id, captured_at desc);

alter table public.booking_live_locations enable row level security;
revoke all on public.booking_live_locations from anon, authenticated;
grant select on public.booking_live_locations to authenticated;

drop policy if exists "Booking participants read active live location" on public.booking_live_locations;
create policy "Booking participants read active live location"
on public.booking_live_locations
for select
to authenticated
using (
  exists (
    select 1
    from public.bookings b
    where b.id = booking_live_locations.booking_id
      and b.partner_user_id = booking_live_locations.partner_user_id
      and b.booking_status in ('assigned','partner_en_route','in_progress')
      and (
        (b.customer_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'customer')
        or
        (b.partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner')
        or
        (select public.taskbuddy_app_role()) = 'admin'
      )
  )
);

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
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings%rowtype;
  v_captured_at timestamptz := coalesce(p_captured_at, now());
begin
  if auth.uid() is null then
    raise exception 'Authenticated Partner session required.' using errcode = '42501';
  end if;
  if (select public.taskbuddy_app_role()) <> 'partner' then
    raise exception 'Only the assigned Partner can publish booking location.' using errcode = '42501';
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

  select * into v_booking
  from public.bookings
  where id = p_booking_id
    and partner_user_id = auth.uid()
    and booking_status in ('assigned','partner_en_route','in_progress')
  for update;

  if not found then
    raise exception 'No active booking is assigned to this Partner.' using errcode = '42501';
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
$$;

revoke all on function public.taskbuddy_publish_booking_location(uuid,double precision,double precision,double precision,double precision,double precision,timestamptz) from public, anon;
grant execute on function public.taskbuddy_publish_booking_location(uuid,double precision,double precision,double precision,double precision,double precision,timestamptz) to authenticated;

create or replace function public.taskbuddy_clear_inactive_booking_location()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.booking_status not in ('assigned','partner_en_route','in_progress')
    or old.partner_user_id is distinct from new.partner_user_id then
    delete from public.booking_live_locations where booking_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists taskbuddy_clear_inactive_booking_location on public.bookings;
create trigger taskbuddy_clear_inactive_booking_location
after update of booking_status, partner_user_id on public.bookings
for each row
execute function public.taskbuddy_clear_inactive_booking_location();

do $$
begin
  alter publication supabase_realtime add table public.booking_live_locations;
exception
  when duplicate_object then null;
end
$$;
