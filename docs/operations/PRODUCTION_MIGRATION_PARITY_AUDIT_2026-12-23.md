# Production vs candidate migration parity audit — 2026-12-23

**Scope:** Read-only comparison of Production `supabase_migrations.schema_migrations` inventory against candidate `supabase/migrations` filenames and selected recorded SQL/function definitions. No Production writes or migration replay performed.

## Current inventory

- Production ledger: **98** migration versions.
- Candidate source tree: **77** migration files.
- Production migration names with no same-name candidate file: **30**.
- Candidate migration names not present in Production ledger: **9**.
- Same-name migrations whose version/timestamp differs: **20**.

This supersedes the earlier incomplete four-migration gap assessment and the earlier partial 34/72 inventory snapshot. Four exact Production migrations have since been restored to the candidate, and one late idempotent realtime reconciliation migration was added.

## Production migrations with no same-name candidate source

These 30 names are not present verbatim in the candidate filename set. Several are covered by consolidated candidate sources or a later idempotent reconciliation; absence of the original filename does not by itself prove missing behavior.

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
20261214122238 phone_otp_login_purposes
20261214124619 allow_app_bound_login_otp_challenges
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
20261223130000 taskbuddy_realtime_publication_parity
```

Classification:
- `20261212163000`, `20261212172000`, and `20261212190000` are consolidated candidate sources for portions of the Production feature/booking and phone-OTP migration chains.
- `20261213043000`, `20261214103000`, `20261218120000`, and `20261223110000` are candidate-side availability, booking-start OTP, privilege-hardening and KYC audit/mandatory-review additions.
- `20261218130000` reconstructs the missing notification schema from read-only Production catalog metadata; no notification payloads or device tokens were copied.
- `20261223130000` reconciles Production realtime publication membership after candidate schema creation. It is intentionally late and idempotent rather than replayed at Production's earlier timestamp.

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

The recorded Production SQL array element was compared with the corresponding candidate file after whitespace normalization:

- **11 pairs are identical after whitespace normalization.**
- **7 pairs differ only by comments and/or SQL formatting.**
- **1 pair (`taskbuddy_phone_otp_foundation`) is represented by a consolidated candidate base schema plus the later candidate OTP-binding migration; final state is checked by a dedicated regression.**
- **1 pair (`taskbuddy_admin_bootstrap_allowlist`) differs by an environment-specific historical seed. Production migration history contains an allowlist insert; the candidate deliberately leaves Founder provisioning out-of-band. A read-only query of the current Production table returned zero rows, so there is no current row-data mismatch.**

Pairs identical after whitespace normalization:
`taskbuddy_core_marketplace`, `taskbuddy_rls_policy_consolidation`, `admin_customer_profile_read`, `taskbuddy_edge_rate_limits`, `require_verified_rc_for_two_wheeler_pickup_drop`, `disable_manual_personal_and_compliance_kyc_uploads`, `grant_super_admin_audit_insert`, `support_ticket_secure_message_threads`, `taskbuddy_shared_user_preferences`, `taskbuddy_role_specific_welcome_timestamps`, `service_specific_non_expiring_booking_otp`.

Formatting/comment-only pairs:
`saarthi_foundation`, `saarthi_permissions_hardening`, `saarthi_private_attachments_storage`, `seed_confirmed_launch_categories`, `partner_compliance_document_audit`, `partner_live_photo_and_face_auth_control`, `require_reviewed_partner_live_photo_for_activation`.

## Reconciliation progress — source mapping and restoration

### Phone OTP final-state mapping

- Exact SQL mapping: Production `20261212110327_taskbuddy_phone_otp_foundation_repo_sync` -> candidate `20261212185000_taskbuddy_phone_otp_foundation.sql` (identical after outer-whitespace normalization; candidate blob SHA `c7c1dc97e34d384afe8fa941b7cad82f5e04cfbb`).
- Eight further Production OTP entries (`20261212082406`, `20261212110113`, `20261212110128`, `20261212110218`, `20261212110907`, `20261212112833`, `20261214122238`, `20261214124619`) are represented by consolidated candidate migrations `20261212185000` and `20261212190000`.
- Candidate now has the final login/signup purpose constraint, app-bound challenge validation, advisory-lock serialization, normalized phone lookup and service-role-only RPC grants. The dedicated SQL test verifies those final catalog definitions.
- **Auth boundary:** Customer/Partner UI login remains password-based. Database final-state alignment does not enable or switch the app login flow to OTP.

### Feature, booking and KYC function comparison

The 20 Production feature/booking entries have object/function/policy source coverage in:
`20261212163000_taskbuddy_admin_controlled_operations.sql`,
`20261212164206_taskbuddy_partner_granular_feature_gates.sql`,
`20261212164338_taskbuddy_partner_offer_privacy.sql`,
`20261212172000_taskbuddy_partner_acceptance_guard.sql`,
and `20261212173225_partner_offer_acceptance_skill_verification.sql`.

Read-only Production `pg_get_functiondef` comparisons found exact candidate body matches for:
- `public.admin_set_taskbuddy_feature_control`
- `private.enforce_taskbuddy_feature_switches`
- `private.enforce_partner_offer_feature_switches`
- `private.enforce_taskbuddy_customer_partner_feature_flags`

The Production `private.apply_partner_offer_response` body now matches the candidate exactly after restoring `20261214122057_partner_offer_acceptance_service_eligibility.sql`.

Two intentional/remaining semantic differences are recorded rather than labelled equivalent:
- Candidate `public.guard_partner_profile_activation_changes` adds mandatory manual personal-KYC review when the KYC provider is OFF and verified identity fields when the provider is ON. This is a deliberate KYC bypass fix.
- Candidate `private.guard_booking_participant_updates` does not permit the legacy direct Partner `bike-ride` completion transition; verified completion is routed through the service-role booking OTP flow. Confirm this behavior against the final service rule before release.

### Exact Production migrations restored

Four Production SQL statements were recovered read-only from the Production migration ledger and restored under their original versions:
- `20261214121924_service_workflow_configuration_foundation.sql`
- `20261214122057_partner_offer_acceptance_service_eligibility.sql`
- `20261214123358_service_workflow_version_integrity.sql`
- `20261215040334_revoke_unneeded_client_privileges_on_financial_tables.sql`

### Realtime publication reconciliation

Production `20261212094646_enable_taskbuddy_realtime_sync` is represented by late idempotent candidate migration `20261223130000_taskbuddy_realtime_publication_parity.sql`. It checks all 16 Production-listed tables exist and adds only missing publication members after candidate schema creation.

## Regression and CI evidence

The isolated local Supabase clean-reset workflow now runs:
- Booking OTP security regression.
- Customer Gender schema regression.
- Read-only security catalog audit.
- Partner KYC mandatory-manual-review and audit-trigger regression.
- Partner offer acceptance eligibility regression.
- Phone OTP Production final-state parity regression.
- Production realtime publication membership regression.

Latest verified candidate head before this audit-document-only update: `b697aba173a699d2924c31d74893d4aa7b749d07`.
- Booking OTP validation run `51279846211`: **PASS** — migrations applied on isolated local Supabase; all seven SQL regressions and Edge Function type-check passed.
- Security run `51279846222`: **PASS** — Gitleaks, npm audit and CodeQL.
- Android run `51279846225`: **PASS** — Customer `v0.1.26`, Partner `v0.1.29`, Founder/Admin `v0.2.27` debug APK builds; TaskBuddy Doctor and mobile-browser smoke passed for all three.
- Android emulator install/launch and UI snapshots were **SKIPPED** by the workflow condition. These debug APK builds do not prove native startup stability or physical-device acceptance.

## Remaining release gates

1. Complete a full Production-vs-candidate final catalog comparison for schemas, columns/defaults, constraints, indexes, RLS policies, grants, triggers, publication membership and function definitions. Clean-reset success alone is not full catalog parity.
2. Confirm the documented `bike-ride` direct-completion difference against the approved service workflow; preserve the service-role OTP completion path.
3. Review the nine candidate-only migrations and approve which are consolidated source replacements versus additive candidate changes.
4. Build a machine-readable mapping manifest with Production version, candidate source/hash, equivalence class, dependency/order and CI evidence.
5. Complete native emulator/device startup, map, permissions and navigation acceptance; emulator step remains skipped and physical-device testing is still required.
6. Keep PR #53 Draft/unmerged. Do not run `db push`, `migration repair`, replay, merge, Production deployment, live payment activation or public APK distribution until Founder release approval.

**Current decision:** Candidate CI is green, but full Production migration/catalog parity and native-device acceptance are still **BLOCKED**. Production remains unchanged; PR #53 remains Draft/unmerged.
