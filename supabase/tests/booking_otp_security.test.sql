-- TaskBuddy booking OTP security regression assertions.
-- Run after migration 20261214150000_service_specific_non_expiring_booking_otp.sql.
-- This test reads catalog metadata and exercises cryptography in local variables only.
-- It does not create or modify bookings, OTP challenge rows, or customer/partner data.

DO $$
DECLARE
  v_key text;
  v_code text;
  v_cipher bytea;
  v_hmac_key bytea;
  v_hash bytea;
BEGIN
  IF to_regclass('public.booking_otp_challenges') IS NULL THEN
    RAISE EXCEPTION 'booking_otp_challenges table is missing';
  END IF;

  IF to_regclass('public.bookings') IS NULL THEN
    RAISE EXCEPTION 'public.bookings table is missing';
  END IF;

  v_key := private.taskbuddy_booking_otp_key();
  IF v_key IS NULL OR length(v_key) < 32 THEN
    RAISE EXCEPTION 'Vault OTP master key is unavailable or too short';
  END IF;

  v_code := private.taskbuddy_booking_otp_new_code();
  IF v_code !~ '^[0-9]{6}$' THEN
    RAISE EXCEPTION 'Cryptographic OTP generator did not return a six-digit code';
  END IF;

  -- Verify encrypted-code round trip without persisting or displaying the code.
  v_cipher := extensions.pgp_sym_encrypt(v_code, v_key);
  IF extensions.pgp_sym_decrypt(v_cipher, v_key) <> v_code THEN
    RAISE EXCEPTION 'Vault-key encryption/decryption round trip failed';
  END IF;

  -- Verify the same keyed SHA-256 HMAC construction used by the OTP RPCs.
  v_hmac_key := extensions.digest(
    convert_to(v_key || ':booking-otp-hmac', 'UTF8'),
    'sha256'
  );
  v_hash := extensions.hmac(
    convert_to('booking-test:arrival:' || v_code, 'UTF8'),
    v_hmac_key,
    'sha256'
  );
  IF octet_length(v_hash) <> 32 THEN
    RAISE EXCEPTION 'Keyed HMAC-SHA256 did not return a 32-byte digest';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'booking_otp_challenges'
      AND column_name = 'expires_at'
  ) THEN
    RAISE EXCEPTION 'Non-expiring OTP challenge table must not contain expires_at';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_class
    WHERE oid = 'public.booking_otp_challenges'::regclass
      AND relrowsecurity
  ) THEN
    RAISE EXCEPTION 'OTP challenge RLS must be enabled';
  END IF;

  IF has_table_privilege('anon', 'public.booking_otp_challenges', 'SELECT')
     OR has_table_privilege('authenticated', 'public.booking_otp_challenges', 'SELECT') THEN
    RAISE EXCEPTION 'Client roles must not read encrypted OTP challenges directly';
  END IF;

  IF has_table_privilege('anon', 'public.booking_otp_challenges', 'INSERT')
     OR has_table_privilege('authenticated', 'public.booking_otp_challenges', 'INSERT')
     OR has_table_privilege('anon', 'public.booking_otp_challenges', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.booking_otp_challenges', 'UPDATE')
     OR has_table_privilege('anon', 'public.booking_otp_challenges', 'DELETE')
     OR has_table_privilege('authenticated', 'public.booking_otp_challenges', 'DELETE') THEN
    RAISE EXCEPTION 'Client roles must not mutate OTP challenge rows directly';
  END IF;

  IF has_function_privilege('anon', 'public.taskbuddy_booking_otp_customer_code(uuid,text,uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.taskbuddy_booking_otp_customer_code(uuid,text,uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.taskbuddy_booking_otp_customer_status(uuid,uuid,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.taskbuddy_booking_otp_customer_status(uuid,uuid,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.taskbuddy_booking_otp_generate_completion(uuid,uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.taskbuddy_booking_otp_generate_completion(uuid,uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.taskbuddy_booking_otp_verify(uuid,text,uuid,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.taskbuddy_booking_otp_verify(uuid,text,uuid,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.taskbuddy_booking_otp_partner_status(uuid,uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.taskbuddy_booking_otp_partner_status(uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'OTP RPCs must not be directly executable by anon/authenticated';
  END IF;

  IF NOT has_function_privilege('service_role', 'public.taskbuddy_booking_otp_customer_code(uuid,text,uuid)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.taskbuddy_booking_otp_customer_status(uuid,uuid,text)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.taskbuddy_booking_otp_generate_completion(uuid,uuid)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.taskbuddy_booking_otp_verify(uuid,text,uuid,text)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.taskbuddy_booking_otp_partner_status(uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'service_role must execute all approved booking OTP RPCs';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'taskbuddy_booking_otp_key'
  ) THEN
    RAISE EXCEPTION 'Booking OTP encryption key is missing from Vault';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.bookings'::regclass
      AND tgname = 'reset_booking_stage_on_partner_reassignment'
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Partner reassignment OTP reset trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.bookings'::regclass
      AND tgname = 'enforce_booking_otp_workflow'
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Trusted OTP workflow guard trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.bookings'::regclass
      AND tgname = 'taskbuddy_booking_otp_lifecycle'
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Booking OTP lifecycle trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.bookings'::regclass
      AND tgname = 'enforce_booking_start_otp'
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Booking start OTP guard trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.bookings'::regclass
      AND tgname = 'enforce_booking_completion_otp'
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Booking completion OTP guard trigger is missing';
  END IF;

  IF position(
       'bike-ride' IN pg_get_functiondef('private.guard_booking_participant_updates()'::regprocedure)
     ) = 0
     OR position(
       'ride_start' IN pg_get_functiondef('private.guard_booking_participant_updates()'::regprocedure)
     ) = 0 THEN
    RAISE EXCEPTION 'Bike Ride completion must require verified Ride Start OTP';
  END IF;

  IF position(
       'extensions.hmac' IN pg_get_functiondef('private.taskbuddy_create_booking_otp(uuid,text)'::regprocedure)
     ) = 0
     OR position(
       'extensions.hmac' IN pg_get_functiondef('public.taskbuddy_booking_otp_verify(uuid,text,uuid,text)'::regprocedure)
     ) = 0 THEN
    RAISE EXCEPTION 'OTP creation and verification must use keyed HMAC-SHA256';
  END IF;
END;
$$;
