# TaskBuddy Change Management & Release Management

**Status:** Operating procedure approved by Founder for documentation and Staging-side workflow.  
**Effective date:** 15 December 2026  
**Scope:** Customer, Partner, Founder/Admin apps; shared backend; Supabase schema/RLS; Edge Functions; SAARTHI; notifications; integrations; OTA and web delivery.

## 1. Environment boundaries

| Environment | Purpose | Permitted changes |
|---|---|---|
| Development / feature branch | Implement and review code | New features, bug fixes, refactoring, migrations prepared for Staging |
| Staging branch + Staging Supabase | Integration, security, acceptance and regression testing | Staging-only code/config/data/schema/function changes |
| Production main + Production Supabase | Live service | Approved changes only, after separate Founder release approval |

Current known refs:
- Production branch: `main`
- Staging branch: `staging/customer-apk-isolation`
- Production Supabase project ref: `pmfsdxdtaeoahibvcqnx`
- Staging Supabase project ref: `ikiwbynlobyyquiwwymp`

Staging and Production must remain isolated: app IDs, Supabase URLs/keys, secrets, OTA endpoints/channels, databases, Auth users, storage, Edge Functions and payment credentials. Never copy real Production customer/partner data or sessions into Staging. Use synthetic or explicitly approved test identities/data.

## 2. Standard change path

1. Record the request as a Change/Work ID in the Master Control Blueprint.
2. Classify it: bug, approved rule implementation, feature, security fix, dependency upgrade, data/schema change, operational/configuration change, or documentation-only.
3. Identify affected roles, apps, screens, modules, APIs, Edge Functions, tables, RLS policies, secrets (names only), integrations and downstream dependencies.
4. For a business-rule change, first record its status (Proposed / Pending / Approved / Rejected), rationale, owner/approver, Rule ID/version and affected Rule Book sections. Do not implement a Proposed/Pending rule as if it were approved.
5. Implement on a feature/fix branch based on the appropriate Staging development line. Do not develop routine changes directly on `main`.
6. Run static checks, unit tests, security checks and migration review. Open a Pull Request into the Staging branch; include evidence and risk/rollback notes.
7. Merge/deploy to Staging only after required review. Build fresh Staging artifacts where client code/config changes.
8. Test in Staging using the test matrix below. Record exact versions, test identities by non-secret identifier, evidence, failures and fixes.
9. Promote only the reviewed, tested change set through a separate Pull Request from Staging to `main`. Do not merge unrelated or untested commits.
10. Obtain explicit Founder approval for Production merge/release. Production deployment is a separate approval gate; merge must not silently trigger a live release.
11. Deploy using a controlled release, verify health and key journeys, monitor, and keep rollback/forward-recovery ready. Record final status in the Blueprint.

## 3. Bug-fix workflow

- Reproduce and capture the error in the environment where it occurs; record steps, expected/actual result, timestamp, app/version, role and sanitized logs.
- Identify and document root cause. Mark it suspected if not confirmed.
- Fix in Development/feature branch, then verify in Staging.
- Add a regression test that fails before the fix and passes after it, where practical.
- Test affected roles and dependent journeys, not only the screen where the error appeared.
- Do not hot-edit Production to bypass the process for an ordinary bug.
- If a credible active Production security, data-loss or service-outage emergency exists, use the emergency path in section 8; contain risk first, then back-port and verify the same fix in Staging.

## 4. Business rules and policy changes

- The Master Control Blueprint and approved Rule Book are the authoritative policy record.
- A rule change requires explicit Founder approval before it is treated as approved implementation scope.
- Update the exact role-wise Rule Book section, Master Rule Register, Work & Implementation Register, cross-references, source/ID/version history and status.
- Preserve prior wording/history; do not silently overwrite an approved rule.
- Translate the approved rule into acceptance criteria, server-side enforcement, UI behaviour and tests as applicable.
- Client-side hiding or validation is not sufficient for authorization, financial, safety or policy enforcement; enforce sensitive rules server-side and with RLS where appropriate.
- Pending/Future rules remain inactive until separately approved.

## 5. Database, RLS, Edge Functions and integrations

- Create and review migrations against the Staging schema first. Never apply a Staging migration automatically to Production.
- Check backward compatibility, data constraints, indexes, RLS policies, grants, triggers, functions, storage policies and existing clients.
- Prefer expand/migrate/contract for breaking schema changes: add compatible structure, deploy compatible code, migrate/verify data, then remove obsolete structure in a later approved release.
- Provide rollback or forward-recovery steps, including data-loss limitations. A schema rollback is not assumed safe merely because code can be reverted.
- Deploy Edge Functions and secrets separately per environment. Record secret names and configuration status only; never put secret values in Git, Blueprint, logs or chat.
- Validate webhook signatures, idempotency, authorization, rate limits and audit logging in Staging.
- Keep payment gateways in Test Mode/off until separately authorized. No Live payment or real-money test is part of Staging acceptance.

## 6. Required Staging test gates

Minimum tests are change-specific and must include:
- Build/lint/type/static checks and relevant automated tests.
- Staging project URL, publishable key, package ID, app name, OTA endpoint/channel and telemetry environment verification.
- A scan proving no Production project reference, Production secret, Live gateway credential or Production OTA endpoint is packaged in Staging artifacts.
- Authentication, role authorization and RLS checks for each affected role.
- Positive, negative, boundary and unauthorized-access cases.
- Integration tests for affected database, Edge Functions, notifications, storage, SAARTHI and external services.
- Regression tests for adjacent Customer, Partner and Admin journeys.
- Physical-device smoke tests for affected Android builds when device behaviour matters; a successful CI APK build alone is not runtime acceptance.
- Migration apply/verification and recovery rehearsal for schema changes.
- Evidence, pass/fail, known limitations and explicit NOT VERIFIED items.

A test that was not run must be recorded as NOT VERIFIED, not passed.

## 7. Promotion and release gates

Production promotion requires all of the following:
- Approved business rule/policy, where applicable.
- Staging tests passed with evidence; no unresolved release-blocking defect.
- Security, privacy, data integrity and role-isolation review complete.
- Exact commit/PR, artifact versions and migration/function versions identified.
- Release notes, impact assessment, deployment sequence and rollback/forward-recovery plan recorded.
- Explicit Founder approval for the exact Production change/release.
- Separate confirmation before applying Production DB/RLS migrations, deploying Production Edge Functions, changing Live secrets/gateways, enabling payments or publishing store/OTA updates.

No automatic Staging-to-Production promotion. No merge or deployment is implied by a successful Staging test.

## 8. Emergency change path

For an active Production security incident, material data-integrity risk or severe outage:
1. Notify Founder and preserve evidence.
2. Apply the minimum safe containment/mitigation with explicit emergency authorization, limiting blast radius.
3. Record the emergency Change ID, reason, scope, approver, exact commit/config, affected data and actions.
4. Create the normal Development fix and test it in isolated Staging as soon as safe.
5. Back-port the verified fix to the Staging line, add regression tests and complete a post-incident review.
6. Record any deviation and corrective actions in the Blueprint.

An emergency path is not permission for routine direct Production edits.

## 9. Rollback and recovery

- App/code rollback: restore the last known-good approved release or revert the specific commit; verify backend compatibility.
- Database rollback: use the migration-specific rollback only if proven safe; otherwise use a documented forward-fix/restore procedure. Preserve backups and audit evidence.
- Edge Function/config rollback: restore the last known-good version/configuration in the same environment.
- OTA rollback: use the approved cohort/rollback controls; do not point Staging clients at Production or vice versa.
- Payment rollback: disable the relevant feature flag/gateway safely; reconcile provider transactions and ledgers. Never erase financial history.
- After rollback, verify login, role access, core booking journeys, notifications and data consistency as applicable.

## 10. Blueprint record required for every change

Use the existing Master Control Blueprint structure only; do not create disconnected policy registers. Every Work ID must record:
- Change/Work ID, title, date, owner, approver, status and version.
- Change type, reason, expected behaviour and acceptance criteria.
- Rule ID/status/version and exact Rule Book sections, if applicable.
- Roles, apps, screens, modules, database tables, RLS, Edge Functions, APIs, integrations and dependencies.
- Source branch, PR, commit SHA, build/artifact version and environment.
- Secret/config names only; never values.
- Data flow and security/privacy impact.
- Tests planned/run, results, evidence, regression coverage and NOT VERIFIED items.
- Bugs, root cause, fix, remaining risks and unfinished work.
- Deployment approval, exact Production release evidence, monitoring and rollback/recovery outcome.

Update the Master Rule Register, role-wise Rule Book, Work & Implementation Register, cross-references and source/version history as required by the existing Blueprint structure.

## 11. Current implementation status and limitations

This document records the approved operating procedure. The current Staging branch has isolated Staging APK build workflows for Customer, Partner and Admin. This does **not** establish that GitHub branch protection, required PR checks, mandatory reviewers, environment deployment approvals or Production deployment locks have been configured. Those repository-level controls must be inspected and enabled separately where supported. Until then, this procedure is a documented governance gate and must be followed manually; do not claim technical enforcement that has not been verified.

The current Staging APKs are debug-signed build artifacts. Physical-device installation and role-based runtime acceptance remain separate tests. Production main, Production Supabase, Live gateway credentials and Production deployment must remain unchanged unless separately approved.
