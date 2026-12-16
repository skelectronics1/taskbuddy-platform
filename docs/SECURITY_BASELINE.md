# TaskBuddy security baseline

## Implemented

- Founder/Admin bootstrap requires a valid Supabase JWT and a one-time private allowlist row. The function uses the service role only on the server, verifies the user ID, assigns the trusted `app_metadata.taskbuddy_role=admin` claim, and consumes the allowlist row.
- Both Founder/Admin bootstrap and SAARTHI chat Edge Functions require JWT verification.
- SAARTHI Edge Function CORS is restricted to the production TaskBuddy Pages host, TaskBuddy Pages preview hosts, and the known local/Capacitor origins. It no longer sends wildcard CORS.
- SAARTHI role checks are repeated on the server; Admin requests additionally check the allowlisted Founder Auth UUID.
- Production currently has 49 public tables and staging 70. The latest production catalog scan found no public table with RLS disabled. Eight production tables have RLS enabled but no policies and no direct anon/authenticated/PUBLIC grants in the inspected catalog; treat them as intended service-role-only candidates until every access path is verified. Do not assume a policy-less table is safe solely from that snapshot.
- Owner/role-scoped policies exist for core Customer profile and SAARTHI data, Partner KYC, Admin alerts and audit surfaces; re-verify each table's current policies/grants after migration reconciliation. Customer/Partner conversation and message rows are owner-scoped; Admin alerts are assigned-Admin scoped; Partner KYC reads are own-case scoped; final KYC decisions require an Admin identity.
- The one-time Admin allowlist has RLS enabled, no client policies, and service-role-only table grants.
- SAARTHI attachments use a private Storage bucket with authenticated per-user folder policies, allowed MIME types and a 12 MiB object limit.
- Customer and Partner are Android-only app surfaces. Founder/Admin has an Android app and a private Admin website; no public Customer or Partner websites are in scope.
- Admin Worker responses add CSP, HSTS, clickjacking, MIME-sniffing, referrer, cross-origin and permissions headers. Admin authentication JavaScript is externalized so the CSP does not need inline script execution.
- Pull requests run CodeQL security-extended analysis, Gitleaks secret scanning and npm dependency audit.

## Verified against the connected Supabase project

- All six public tables have RLS enabled.
- Customer profiles have owner-scoped policies and verified-phone checks. Four SAARTHI tables have owner/role policies; the Founder allowlist intentionally has zero client policies and service-role-only access.
- The private SAARTHI Storage bucket has user-folder INSERT, SELECT and DELETE policies.
- Latest production Security Advisor reports Leaked Password Protection disabled (WARN), eight RLS-enabled/no-policy tables requiring service-role-only access verification, 26 unindexed foreign keys, 31 unused indexes and 15 multiple-permissive-policy groups. These require per-table/per-query review; no blanket policy/index change is authorized.

## Required before production release

1. Wait for CodeQL, Gitleaks, dependency audit and all three Android CI builds to pass on the same commit.
2. Enable GitHub branch protection/ruleset for `main`: require pull requests, require the Security checks and build checks, require conversation resolution, block force pushes and deletion. Require at least one independent approval where a second maintainer is available.
3. Enable Supabase Auth leaked-password protection in the Auth password security settings after a controlled regression test.
4. Verify and rate-limit the public custom Founder/Admin login wrapper before privileged user-directory lookup (GAP-063).
5. Run cross-role tests with separate Customer, Partner and Founder accounts, including attempts to read each other's conversations, messages, attachments, KYC records and alerts.
6. Verify that a non-allowlisted Google account is denied Admin bootstrap and cannot access Admin data.
7. Verify that privileged Admin actions are not enabled until their business backend, audit trail and explicit Founder approval boundary are implemented.
8. Complete physical Android testing and signed release builds.

Do not treat a successful static scan as proof of full application security. Provider-backed payment, OTP, maps, live tracking, push, booking/refund and KYC flows remain separately gated.


## Current Admin login hardening finding
The deployed `founder-admin-auth` v14 has `verify_jwt=false` for the unauthenticated login action and performs its own password sign-in, which is expected for this endpoint shape. The handler currently performs a service-role `auth.admin.listUsers` lookup before the password sign-in and has no visible function-level limiter. Verify upstream Auth limits and add a server-side abuse-control gate before privileged lookup; see GAP-063. No live function change has been made.
