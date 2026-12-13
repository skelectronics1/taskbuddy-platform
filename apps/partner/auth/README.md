# Partner Authentication

This folder is the ownership boundary for Partner identity and access code.

## Existing runtime (preserved)
The current Partner auth flow is still implemented in `../index.html`:
- Indian mobile OTP during Partner registration using `taskbuddy-phone-otp` with `app: "partner"`.
- Partner profile creation and role provisioning through the existing Supabase flow.
- Google identity linking after OTP-verified registration; returning Partners use the linked Google identity.
- Existing Supabase PKCE session persistence and Partner home/dashboard checks.

## Folder map
- `signup/`: Partner registration and profile onboarding.
- `login/`: returning Partner Google sign-in.
- `otp/`: Partner-scoped phone OTP request/verify/resend.
- `google/`: Google identity linking and native callback handling.
- `session/`: Supabase session, role and sign-out lifecycle.
- `recovery/`: recovery flows if/when supported by the approved Partner auth policy.

## Safety rule
Keep Partner auth separate from Customer and Admin. Do not change onboarding requirements, OTP policy, role provisioning, profile writes, OAuth redirects, or session semantics during file organization. Extract runtime modules only with parity tests and a separate reviewed change.