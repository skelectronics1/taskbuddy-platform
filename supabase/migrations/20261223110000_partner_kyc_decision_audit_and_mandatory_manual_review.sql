-- Candidate-only Partner KYC hardening.
-- This migration is intentionally not applied to Production. Reconcile the
-- candidate migration history with the live database before any deployment.

ALTER TABLE public.partner_kyc_access_audit
  DROP CONSTRAINT IF EXISTS partner_kyc_access_audit_resource_type_check;

ALTER TABLE public.partner_kyc_access_audit
  ADD CONSTRAINT partner_kyc_access_audit_resource_type_check
  CHECK (resource_type = ANY (ARRAY[
    'personal_kyc',
    'skill_document',
    'live_photo',
    'identity_verification',
    'compliance_document',
    'kyc_review_case'
  ]::text[]));

CREATE OR REPLACE FUNCTION public.audit_partner_identity_verification_decision()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status IN ('verified','failed','rejected') THEN
    INSERT INTO public.partner_kyc_access_audit
      (actor_user_id,partner_user_id,resource_type,resource_id,action)
    VALUES (
      (SELECT auth.uid()),
      NEW.partner_user_id,
      'identity_verification',
      NEW.id,
      CASE WHEN NEW.status='verified' THEN 'approve' ELSE 'reject' END
    );
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS audit_partner_identity_verification_decision
  ON public.partner_identity_verifications;
CREATE TRIGGER audit_partner_identity_verification_decision
AFTER UPDATE OF status ON public.partner_identity_verifications
FOR EACH ROW EXECUTE FUNCTION public.audit_partner_identity_verification_decision();

CREATE OR REPLACE FUNCTION public.audit_partner_live_photo_decision()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status IN ('reviewed','rejected') THEN
    INSERT INTO public.partner_kyc_access_audit
      (actor_user_id,partner_user_id,resource_type,resource_id,action)
    VALUES (
      (SELECT auth.uid()),
      NEW.partner_user_id,
      'live_photo',
      NEW.id,
      CASE WHEN NEW.status='reviewed' THEN 'approve' ELSE 'reject' END
    );
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS audit_partner_live_photo_decision
  ON public.partner_live_photos;
CREATE TRIGGER audit_partner_live_photo_decision
AFTER UPDATE OF status ON public.partner_live_photos
FOR EACH ROW EXECUTE FUNCTION public.audit_partner_live_photo_decision();

CREATE OR REPLACE FUNCTION public.audit_partner_kyc_review_case_decision()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  IF NEW.review_status IS DISTINCT FROM OLD.review_status
     AND NEW.review_status IN ('verified','rejected') THEN
    INSERT INTO public.partner_kyc_access_audit
      (actor_user_id,partner_user_id,resource_type,resource_id,action)
    VALUES (
      (SELECT auth.uid()),
      NEW.partner_user_id,
      'kyc_review_case',
      NEW.id,
      CASE WHEN NEW.review_status='verified' THEN 'approve' ELSE 'reject' END
    );
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS audit_partner_kyc_review_case_decision
  ON public.partner_kyc_review_cases;
CREATE TRIGGER audit_partner_kyc_review_case_decision
AFTER UPDATE OF review_status ON public.partner_kyc_review_cases
FOR EACH ROW EXECUTE FUNCTION public.audit_partner_kyc_review_case_decision();

-- KYC remains mandatory even when the external provider is disabled.
-- In provider-OFF mode, a Founder/Admin must approve the existing manual
-- personal-KYC submission. Provider-OFF is not an activation bypass.
CREATE OR REPLACE FUNCTION public.guard_partner_profile_activation_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
DECLARE
  v_role text;
  v_provider_enabled boolean;
BEGIN
  v_role := (SELECT public.taskbuddy_app_role());

  IF v_role = 'partner' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.taskbuddy_feature_controls
      WHERE feature_key='partner_app' AND enabled
    ) THEN
      RAISE EXCEPTION 'PARTNER_APP_DISABLED';
    END IF;

    IF NEW.onboarding_status IS DISTINCT FROM OLD.onboarding_status THEN
      RAISE EXCEPTION 'Partner cannot change onboarding activation status';
    END IF;

    IF (NEW.display_name IS DISTINCT FROM OLD.display_name
        OR NEW.city IS DISTINCT FROM OLD.city
        OR NEW.state IS DISTINCT FROM OLD.state
        OR NEW.vehicle_type IS DISTINCT FROM OLD.vehicle_type
        OR NEW.pet_care_opt_in IS DISTINCT FROM OLD.pet_care_opt_in)
       AND NOT EXISTS (
         SELECT 1 FROM public.taskbuddy_feature_controls
         WHERE feature_key='partner_profile_setup' AND enabled
       ) THEN
      RAISE EXCEPTION 'PARTNER_PROFILE_SETUP_DISABLED';
    END IF;

    IF NEW.availability_status IS DISTINCT FROM OLD.availability_status THEN
      IF OLD.onboarding_status <> 'verified' THEN
        RAISE EXCEPTION 'Partner activation is required before going available';
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM public.taskbuddy_feature_controls
        WHERE feature_key='partner_availability' AND enabled
      ) THEN
        RAISE EXCEPTION 'PARTNER_AVAILABILITY_DISABLED';
      END IF;
      IF NEW.availability_status NOT IN ('available','offline') THEN
        RAISE EXCEPTION 'Invalid Partner availability status';
      END IF;
    END IF;

  ELSIF v_role = 'admin'
    AND NEW.onboarding_status = 'verified'
    AND OLD.onboarding_status IS DISTINCT FROM NEW.onboarding_status THEN

    IF NOT EXISTS (
      SELECT 1 FROM public.taskbuddy_feature_controls
      WHERE feature_key='partner_app' AND enabled
    ) THEN
      RAISE EXCEPTION 'PARTNER_APP_DISABLED';
    END IF;

    IF length(btrim(coalesce(NEW.display_name,''))) = 0
       OR length(btrim(coalesce(NEW.city,''))) = 0
       OR length(btrim(coalesce(NEW.state,''))) = 0 THEN
      RAISE EXCEPTION 'PARTNER_PROFILE_INCOMPLETE';
    END IF;

    IF (
      SELECT count(DISTINCT d.skill_key)
      FROM public.partner_basic_skill_declarations d
      WHERE d.partner_user_id=NEW.user_id AND d.can_perform=true
    ) <> 5 THEN
      RAISE EXCEPTION 'PARTNER_BASIC_SKILLS_INCOMPLETE';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.partner_live_photos p
      WHERE p.partner_user_id=NEW.user_id AND p.status='reviewed'
    ) THEN
      RAISE EXCEPTION 'PARTNER_LIVE_PHOTO_NOT_REVIEWED';
    END IF;

    SELECT EXISTS (
      SELECT 1 FROM public.taskbuddy_feature_controls
      WHERE feature_key='partner_kyc_provider' AND enabled
    ) INTO v_provider_enabled;

    IF v_provider_enabled THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.partner_identity_verifications v
        WHERE v.partner_user_id=NEW.user_id
          AND v.identity_type='aadhaar'
          AND v.status='verified'
          AND length(btrim(coalesce(v.verified_name,''))) > 0
          AND v.verified_date_of_birth IS NOT NULL
          AND v.verified_address IS NOT NULL
          AND v.verified_address <> '{}'::jsonb
      ) THEN
        RAISE EXCEPTION 'PARTNER_ADDRESS_VERIFICATION_INCOMPLETE';
      END IF;
    ELSE
      IF NOT EXISTS (
        SELECT 1 FROM public.partner_kyc_submissions k
        WHERE k.partner_user_id=NEW.user_id
          AND k.status='approved'
          AND length(btrim(k.legal_name)) > 0
          AND k.date_of_birth IS NOT NULL
          AND k.residential_address <> '{}'::jsonb
      ) THEN
        RAISE EXCEPTION 'PARTNER_MANUAL_KYC_APPROVAL_REQUIRED';
      END IF;
    END IF;

    IF NEW.availability_status <> 'offline' THEN
      RAISE EXCEPTION 'Newly activated Partner must start offline';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;
