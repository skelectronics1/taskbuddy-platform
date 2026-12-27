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
as $function$
declare
  v_booking public.bookings%rowtype;
  v_captured_at timestamptz := coalesce(p_captured_at, now());
begin
  if auth.uid() is null then
    raise exception 'Authenticated Partner session required.' using errcode = '42501';
  end if;
  if coalesce((select public.taskbuddy_app_role()), '') <> 'partner' then
    raise exception 'Only the assigned Partner can publish booking location.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.taskbuddy_feature_controls where feature_key = 'maps_provider' and enabled is true)
    or not exists (select 1 from public.taskbuddy_feature_controls where feature_key = 'live_location_tracking' and enabled is true)
    or not exists (select 1 from public.taskbuddy_feature_controls where feature_key = 'partner_live_updates' and enabled is true) then
    raise exception 'Live location sharing is disabled by Founder Admin.' using errcode = '42501';
  end if;
  if p_booking_id is null or p_latitude is null or p_longitude is null
    or p_latitude < -90 or p_latitude > 90 or p_longitude < -180 or p_longitude > 180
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
  insert into public.booking_live_locations (
    booking_id, partner_user_id, latitude, longitude, accuracy_m, heading_degrees, speed_mps, captured_at, updated_at
  ) values (
    p_booking_id, auth.uid(), p_latitude, p_longitude, p_accuracy_m, p_heading_degrees, p_speed_mps, v_captured_at, now()
  )
  on conflict (booking_id) do update set
    partner_user_id = excluded.partner_user_id, latitude = excluded.latitude, longitude = excluded.longitude,
    accuracy_m = excluded.accuracy_m, heading_degrees = excluded.heading_degrees, speed_mps = excluded.speed_mps,
    captured_at = excluded.captured_at, updated_at = now()
  where public.booking_live_locations.partner_user_id = auth.uid()
    and public.booking_live_locations.captured_at < excluded.captured_at;
  return v_captured_at;
end;
$function$;