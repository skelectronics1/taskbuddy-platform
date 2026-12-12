# TaskBuddy Production Security Review — 2026-12-12

## Executive status

**Not production-security-approved.** This review records concrete findings from the current repository and Supabase project. It is not a penetration-test certificate and does not claim that attacks are impossible.

## Confirmed observations

1. The GitHub repository is public. Treat all committed source as publicly readable; never commit secrets, personal data, service-role keys, signing keys, Firebase service-account JSON or webhook secrets.
2. The repository README states that Customer, Partner and private Admin app shells are placeholders, native Android projects have not been generated, dependencies have not been installed/built, and no APK/AAB release is claimed.
3. The notification foundation exists only in an open Draft PR. Its migration is not applied; FCM project/credentials, native push registration, dispatch/retry worker, app inbox integrations and physical-device tests are not complete.
4. Supabase security advisor previously reported leaked-password protection disabled and the Admin bootstrap allowlist table having RLS enabled without a policy. These must be rechecked and resolved with a deliberate least-privilege design.
5. Current Supabase migration history contains ten versions, while repository migration filenames have not been reconciled. Do not run a blind `db push` or mark migrations applied without verifying the actual schema and migration history.
6. The `partner-kyc-review` and `saarthi-alert-ingest` Edge Functions have JWT verification disabled in config and instead rely on server-side shared-secret headers. The current handlers reject requests unless a configured secret is at least 32 characters and matches. This is an intentional webhook/internal-ingest pattern, but it needs rotation, rate limiting, source authentication, abuse monitoring and replay protection. The KYC ingest handler accepts a partner UUID supplied in the request; a compromised ingest secret could therefore create misleading review records for another account.
7. `bootstrap-founder-admin` performs an authenticated-user lookup and checks the server-side allowlist before assigning the Admin app-metadata role. Keep the allowlist inaccessible to clients and verify the one-time bootstrap/audit behavior before release.
8. The SAARTHI Edge Function checks the authenticated user's server-issued `app_metadata.taskbuddy_role`, and the Admin path additionally checks a configured Admin user ID. Preserve these server-side checks; never authorize using user-editable metadata or client-supplied role fields.

## Required attack-resistance controls

### Identity and access
- Enforce MFA for Founder/Admin accounts where supported; strong password policy and leaked-password protection must be enabled.
- Restrict Auth redirect URLs to exact production/native callback URLs.
- Keep Admin role assignment server-only, allowlisted, audited and revocable.
- Apply deny-by-default RLS to every exposed table and Storage bucket.
- Add automated negative tests proving Customer A cannot read Customer B, Partner A cannot read Partner B, and non-Admins cannot read Admin records.
- Verify column-level grants for every client update path; clients must not update price, payout, role, KYC decision, payment state or audit fields.

### API and abuse protection
- Add per-user and per-IP rate limits to login-sensitive, OTP, upload, AI, booking, KYC and internal-ingest endpoints. Use an atomic server-side limiter, not client-side timers.
- Add request size limits, strict JSON schemas, allowlisted enum values, bounded arrays/strings and safe error responses.
- Use idempotency keys and server-side state-transition checks for booking/payment/refund/partner assignment operations.
- Authenticate internal webhook producers with high-entropy secrets or signed short-lived requests; support rotation, timestamp/replay windows and audit trails.
- Never trust client-supplied partner IDs, user IDs, roles, amounts, verification flags or payment success.
- Add abuse alerts for repeated auth failures, invalid tokens, unusual KYC ingest volume, notification floods and permission denials.

### Data, files and notifications
- Keep private documents in private buckets; authorize every upload/download against the authenticated owner and purpose.
- Enforce MIME sniffing, file-size limits, safe filenames and malware scanning/quarantine before sensitive documents are processed.
- Never place Aadhaar, PAN, bank details, private addresses, OTPs, tokens or document URLs in push payloads or logs.
- Notifications must be server-created, deduplicated, user-scoped and re-authorized when deep links open.
- FCM service-account credentials belong only in Supabase Edge Function secrets; never in GitHub, browser bundles or APK assets.
- Keep delivery attempts and privileged notification actions server-only.

### Platform and operations
- Require CI checks: CodeQL, secret scanning, dependency audit, type/build checks, SQL lint/policy tests and Android build checks.
- Protect `main` with required reviews and passing checks before merge.
- Pin dependencies/actions where practical and review high/critical advisories before release.
- Configure Supabase backups and test restoration; document incident response and secret rotation.
- Add security headers/CSP to Admin Pages and test auth/session behavior in production.
- Use separate development/staging/production secrets and environments; never test with production service-role credentials.
- Run independent authorized penetration testing before handling real customer/partner payments or identity documents.

## Release gates (must all pass)

- [ ] Supabase migration history reconciled with repository migrations; schema diff reviewed.
- [ ] All security advisor ERROR/WARN findings resolved or documented with an approved exception.
- [ ] Leaked-password protection enabled; Admin MFA/strong authentication verified.
- [ ] RLS and Storage policies tested with Customer, Partner, Admin and anonymous identities.
- [ ] Internal endpoints have rate limiting, replay protection, secret rotation and abuse alerts.
- [ ] All Edge Functions have explicit auth contracts and negative authorization tests.
- [ ] Firebase project created; three final Android package IDs registered; FCM credentials stored only as Supabase secrets.
- [ ] Native Android projects generated and push permission/token lifecycle tested on physical devices.
- [ ] Notification schema, event producers, dispatcher, retry scheduler and delivery ledger deployed and tested.
- [ ] Customer/Partner/Admin inboxes and private Admin website notification center are connected to the same Supabase source.
- [ ] Android APK/AAB builds pass; Admin Pages build and production route verified.
- [ ] Backup restore, monitoring, incident response and secret rotation rehearsed.
- [ ] Founder approves production release after evidence review.

## Important boundary

A green CI run, a successful SQL migration, or a provider accepting an FCM request does not prove that a user received a notification or that the platform is secure. Production readiness requires end-to-end tests, including negative access tests and physical-device delivery tests.
