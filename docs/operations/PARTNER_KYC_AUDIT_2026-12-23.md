# Partner KYC security and activation audit — 2026-12-23

**Scope:** Production read-only inspection; candidate-only source and migration changes.
**Status:** Candidate KYC fixes committed; current isolated clean-reset SQL regression, Security workflow and all three Android debug APK builds PASS. Native emulator install/launch was skipped; physical-device KYC/RC acceptance remains pending. Full Production migration/catalog parity remains blocked. Not production-ready.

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
- Latest verified source-head CI (`b697aba173a699d2924c31d74893d4aa7b749d07`): isolated Supabase migration reset, booking OTP, Customer Gender, read-only security catalog, Partner KYC, Partner offer eligibility, phone OTP final-state parity and realtime publication regressions all PASS; Edge Function type-check PASS.
- Security workflow PASS: Gitleaks, npm audit and CodeQL.
- Android workflow PASS: Customer `v0.1.26`, Partner `v0.1.29`, Founder/Admin `v0.2.27` debug APKs built and uploaded; TaskBuddy Doctor and mobile-browser smoke PASS for all three.
- Emulator install/launch and UI snapshots were skipped. Debug APK compilation does not prove native startup stability or physical-device acceptance.

## Remaining blockers

1. Full migration/catalog parity remains blocked. Current inventory is 98 Production ledger entries vs 77 candidate files: 30 Production-only filenames, 9 candidate-only filenames and 20 same-name timestamp mismatches. Four exact Production migrations were restored in the latest reconciliation pass (`20261214121924`, `20261214122057`, `20261214123358`, `20261215040334`); OTP and feature/booking histories are mapped to consolidated sources; realtime publication is reconciled by a late idempotent migration. See `docs/operations/PRODUCTION_MIGRATION_PARITY_AUDIT_2026-12-23.md` for the exact mapping and remaining catalog/function differences.
2. Confirm the exact maintained-client invocation and real-device RC/KYC journey. The deployed RC function itself has JWT and Partner-role checks; app invocation, provider acceptance and device evidence are still required.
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
| Migration-source parity | BLOCKED: 98 Production ledger vs 77 candidate files; 30 Production-only names, 9 candidate-only names, 20 timestamp mismatches; source mapping and selected function comparisons recorded, final catalog proof pending |
| Production deployment | Not approved / not performed |
