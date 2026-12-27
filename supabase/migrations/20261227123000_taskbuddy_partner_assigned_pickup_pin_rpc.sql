create or replace function public.taskbuddy_get_assigned_booking_pickup(p_booking_id uuid)
returns table (
  latitude double precision,
  longitude double precision,
  address_text text,
  locality text,
  city text,
  state text,
  postal_code text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_customer_id uuid;
  v_address_id uuid;
  v_snapshot jsonb;
  v_latitude double precision;
  v_longitude double precision;
  v_address_text text;
  v_locality text;
  v_city text;
  v_state text;
  v_postal_code text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if coalesce(public.taskbuddy_app_role(), '') <> 'partner' then
    raise exception 'Partner role required' using errcode = '42501';
  end if;

  select b.customer_user_id, b.customer_address_id, b.address_snapshot
    into v_customer_id, v_address_id, v_snapshot
  from public.bookings b
  where b.id = p_booking_id
    and b.partner_user_id = v_user_id
    and b.booking_status in ('assigned', 'partner_en_route', 'in_progress');

  if not found then
    raise exception 'Booking is not assigned to this Partner or is not active' using errcode = '42501';
  end if;

  select
    coalesce(ca.latitude, nullif(v_snapshot->>'latitude', '')::double precision),
    coalesce(ca.longitude, nullif(v_snapshot->>'longitude', '')::double precision),
    coalesce(ca.address_text, v_snapshot->>'address_text'),
    coalesce(ca.locality, v_snapshot->>'locality'),
    coalesce(ca.city, v_snapshot->>'city'),
    coalesce(ca.state, v_snapshot->>'state'),
    coalesce(ca.postal_code, v_snapshot->>'postal_code')
  into v_latitude, v_longitude, v_address_text, v_locality, v_city, v_state, v_postal_code
  from (select 1) seed
  left join public.customer_addresses ca
    on ca.id = v_address_id
   and ca.customer_user_id = v_customer_id;

  if v_latitude is null or v_longitude is null
     or v_latitude < -90 or v_latitude > 90
     or v_longitude < -180 or v_longitude > 180 then
    raise exception 'Verified pickup coordinates are not available for this booking' using errcode = '22023';
  end if;

  return query select v_latitude, v_longitude, v_address_text, v_locality, v_city, v_state, v_postal_code;
end;
$$;

revoke all on function public.taskbuddy_get_assigned_booking_pickup(uuid) from public, anon;
grant execute on function public.taskbuddy_get_assigned_booking_pickup(uuid) to authenticated;
