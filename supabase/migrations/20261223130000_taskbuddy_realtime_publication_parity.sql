-- Reconcile the Production realtime publication membership after the candidate's
-- consolidated migrations have created every application table.
DO $$
DECLARE
  v_table text;
  v_tables text[] := ARRAY[
    'customer_profiles',
    'partner_profiles',
    'customer_addresses',
    'bookings',
    'booking_events',
    'partner_kyc_review_cases',
    'partner_service_areas',
    'partner_service_categories',
    'support_tickets',
    'app_feedback',
    'saarthi_alerts',
    'saarthi_conversations',
    'saarthi_messages',
    'service_categories',
    'service_areas',
    'admin_audit_log'
  ];
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    RAISE EXCEPTION 'supabase_realtime publication is missing';
  END IF;

  FOREACH v_table IN ARRAY v_tables LOOP
    IF to_regclass(format('public.%I', v_table)) IS NULL THEN
      RAISE EXCEPTION 'Required realtime table public.% is missing', v_table;
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = v_table
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
    END IF;
  END LOOP;
END;
$$;
