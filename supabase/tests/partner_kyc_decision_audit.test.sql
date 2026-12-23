-- Partner KYC audit and mandatory manual-review regression assertions.
-- Run on an isolated local Supabase database after all repository migrations.
-- This is metadata-only: it does not create or modify Partner/customer records.

DO $$
DECLARE
  v_constraint text;
  v_guard text;
  v_trigger_count integer;
BEGIN
  SELECT pg_get_constraintdef(c.oid)
    INTO v_constraint
  FROM pg_constraint c
  WHERE c.conrelid='public.partner_kyc_access_audit'::regclass
    AND c.conname='partner_kyc_access_audit_resource_type_check';

  IF v_constraint IS NULL
     OR position('identity_verification' IN v_constraint)=0
     OR position('compliance_document' IN v_constraint)=0
     OR position('kyc_review_case' IN v_constraint)=0 THEN
    RAISE EXCEPTION 'KYC audit resource allowlist is missing a supported resource type';
  END IF;

  SELECT count(*) INTO v_trigger_count
  FROM pg_trigger t
  JOIN pg_class c ON c.oid=t.tgrelid
  JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal
    AND n.nspname='public'
    AND (
      (c.relname='partner_identity_verifications' AND t.tgname='audit_partner_identity_verification_decision')
      OR (c.relname='partner_live_photos' AND t.tgname='audit_partner_live_photo_decision')
      OR (c.relname='partner_kyc_review_cases' AND t.tgname='audit_partner_kyc_review_case_decision')
    );

  IF v_trigger_count <> 3 THEN
    RAISE EXCEPTION 'Expected transactional audit triggers for identity, live-photo and KYC review-case decisions';
  END IF;

  SELECT pg_get_functiondef(p.oid)
    INTO v_guard
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public'
    AND p.proname='guard_partner_profile_activation_changes';

  IF v_guard IS NULL
     OR position('PARTNER_MANUAL_KYC_APPROVAL_REQUIRED' IN v_guard)=0
     OR position('partner_kyc_submissions' IN v_guard)=0
     OR position('verified_name' IN v_guard)=0
     OR position('verified_date_of_birth' IN v_guard)=0
     OR position('verified_address' IN v_guard)=0 THEN
    RAISE EXCEPTION 'Provider-OFF activation must require an approved manual KYC submission';
  END IF;

  -- Fresh-install notification schema must exist before the later privilege/RLS hardening migrations.
  IF to_regclass('public.taskbuddy_notifications') IS NULL
     OR to_regclass('public.taskbuddy_notification_devices') IS NULL
     OR to_regclass('public.taskbuddy_notification_preferences') IS NULL
     OR to_regclass('private.taskbuddy_notification_outbox') IS NULL
     OR to_regclass('private.taskbuddy_notification_delivery_log') IS NULL THEN
    RAISE EXCEPTION 'Notification schema foundation is incomplete on a clean database reset';
  END IF;

  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='private.taskbuddy_notification_outbox'::regclass)
     OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid='private.taskbuddy_notification_delivery_log'::regclass) THEN
    RAISE EXCEPTION 'Private notification internal tables must have RLS enabled';
  END IF;
END;
$$;
