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

## First-pass source mapping (partial; not release approval)

A direct recorded-SQL comparison confirms one exact source equivalence among the 34 Production-only names:

| Production ledger version/name | Candidate source | Comparison | Candidate blob SHA |
|---|---|---|---|
| `20261212110327_taskbuddy_phone_otp_foundation_repo_sync` | `20261212185000_taskbuddy_phone_otp_foundation.sql` | SQL identical after outer-whitespace normalization | `c7c1dc97e34d384afe8fa941b7cad82f5e04cfbb` |

This is a source mapping only; it does not mean the candidate migration history is safe to replay. The candidate's OTP request-binding migration and consolidated Admin/booking operations migration contain overlapping object/function names with other Production-only ledger entries, but those overlaps are **not** yet accepted as semantic equivalents. Each function body, trigger, policy, grant, constraint and dependency must be compared before a mapping is marked verified.

The remaining **33** Production-only names remain unmapped/unverified. No migration file was renamed, duplicated or replayed as part of this first pass.

## Additional consolidated OTP final-state mapping (candidate source updated)

A semantic final-state review of the Production OTP SQL statements and the consolidated candidate OTP source identified this group as represented by the candidate's two OTP migrations:

| Production version/name | Candidate source | Final-state coverage |
|---|---|---|
| `20261212082406 taskbuddy_phone_otp_phone_constraint_fix` | `20261212185000_taskbuddy_phone_otp_foundation.sql` | India E.164 phone constraint |
| `20261212110113 harden_taskbuddy_otp_request_binding` | `20261212190000_taskbuddy_otp_request_binding.sql` | Request/app binding, challenge status, RPCs and service-role-only grants |
| `20261212110128 serialize_otp_challenge_reissues` | `20261212190000_taskbuddy_otp_request_binding.sql` | Per-phone/purpose advisory transaction lock before invalidating prior challenges |
| `20261212110218 fix_otp_phone_pattern_validation` | `20261212190000_taskbuddy_otp_request_binding.sql` | Correct literal-plus India phone regex validation |
| `20261212110907 taskbuddy_otp_session_bridge_and_role_guard` | `20261212190000_taskbuddy_otp_request_binding.sql` | Service-role-only auth-user phone lookup |
| `20261212112833 normalize_phone_lookup_for_otp_signup` | `20261212190000_taskbuddy_otp_request_binding.sql` | Digit-normalized auth-user phone lookup |
| `20261214122238 phone_otp_login_purposes` | `20261212190000_taskbuddy_otp_request_binding.sql` | Final purpose constraint includes customer/partner login and signup |
| `20261214124619 allow_app_bound_login_otp_challenges` | `20261212190000_taskbuddy_otp_request_binding.sql` | Final RPC permits app-bound login/signup purposes and preserves role/purpose binding |

The consolidated candidate migration was updated to include the final Production purpose constraint, login/signup app binding and normalized phone lookup. A new SQL regression `supabase/tests/phone_otp_production_parity.test.sql` verifies those final catalog definitions and confirms the OTP challenge RPC remains service-role-only; the Booking OTP CI workflow now runs it after a clean local reset.

**Important auth boundary:** This aligns database schema/function capability with Production history. It does not switch Customer or Partner app login to OTP. The existing password-based login UI and flows remain unchanged, per the current Founder decision.

These eight entries are marked **mapped to consolidated candidate source (semantic final-state mapping)**, not byte-identical migration replay. The remaining **26** Production-only names are still unmapped/unverified. This mapping still requires the new clean-reset regression run and broader dependency/catalog parity proof before Production release.

## Required next steps — release blocked

1. Compare each of the 34 Production-only migrations' recorded SQL statements against the candidate source tree. Some may be functionally represented by renamed/squashed candidate migrations; do not duplicate blindly.
2. The 20 timestamp mismatches have now been compared by recorded SQL content: 10 are identical, 10 differ. Review the 10 differing pairs and dependencies; do not treat them as equivalent.
3. Identify whether the 8 candidate-only migrations are genuinely new intended changes or should be reconciled/held out from the Production migration path.
4. Build an explicit mapping manifest (Production version -> canonical candidate source/hash/status) and verify a clean reset using a migration set that reproduces Production schema plus candidate-only approved changes.
5. Do not run `db push`, `migration repair`, replay, merge or deploy to Production until the mapping and clean-reset test are approved and proven.

**Current decision:** Production remains unchanged. PR #53 remains Draft/unmerged. Migration parity is **BLOCKED**, not resolved by the four-file restoration alone.
