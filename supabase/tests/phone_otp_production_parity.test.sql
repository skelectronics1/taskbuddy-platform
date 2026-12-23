-- Regression checks for the final Production phone-OTP schema represented by
-- the consolidated candidate migration. These are schema-only checks; the
-- Customer/Partner apps continue using their existing password login flows.

DO $$
DECLARE
  v_purpose_constraint text;
  v_create_definition text;
  v_lookup_definition text;
BEGIN
  IF to_regclass('public.taskbuddy_phone_otp_challenges') IS NULL THEN
    RAISE EXCEPTION 'Phone OTP challenge table is missing';
  END IF;

  SELECT pg_get_constraintdef(oid)
    INTO v_purpose_constraint
  FROM pg_constraint
  WHERE conrelid = 'public.taskbuddy_phone_otp_challenges'::regclass
    AND conname = 'taskbuddy_phone_otp_challenges_purpose_check';

  IF v_purpose_constraint IS NULL
     OR position('customer_login' IN v_purpose_constraint) = 0
     OR position('partner_login' IN v_purpose_constraint) = 0 THEN
    RAISE EXCEPTION 'Phone OTP purpose constraint does not match Production login/signup purpose set';
  END IF;

  v_create_definition := pg_get_functiondef(
    'public.create_taskbuddy_phone_otp_challenge(text,text,text,text,text,timestamp with time zone)'::regprocedure
  );
  IF position('customer_login' IN v_create_definition) = 0
     OR position('partner_login' IN v_create_definition) = 0
     OR position('p_app_name=''customer''' IN v_create_definition) = 0
     OR position('p_app_name=''partner''' IN v_create_definition) = 0
     OR position('pg_advisory_xact_lock' IN v_create_definition) = 0 THEN
    RAISE EXCEPTION 'Phone OTP challenge RPC is missing final app-bound login/signup and serialization guards';
  END IF;

  v_lookup_definition := pg_get_functiondef(
    'public.taskbuddy_lookup_auth_user_by_phone(text)'::regprocedure
  );
  IF position('regexp_replace' IN v_lookup_definition) = 0 THEN
    RAISE EXCEPTION 'Phone lookup does not normalize phone-number formatting';
  END IF;

  IF has_function_privilege(
       'anon',
       'public.create_taskbuddy_phone_otp_challenge(text,text,text,text,text,timestamp with time zone)',
       'EXECUTE'
     )
     OR has_function_privilege(
       'authenticated',
       'public.create_taskbuddy_phone_otp_challenge(text,text,text,text,text,timestamp with time zone)',
       'EXECUTE'
     )
     OR NOT has_function_privilege(
       'service_role',
       'public.create_taskbuddy_phone_otp_challenge(text,text,text,text,text,timestamp with time zone)',
       'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'Phone OTP challenge RPC must remain service_role-only';
  END IF;
END;
$$;
