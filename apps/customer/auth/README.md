# Customer Authentication

This folder is the ownership boundary for Customer identity and access code.

## Existing runtime (preserved)
The current Customer auth flow is still implemented in `../index.html`:
- Indian mobile OTP during signup only, using the `taskbuddy-phone-otp` Supabase Edge Function with `app: "customer"`.
- Customer profile capture and role provisioning through `taskbuddy-provision-app-role`.
- Google authorization/linking after verified signup; returning customers use the linked Google identity without repeating mobile OTP.
- Supabase PKCE session persistence and the existing dashboard/session checks.

## Folder map
- `signup/`: signup orchestration and profile completion.
- `login/`: returning-customer Google sign-in.
- `otp/`: customer-scoped phone OTP request/verify/resend.
- `google/`: OAuth and native callback handling.
- `session/`: Supabase session, role and sign-out lifecycle.
- `recovery/`: recovery flows if/when supported by the approved Customer auth policy.

## Safety rule
Do not change OTP policy, OAuth redirect URIs, role provisioning, profile writes, storage keys, or session semantics as part of file organization. Extract runtime modules only with parity tests and a separate reviewed change.