-- Verify Partner eligibility is rechecked inside the final offer-acceptance trigger.
-- Catalog-only regression; no Partner or booking rows are created or modified.
DO $$
DECLARE
  v_definition text;
  v_is_security_definer boolean;
  v_settings text[];
  v_required text[] := ARRAY[
    'service_not_active',
    'partner_not_available',
    'partner_service_not_selected',
    'partner_area_not_selected',
    'pickup_drop_vehicle_required',
    'pickup_drop_rc_not_verified',
    'pet_care_opt_in_required',
    'driving_license_not_verified',
    'partner_specialist_skill_not_verified',
    'partner_service_categories',
    'partner_service_areas',
    'partner_identity_verifications',
    'partner_skill_documents'
  ];
  v_token text;
BEGIN
  IF to_regprocedure('private.apply_partner_offer_response()') IS NULL THEN
    RAISE EXCEPTION 'Partner offer acceptance trigger function is missing';
  END IF;

  SELECT pg_get_functiondef(p.oid), p.prosecdef, p.proconfig
    INTO v_definition, v_is_security_definer, v_settings
  FROM pg_proc p
  WHERE p.oid = 'private.apply_partner_offer_response()'::regprocedure;

  IF NOT v_is_security_definer THEN
    RAISE EXCEPTION 'Partner offer acceptance must execute as SECURITY DEFINER';
  END IF;

  IF NOT ('search_path=""' = ANY(coalesce(v_settings, ARRAY[]::text[]))) THEN
    RAISE EXCEPTION 'Partner offer acceptance must pin an empty search_path';
  END IF;

  FOREACH v_token IN ARRAY v_required LOOP
    IF position(v_token IN lower(v_definition)) = 0 THEN
      RAISE EXCEPTION 'Partner offer acceptance is missing eligibility guard: %', v_token;
    END IF;
  END LOOP;
END;
$$;
