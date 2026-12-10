# Phase A — SQL and Security Review Pack

**Status: Draft only. Not applied to Supabase. Not merged to main.**

## Scope
- Private server-managed role assignments and Admin permission grants.
- Partner profile foundation with self-only editable fields.
- Service category and service-area catalogues defaulting to inactive.
- Partner-to-area mapping with self-only reads.
- Private Admin audit log.
- RLS and least-privilege grants.

## Explicitly excluded
- Customer profile changes (existing table is preserved).
- OTP/provider changes.
- Partner verification decisions, document storage, payments, bookings, location tracking, staff departments and SAARTHI runtime.
- Seed data and launch activation.
- Any production data modification.

## Files
- phase_a_identity_foundation.sql.draft — proposed DDL/policies.
- phase_a_identity_security.test.sql — pgTAP structural/security assertions.

## Implementation notes and blockers
1. This is not yet a CLI-generated migration. Generate a timestamped migration using the installed Supabase CLI migration-new command, then copy the reviewed SQL into it.
2. Run first against a disposable/local Supabase database, never production.
3. Role assignment writes must be implemented only in a trusted server-side provisioning process.
4. Keep private schema absent from exposed Data API schemas.
5. Confirm Postgres version, pgTAP availability and default grants before execution.
6. Add authenticated-session integration tests with disposable auth users: cross-user profile denial; partner cannot update verification/activation; app users cannot assign roles or Admin permissions; inactive catalogue items cannot be used for booking; Admin actions require exact permission; audit records cannot be edited/deleted by app clients.
7. Confirm Founder bypass and whether Super Admin is a separate role. Draft currently treats Founder as privileged owner.
8. Confirm Partner editable fields and staff permission taxonomy.
9. Add tested updated_at trigger if clients will not reliably set updated_at.
10. Define audit retention/export/deletion policy and run security/performance advisors after local validation.

## Safety
Applying this draft creates schema objects and policies. This work has not applied it to any Supabase project.
