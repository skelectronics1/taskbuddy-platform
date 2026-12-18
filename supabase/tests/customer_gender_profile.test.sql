-- Customer Gender schema regression assertions.
-- Run after the repository migrations on an isolated local Supabase database.
-- This test reads schema metadata only and does not create or modify customer data.

DO $$
DECLARE
  v_nullable text;
  v_type text;
  v_constraint text;
BEGIN
  SELECT data_type, is_nullable
    INTO v_type, v_nullable
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'customer_profiles'
    AND column_name = 'gender';

  IF v_type IS DISTINCT FROM 'text' THEN
    RAISE EXCEPTION 'customer_profiles.gender must exist as text';
  END IF;

  IF v_nullable IS DISTINCT FROM 'YES' THEN
    RAISE EXCEPTION 'customer_profiles.gender must remain nullable for legacy profiles';
  END IF;

  SELECT pg_get_constraintdef(c.oid)
    INTO v_constraint
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public'
    AND t.relname = 'customer_profiles'
    AND c.conname = 'customer_profiles_gender_check';

  IF v_constraint IS NULL
     OR position('male' IN v_constraint) = 0
     OR position('female' IN v_constraint) = 0
     OR position('other' IN v_constraint) = 0
     OR position('prefer_not_to_say' IN v_constraint) = 0 THEN
    RAISE EXCEPTION 'Customer Gender CHECK constraint does not match the approved enum';
  END IF;
END;
$$;
