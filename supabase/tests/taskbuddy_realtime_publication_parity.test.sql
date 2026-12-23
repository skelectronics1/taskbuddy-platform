-- Verify all core realtime tables expected by Production are in supabase_realtime.
DO $$
DECLARE
  v_missing text[];
BEGIN
  SELECT array_agg(expected.table_name ORDER BY expected.table_name)
    INTO v_missing
  FROM unnest(ARRAY[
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
  ]) AS expected(table_name)
  WHERE NOT EXISTS (
    SELECT 1 FROM pg_publication_tables p
    WHERE p.pubname='supabase_realtime'
      AND p.schemaname='public'
      AND p.tablename=expected.table_name
  );

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Production realtime publication membership missing: %', v_missing;
  END IF;
END;
$$;
