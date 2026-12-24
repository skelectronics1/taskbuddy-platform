-- This migration is retained for version-history continuity only.
-- Password-based Customer/Partner login is the approved flow; OTP challenges are signup-only.
alter table public.taskbuddy_phone_otp_challenges
  drop constraint if exists taskbuddy_phone_otp_challenges_purpose_check,
  add constraint taskbuddy_phone_otp_challenges_purpose_check
    check (purpose = any (array[
      'customer_signup'::text,
      'partner_signup'::text
    ]));