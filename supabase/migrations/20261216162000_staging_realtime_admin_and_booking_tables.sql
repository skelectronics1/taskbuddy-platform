-- Keep role-scoped live screens in sync without bypassing table RLS.
-- Coordinate-bearing booking_live_locations is intentionally excluded while live tracking is disabled.
DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'bookings',
    'booking_events',
    'customer_profiles',
    'partner_profiles',
    'support_tickets',
    'app_feedback',
    'partner_live_photos'
  ] LOOP
    IF to_regclass(format('public.%I', table_name)) IS NOT NULL
       AND NOT EXISTS (
         SELECT 1
         FROM pg_publication_tables
         WHERE pubname = 'supabase_realtime'
           AND schemaname = 'public'
           AND tablename = table_name
       ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', table_name);
    END IF;
  END LOOP;
END
$$;
