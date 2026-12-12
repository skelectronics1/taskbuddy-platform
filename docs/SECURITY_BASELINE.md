# TaskBuddy security baseline

## Implemented

- Founder/Admin bootstrap requires a valid Supabase JWT and a one-time private allowlist row. The function uses the service role only on the server, verifies the user ID, assigns the trusted `app_metadata.taskbuddy_role=admin` claim, and consumes the allowlist row.
- Both Founder/Admin bootstrap and SAARTHI chat Edge Functions require JWT verification.
- SAARTHI Edge Function CORS is restricted to the production TaskBuddy Pages host, TaskBuddy Pages preview hosts, and the known local/Capacitor origins. It no longer sends wildcard CORS.
- SAARTHI role checks are repeated on the server; Admin requests additionally check the allowlisted Founder Auth UUID.
- RLS is enabled on all six current public tables, including `customer_profiles`. Customer profile read/create/update policies are owner-scoped; verified-phone checks use a private-schema function that checks only the caller's own Auth record. Customer/Partner conversation and message rows are owner-scoped; Admin alerts are assigned-Admin scoped; Partner KYC reads are own-case scoped; final KYC decisions require an Admin identity.
- The one-time Admin allowlist has RLS enabled, no client policies, and service-role-only table grants.
- SAARTHI attachments use a private Storage bucket with authenticated per-user folder policies, allowed MIME types and a 12 MiB object limit.
- The Admin website is the only web output. Customer and Partner are Android-only app surfaces.
- Admin Worker responses add CSP, HSTS, clickjacking, MIME-sniffing, referrer, cross-origin and permissions headers. Admin authentication JavaScript is externalized so the CSP does not need inline script execution.
- Pull requests run CodeQL security-extended analysis, Gitleaks secret scanning and npm dependency audit.

## Verified against the connected Supabase project

- All six public tables have RLS enabled.
- Customer profiles have owner-scoped policies and verified-phone checks. Four SAARTHI tables have owner/role policies; the Founder allowlist intentionally has zero client policies and service-role-only access.
- The private SAARTHI Storage bucket has user-folder INSERT, SELECT and DELETE policies.
- Supabase currently reports one INFO finding for the intentionally policy-less private allowlist and one WARN finding because Leaked Password Protection is disabled.

## Required before production release

1. Wait for CodeQL, Gitleaks, dependency audit, Cloudflare Worker/Pages build and all three Android CI builds to pass on the same commit.
2. Enable GitHub branch protection/ruleset for `main`: require pull requests, require the Security checks and build checks, require conversation resolution, block force pushes and deletion. Require at least one independent approval where a second maintainer is available.
3. Enable Supabase Auth leaked-password protection in the Auth password security settings.
4. Run cross-role tests with separate Customer, Partner and Founder accounts, including attempts to read each other's conversations, messages, attachments, KYC records and alerts.
5. Verify that a non-allowlisted Google account is denied Admin bootstrap and cannot access Admin data.
6. Verify that privileged Admin actions are not enabled until their business backend, audit trail and explicit Founder approval boundary are implemented.
7. Complete physical Android testing and signed release builds.

Do not treat a successful static scan as proof of full application security. Provider-backed payment, OTP, maps, live tracking, push, booking/refund and KYC flows remain separately gated.
