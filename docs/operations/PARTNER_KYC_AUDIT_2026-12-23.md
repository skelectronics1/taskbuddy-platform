# Partner KYC security and activation audit — 2026-12-23

**Scope:** Production read-only inspection; candidate-only source and migration changes.
**Status:** Candidate fixes committed; automated CI pending. Not production-ready.

## Confirmed product rule

Partner KYC is mandatory. Provider OFF/unavailable is not an activation bypass. KYC-verified legal name, date of birth and address remain the identity source of truth. Do not infer additional identity document types beyond separately approved/service-specific requirements. Customer/Partner password-based authentication remains unchanged.

## Production read-only evidence

- Private storage buckets are configured for personal KYC, live photos and skill documents. Partner object paths are scoped to the authenticated Partner's UID; Admin review access is separately authorized.
- Live-photo submission is constrained to an in-app camera capture, pending state, one current record per Partner, and a Partner-owned object path. Partner may replace a rejected photo only.
- Activation guard requires complete Partner profile, exactly five distinct basic-skill declarations, a reviewed live photo, and initial offline availability.
- Existing personal-KYC and skill-document decision triggers write audit rows. Compliance-document trigger exists but its resource type did not match the audit table CHECK allowlist.
- Production provider-OFF activation guard did not require a manual KYC approval. This contradicted the mandatory-KYC Blueprint rule.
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

## Remaining blockers

1. Candidate and Production migration histories differ. Four migrations applied in Production are absent from the candidate source tree:
   - `20261214122923_partner_kyc_activation_rule_alignment`
   - `20261222051116_revoke_client_ddl_privileges_taskbuddy_public_tables`
   - `20261222051222_enable_rls_private_notification_internal_tables`
   - `20261222063532_enforce_unique_cashfree_provider_references`
   Reconcile exact migration source/history before any deployment or Production migration.
2. Latest CI results are pending. Do not mark this fix validated until local Supabase reset, SQL regression, security checks and relevant app builds pass.
3. The `partner-kyc-review` Edge Function still needs caller-flow review: `verify_jwt=false`, shared ingestion secret, and request-supplied partner/issuer fields. Do not rely on client-supplied issuer verification as proof.
4. Physical-device KYC workflow acceptance remains pending.
5. No Production migration, merge, deployment, provider activation or live KYC testing is authorized by this candidate work.

## Audit correction

The legacy `partner_kyc_submissions` personal-KYC decision audit trigger was present in Production. An earlier investigation note incorrectly stated that it was absent; that statement is superseded by the verified trigger inventory.

## Status register

| Item | Status |
|---|---|
| Private storage / partner object-path scoping | Confirmed |
| Live-photo camera and ownership controls | Confirmed at source/policy level |
| Personal KYC and skill decision audit | Existing trigger confirmed |
| Identity/live-photo/review-case audit | Candidate fix added; CI pending |
| Compliance audit resource allowlist | Candidate fix added; CI pending |
| Provider-OFF manual KYC activation gate | Candidate fix added; CI pending |
| Admin KYC case decision UI | Candidate fix added; CI pending |
| Migration-source parity | Blocked |
| Production deployment | Not approved / not performed |
