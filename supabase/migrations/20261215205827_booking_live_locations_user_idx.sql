-- Cover auth.users foreign-key cascade lookups for booking live-location points.
create index if not exists booking_live_locations_user_idx
  on public.booking_live_locations(user_id);
