# Production vs candidate migration parity audit — 2026-12-23

**Scope:** Read-only comparison of Production `supabase_migrations.schema_migrations` inventory against candidate `supabase/migrations` filenames. No Production writes or migration replay performed.

## Result

- Production ledger: **98** migration versions.
- Candidate source tree: **72** migration files.
- Production migration names with no same-name candidate file: **34**.
- Candidate migration names not present in Production ledger: **8**.
- Same-name migrations whose version/timestamp differs: **20**.

This supersedes the earlier incomplete statement that only four migration versions were missing. The initial comparison focused on the latest four ledger entries and did not establish full history parity.

## Production migrations with no same-name candidate source

```text
20261212082406 taskbuddy_phone_otp_phone_constraint_fix
20261212094646 enable_taskbuddy_realtime_sync
20261212110113 harden_taskbuddy_otp_request_binding
20261212110128 serialize_otp_challenge_reissues
20261212110218 fix_otp_phone_pattern_validation
20261212110327 taskbuddy_phone_otp_foundation_repo_sync
20261212110907 taskbuddy_otp_session_bridge_and_role_guard
20261212112833 normalize_phone_lookup_for_otp_signup
20261212161701 taskbuddy_feature_control_center
20261212161726 taskbuddy_partner_booking_offers
20261212161751 taskbuddy_partner_offer_read_and_feature_audit
20261212161800 taskbuddy_admin_booking_management_policy
20261212161837 taskbuddy_feature_switch_enforcement
20261212161940 taskbuddy_partner_availability_admin_controls
20261212162008 taskbuddy_booking_lifecycle_participant_controls
20261212162243 taskbuddy_support_feedback_feature_gates
20261212162416 taskbuddy_partner_availability_status_values
20261212162458 taskbuddy_customer_assigned_partner_visibility
20261212162756 taskbuddy_admin_booking_event_audit
20261212162912 taskbuddy_booking_completion_otp
20261212163017 taskbuddy_app_switch_enforcement
20261212163025 taskbuddy_fix_app_switch_trigger
20261212163040 taskbuddy_enforce_app_switches_on_workflows
20261212163058 taskbuddy_service_role_booking_completion
20261212163540 taskbuddy_ai_and_dispatch_controls
20261212163937 taskbuddy_atomic_feature_control_rpc
20261212164126 taskbuddy_partner_offer_and_earnings_switches
20261212164659 taskbuddy_quote_approval_prework_only
20261214121924 service_workflow_configuration_foundation
20261214122057 partner_offer_acceptance_service_eligibility
20261214122238 phone_otp_login_purposes
20261214123358 service_workflow_version_integrity
20261214124619 allow_app_bound_login_otp_challenges
20261215040334 revoke_unneeded_client_privileges_on_financial_tables
```

## Candidate-only migration names

```text
20261212163000 taskbuddy_admin_controlled_operations
20261212172000 taskbuddy_partner_acceptance_guard
20261212190000 taskbuddy_otp_request_binding
20261213043000 taskbuddy_website_availability_controls
20261214103000 enforce_booking_start_otp_for_partner
20261218120000 revoke_client_truncate_trigger_privileges
20261218130000 taskbuddy_notification_schema_foundation
20261223110000 partner_kyc_decision_audit_and_mandatory_manual_review
```

## Same-name timestamp/version differences

```text
taskbuddy_admin_bootstrap_allowlist: Production 20261212025358; candidate 20261212100000
saarthi_foundation: Production 20261212025616; candidate 20261211120000
saarthi_permissions_hardening: Production 20261212025621; candidate 20261211160000
saarthi_private_attachments_storage: Production 20261212032407; candidate 20261212090000
taskbuddy_core_marketplace: Production 20261212070016; candidate 20261212120000
taskbuddy_rls_policy_consolidation: Production 20261212070041; candidate 20261212130000
admin_customer_profile_read: Production 20261212070054; candidate 20261212140000
seed_confirmed_launch_categories: Production 20261212070453; candidate 20261212150000
taskbuddy_edge_rate_limits: Production 20261212074344; candidate 20261212180000
taskbuddy_phone_otp_foundation: Production 20261212082301; candidate 20261212185000
partner_compliance_document_audit: Production 20261212144329; candidate 20261212144402
require_verified_rc_for_two_wheeler_pickup_drop: Production 20261212144534; candidate 20261212144510
disable_manual_personal_and_compliance_kyc_uploads: Production 20261212150044; candidate 20261212172500
grant_super_admin_audit_insert: Production 20261213065718; candidate 20261213070000
support_ticket_secure_message_threads: Production 20261213065929; candidate 20261213071000
partner_live_photo_and_face_auth_control: Production 20261213113122; candidate 20261213120000
require_reviewed_partner_live_photo_for_activation: Production 20261213113320; candidate 20261213120100
taskbuddy_shared_user_preferences: Production 20261213114040; candidate 20261213130000
taskbuddy_role_specific_welcome_timestamps: Production 20261213120851; candidate 20261213140000
service_specific_non_expiring_booking_otp: Production 20261214063556; candidate 20261214150000
```

## Statement-level comparison of the 20 timestamp mismatches

All 20 same-name/different-version pairs were compared against the Production ledger's recorded SQL statements and the candidate file contents:
- **10 pairs are byte-for-byte identical after trimming outer whitespace**; they are timestamp/version-only differences.
- **10 pairs have different SQL content/length** and require semantic review; do not assume equivalence.

Pairs with identical SQL: `taskbuddy_core_marketplace`, `taskbuddy_rls_policy_consolidation`, `admin_customer_profile_read`, `disable_manual_personal_and_compliance_kyc_uploads`, `taskbuddy_edge_rate_limits`, `grant_super_admin_audit_insert`, `support_ticket_secure_message_threads`, `taskbuddy_shared_user_preferences`, `taskbuddy_role_specific_welcome_timestamps`, `service_specific_non_expiring_booking_otp`.

Pairs with different SQL: `taskbuddy_admin_bootstrap_allowlist`, `saarthi_foundation`, `saarthi_permissions_hardening`, `saarthi_private_attachments_storage`, `seed_confirmed_launch_categories`, `taskbuddy_phone_otp_foundation`, `partner_compliance_document_audit`, `require_verified_rc_for_two_wheeler_pickup_drop`, `partner_live_photo_and_face_auth_control`, `require_reviewed_partner_live_photo_for_activation`.

## Recovery and remediation completed so far

- Four later Production migration SQL statements were recovered from the Production migration ledger and restored to the candidate under their original versions.
- Clean-reset CI then exposed that the notification subsystem tables existed in Production but had no creation migration in the candidate source. A schema foundation migration was reconstructed from read-only Production catalog metadata (columns, defaults, constraints, indexes, RLS, policies and grants). No notification data or device tokens were copied.
- Regression SQL now checks the notification schema and private outbox/delivery-log RLS state.

## Reconciliation progress — source mapping and restoration

The 34 Production-only names are now accounted for at different evidence levels. This is not yet release parity; see each status below.

### Verified exact/consolidated mappings

- **Exact SQL mapping:** Production `20261212110327_taskbuddy_phone_otp_foundation_repo_sync` -> candidate `20261212185000_taskbuddy_phone_otp_foundation.sql` (identical after outer-whitespace normalization; candidate blob SHA `c7c1dc97e34d384afe8fa941b7cad82f5e04cfbb`).
- **Eight OTP final-state mappings:** Production `20261212082406`, `20261212110113`, `20261212110128`, `20261212110218`, `20261212110907`, `20261212112833`, `20261214122238`, and `20261214124619` are represented by the consolidated candidate OTP migrations `20261212185000` and `20261212190000`. The latter was updated to include final login/signup purpose constraints, app-bound validation, advisory-lock serialization, normalized phone lookup and service-role-only RPC access. Customer/Partner UI login remains password-based; this is database final-state alignment only.
- **Twenty feature/booking entries — preliminary object-level mapping:** Production versions `20261212161701` through `20261212164659` (the 20 names listed above) have candidate object/function/policy signatures in `20261212163000_taskbuddy_admin_controlled_operations.sql`, `20261212164206_taskbuddy_partner_granular_feature_gates.sql`, `20261212164338_taskbuddy_partner_offer_privacy.sql`, `20261212172000_taskbuddy_partner_acceptance_guard.sql`, and `20261212173225_partner_offer_acceptance_skill_verification.sql`. All 20 SQL statements show object-name overlap with candidate source; this is **not** proof of equivalent function bodies, RLS predicates, grants, trigger ordering or seed values. The Production acceptance migration `20261214122057` was separately restored exactly (see below) because it adds service eligibility checks beyond the older candidate skill-verification migration.
- **Production realtime publication:** Production `20261212094646_enable_taskbuddy_realtime_sync` is reconciled by the late idempotent candidate migration `20261223130000_taskbuddy_realtime_publication_parity.sql`. This runs after schema creation, checks all 16 Production-listed tables exist, and adds only missing publication members. It is intentionally not restored at its original timestamp because the candidate uses later consolidated core-table creation timestamps.
- **Four exact Production SQL restorations in this pass:**
  - `20261214121924_service_workflow_configuration_foundation.sql`
  - `20261214122057_partner_offer_acceptance_service_eligibility.sql`
  - `20261214123358_service_workflow_version_integrity.sql`
  - `20261215040334_revoke_unneeded_client_privileges_on_financial_tables.sql`

### Regression coverage added

- `supabase/tests/phone_otp_production_parity.test.sql`: final OTP purpose constraint, app-bound serialized challenge function, normalized lookup and service-role-only RPC grants.
- `supabase/tests/taskbuddy_realtime_publication_parity.test.sql`: all 16 Production realtime publication tables.
- Both tests are wired into `.github/workflows/booking-otp-validation.yml` and must pass after clean local Supabase reset.

### Remaining parity gates

1. Semantically compare all 20 feature/booking Production statements against their candidate consolidated source(s), including exact function definitions, RLS predicates, grants, triggers, realtime membership and seeded feature-control values. Object-name overlap alone is insufficient.
2. Verify the four restored migrations and the late realtime reconciliation apply in a clean reset; review dependencies and final catalog state against Production.
3. Review all 10 same-name/different-version SQL pairs that differ in content.
4. Classify the eight candidate-only migrations and determine which are intended new approved changes versus candidate-only drift.
5. Produce a machine-readable mapping manifest with source SHA, equivalence class, dependency/order and CI evidence for each Production version.
6. No `db push`, `migration repair`, replay, merge or Production deploy until the mapping and catalog parity proof are reviewed and approved.

**Current status:** All 34 Production-only entries now have either a candidate source candidate/mapping or an exact/late reconciliation source, but the 20 feature entries are only object-level mapped pending semantic review. Migration parity remains **BLOCKED**. Production remains unchanged; PR #53 remains Draft/unmerged.

## Required next steps — release blocked

Follow the parity gates above; no Production migration, repair, replay, merge or deployment is authorized while the audit remains blocked.

**Current decision:** Production remains unchanged. PR #53 remains Draft/unmerged. Migration parity is **BLOCKED**.
