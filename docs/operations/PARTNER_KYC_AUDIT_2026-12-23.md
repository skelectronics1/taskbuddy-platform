# Partner KYC security and activation audit — 2026-12-23

**Scope:** Production read-only inspection; candidate-only source and migration changes.
**Status:** Candidate fixes committed; SQL/security CI passed on the earlier candidate head. Four missing Production ledger migrations were restored, and a further missing notification-schema foundation was reconstructed from read-only Production catalog metadata after clean-reset CI exposed the dependency. Latest clean-reset CI is pending. Not production-ready.

## Confirmed product rule

Partner KYC is mandatory. Provider OFF/unavailable is not an activation bypass. KYC-verified legal name, date of birth and address remain the identity source of truth. Do not infer additional identity document types beyond separately approved/service-specific requirements. Customer/Partner password-based authentication remains unchanged.

## Production read-only evidence

- Private storage buckets are configured for personal KYC, live photos and skill documents. Partner object paths are scoped to the authenticated Partner's UID; Admin review access is separately authorized.
- Live-photo submission is constrained to an in-app camera capture, pending state, one current record per Partner, and a Partner-owned object path. Partner may replace a rejected photo only.
- Activation guard requires complete Partner profile, exactly five distinct basic-skill declarations, a reviewed live photo, and initial offline availability.
- Existing personal-KYC and skill-document decision triggers write audit rows. Compliance-document trigger exists but its resource type did not match the audit table CHECK allowlist.
- Production provider-OFF activation guard did not require a manual KYC approval. This contradicted the mandatory-KYC Blueprint rule.
- The current Production Edge Function inventory contains `taskbuddy-kyc-rc-verify` (ACTIVE, version 12, `verify_jwt=true`), not a deployed `partner-kyc-review` function. The live RC function validates the Bearer token with Supabase Auth, requires the Partner role from `app_metadata`, restricts checks to two-wheelers, calls APITxT, and records results as `needs_admin_review` pending final Admin activation. Its exact app invocation path still needs to be confirmed from the maintained client source; no client-supplied issuer-verification assertion is accepted by this endpoint.
- No Production data/schema/RLS/Storage/function/secret/feature-flag changes were made.

## Candidate fixes

### Migration

`supabase/migrations/20261223110000_partner_kyc_decision_audit_and_mandatory_manual_review.sql`

- Expands the KYC audit resource-type allowlist for identity verification, compliance documents and KYC review cases.
- Adds transactional audit triggers for identity-verification, live-photo and KYC review-case final decisions. An audit insert failure rolls back the status update.
- Keeps existing personal-KYC, skill-document and compliance-document audit triggers.
- Requires an Admin-approved manual personal-KYC submission with non-empty legal name, DOB and address when provider mode is OFF. Provider-OFF no longer bypasses mandatory KYC.
- Provider mode ON requires verified Aadhaar plus non-empty verified legal name, DOB and address; PAN and Driving Licence remain service-specific checks. The Admin activation checklist checks the same verified identity fields.

### Admin UI

`apps/founder/admin.js`

- Removes duplicate post-update identity/live-photo audit inserts; database triggers own transactional decision audit.
- Adds Founder/Admin actions for KYC review cases: verified, rejected, manual review.
- Uses the existing approved manual personal-KYC record for activation eligibility when provider mode is OFF.
- Provider-OFF status text now explains that manual KYC approval is required.

### Regression test and CI

- `supabase/tests/partner_kyc_decision_audit.test.sql` checks audit resource allowlist, presence of all three new triggers, and mandatory manual-KYC activation guard.
- `.github/workflows/booking-otp-validation.yml` explicitly runs the new SQL regression on an isolated local Supabase database after migration reset.
- Latest candidate-head CI (`365bd61fc4bc94ad71b9cef0711c00ed3b15baa6`): isolated Supabase migration reset, booking OTP, Customer Gender, read-only security catalog and Partner KYC regression assertions all PASS; Booking OTP Edge Function type-check PASS.
- Latest Security workflow: Gitleaks, CodeQL, TaskBuddy Doctor, all static web bundle builds and high/critical npm audit all PASS.

## Remaining blockers

1. Four migration sources were missing from the candidate. Their exact recorded SQL statements have now been recovered read-only from `supabase_migrations.schema_migrations` in Production and restored as candidate files:
   - `20261214122923_partner_kyc_activation_rule_alignment`
   - `20261222051116_revoke_client_ddl_privileges_taskbuddy_public_tables`
   - `20261222051222_enable_rls_private_notification_internal_tables`
   - `20261222063532_enforce_unique_cashfree_provider_references`
   Full read-only inventory comparison now shows 98 Production ledger entries vs 72 candidate files: 34 Production-only names, 8 candidate-only names and 20 same-name timestamp mismatches. The four later SQL statements were restored verbatim and notification schema was reconstructed from catalog metadata, but this does not resolve full parity. Complete statement/dependency mapping before any deployment. See `docs/operations/PRODUCTION_MIGRATION_PARITY_AUDIT_2026-12-23.md`. No migration was replayed in Production.
2. Confirm the exact client invocation and real-device RC/KYC journey. The deployed RC function itself has JWT and Partner-role checks; the app path and live provider acceptance still need end-to-end evidence.
3. Physical-device KYC workflow acceptance remains pending. CI emulator install/launch was skipped.
4. No Production migration, merge, deployment, provider activation or live KYC testing is authorized by this candidate work.

## Audit correction

The legacy `partner_kyc_submissions` personal-KYC decision audit trigger was present in Production. An earlier investigation note incorrectly stated that it was absent; that statement is superseded by the verified trigger inventory. A previous note about a `partner-kyc-review` Edge Function with `verify_jwt=false` is also superseded by the current deployed-function inventory: the active RC verification function is `taskbuddy-kyc-rc-verify` with `verify_jwt=true`.

## Status register

| Item | Status |
|---|---|
| Private storage / partner object-path scoping | Confirmed |
| Live-photo camera and ownership controls | Confirmed at source/policy level |
| Personal KYC and skill decision audit | Existing trigger confirmed |
| Identity/live-photo/review-case audit | Candidate fix added; SQL regression PASS |
| Compliance audit resource allowlist | Candidate fix added; SQL regression PASS |
| Provider-OFF manual KYC activation gate | Candidate fix added; SQL regression PASS |
| Admin KYC case decision UI | Candidate fix added; Doctor/build PASS |
| Production RC verification Edge Function JWT/Partner-role guard | Confirmed read-only; app invocation/device acceptance pending |
| Migration-source parity | BLOCKED: 98 Production ledger vs 72 candidate files; 34 Production-only names, 8 candidate-only names, 20 timestamp mismatches; statement mapping pending |
| Production deployment | Not approved / not performed |
