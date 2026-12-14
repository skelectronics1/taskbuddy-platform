# TaskBuddy Error & Gap Register

**Register version:** 1.0  
**Last reviewed:** 14 December 2026  
**Repository branch:** `rules-alignment-implementation`  
**Scope:** Customer, Partner, Founder/Admin, Saarthi, scanners, approval governance, database/security, Android packaging and production readiness.

This register is the canonical working list of confirmed errors, observed warnings, incomplete capabilities and verification gaps. It is not a statement that every item is a software defect. Each item is classified as **Error**, **Security finding**, **Missing capability**, **Verification pending** or **Operational dependency**.

## Status and severity rules

- **Open:** evidence-backed issue/gap remains unresolved.
- **In progress:** a branch implementation or investigation is underway.
- **Blocked:** progress requires an external dependency, explicit approval or unavailable test environment.
- **Pending verification:** code/change exists but a passing test or runtime evidence is not yet available.
- **Resolved:** fix is committed and its acceptance test has passed. A code change alone is not enough.

Severity:
- **Critical:** credible risk to payment/customer data, privilege boundary or irreversible action.
- **High:** core workflow may be blocked, unauthorized, or materially incorrect.
- **Medium:** important operational/quality gap with workaround.
- **Low:** polish, observability or non-blocking improvement.

No scanner or AI agent may silently auto-remediate an item. Security, database, financial and production changes require their own approval gate.

---

## Open items

### GAP-001 — Customer demo/login flow still blocked by phone verification
- **Type:** Error / core workflow blocker
- **Severity:** High
- **Affected module:** Customer app authentication and dashboard routing
- **Evidence/source:** Previously reported current behaviour: demo login was added to test without OTP, but dashboard navigation still asks for mobile verification. OTP provider integration was intentionally deferred; final production intent remains OTP verification at signup.
- **Observed impact:** The demo/testing path cannot reliably reach the dashboard even when the user is trying to test other features. Risk of breaking the final OTP requirement if the guard is removed globally.
- **Likely area to inspect:** Signup/login state machine, verified-phone guard, demo-session claim, route guards and dashboard bootstrap.
- **Required correction:** Separate demo-only test identity/session from production phone-verification state. Keep production OTP enforcement unchanged. Demo access must be clearly marked, non-production and unable to impersonate a real verified customer.
- **Acceptance tests:** (1) Demo user reaches dashboard without OTP in test mode. (2) Unverified production user cannot bypass signup OTP. (3) Demo session cannot access real payment/payout or personal customer data. (4) Logout clears demo state.
- **Dependencies:** Inspect current auth implementation and existing RLS/role guards before coding.
- **Status:** Open — implementation not yet verified.

### GAP-002 — Global Approval Engine has policy documents but no end-to-end runtime enforcement
- **Type:** Missing capability / authorization gap
- **Severity:** Critical
- **Affected module:** All modules; Founder/Admin, Saarthi, scanners, feature controls, database and deployment gates
- **Evidence/source:** `APPROVAL_GOVERNANCE.md` explicitly says runtime enforcement is not implemented. Read-only schema inspection found a basic `taskbuddy_founder_approvals` table with request/decision fields, but no dedicated enforced proposal version/hash, exact scope, delegated approval scope, expiry/revocation or execution verification fields.
- **Observed impact:** Documentation alone cannot prevent a client or broadly privileged Admin workflow from changing an approval record or acting outside a proposal's exact approved scope.
- **Required correction:** Build server-side authorization; bind approval to proposal ID, immutable version/hash and scope; support Founder decisions and explicit scoped Admin delegation; enforce lifecycle, expiry, revocation and supersession; persist server-side audit events; issue execution authorization only for the exact approved proposal.
- **Acceptance tests:** Unauthorized user denied; Admin without delegation denied; Admin with matching active delegation allowed only for matching scope; changed proposal hash rejected; expired/revoked/rejected proposal rejected; duplicate execution prevented; audit actor/role/scope/decision/time recorded; no browser-supplied role claim trusted.
- **Dependencies:** Development database migration and isolated test environment. Review existing schema/RLS first. Live schema changes require separate explicit approval.
- **Status:** Open — architecture and database readiness assessment documented; runtime engine not built.

### GAP-003 — Admin Scanner Command Center has incomplete GitHub control permissions and audit coverage
- **Type:** Missing capability / operational integration
- **Severity:** High
- **Affected module:** Founder/Admin app, Master Meta-Scanner, Supabase Edge Function and GitHub Actions
- **Evidence/source:** On 14 December 2026, Supabase Edge Function `taskbuddy-scanner-control` was deployed ACTIVE as version 7 with `verify_jwt=true`; its exact preview origin was added to the allow-list while JWT and active-Admin checks remained. The Founder Scanner Center then reported `Live telemetry connected · Branch: rules-alignment-implementation · GitHub variable permission missing`. This confirms CORS/telemetry and workflow-status read connectivity, but does not prove successful GitHub Variables read/write or workflow dispatch. Latest branch-head CI run `49386119170` passed extended quality gates; scanner-control permission tests and persistent durable audit remain separately unverified.
- **Observed impact:** Live telemetry can connect, but Auto-Monitoring setting access and reliable Run All/individual workflow dispatch are not fully verified. A token permission error must not be represented as the entire Monitoring System being offline.
- **Required correction:** Verify the existing Supabase secret `TASKBUDDY_GITHUB_ACTIONS_TOKEN` references a valid least-privilege token with repository-scoped Actions read/write and Variables read/write. Do not expose or request the token. Then verify Variables read, pause/resume persistence, allowed branch dispatch, status refresh, cancellation and negative authorization. Implement durable control audit and exact per-scanner status only where evidence exists. Preserve the existing Admin UI.
- **Acceptance tests:** Founder can read Auto-Monitoring state, pause/resume and verify persistence; authorized Founder can dispatch allow-listed branch workflows; unauthorized Customer/Partner and non-delegated Admin requests are denied; arbitrary workflow/branch/run IDs rejected; status is reconciled with GitHub; failures are visible; no scanner can auto-fix, mutate live data, perform financial actions, merge or deploy.
- **Dependencies:** Correct GitHub token permissions stored only in Supabase Edge Function secrets; Supabase Edge Function v7; non-production GitHub Actions tests; durable audit implementation and negative authorization tests.
- **Status:** In progress — Edge Function v7 is deployed and live telemetry is connected; GitHub Variables permission is still missing, so Auto-Monitoring configuration and workflow dispatch are not fully verified.
- **Verification log (14 December 2026):** Latest branch head `8918c8918a96030d00838a871a443ca121a37742`. Security run `49386119079`, extended quality run `49386119170`, public privilege validation `49386119236`, and three-app Android run `49386119114` all completed successfully. This CI evidence does not resolve the GitHub Variables permission, real UI-to-backend workflow dispatch, durable audit or independent-monitor gaps.### GAP-004 — External Sentinel is not independently deployed
- **Type:** Missing capability / monitoring resilience
- **Severity:** High
- **Affected module:** Monitoring, Watchtower, alerts
- **Evidence/source:** Scanner registry marks External Sentinel planned; current Watchtower is scheduled inside the same security workflow and shares its failure domain.
- **Observed impact:** A GitHub Actions outage or workflow failure can also prevent the current Watchtower from detecting that monitoring itself is unavailable. No independent external alert route is verified.
- **Required correction:** Deploy an independent monitor on a separate service/failure domain, monitor critical workflow freshness and configured app endpoints, and send alerts through a separately configured channel. Use read-only checks.
- **Acceptance tests:** Simulated missed heartbeat detected; alert delivered independently; stale/failed endpoint differentiated; secrets protected; no write/repair/deploy capability.
- **Dependencies:** Approved monitoring provider/account and alert destination; recurring cost review.
- **Status:** Open — design/registry only.

### GAP-005 — Android UI/device end-to-end automation is not implemented
- **Type:** Missing capability / verification gap
- **Severity:** High
- **Affected module:** Customer, Partner and Founder Android apps
- **Evidence/source:** Scanner registry marks `ui-device-e2e` planned. Current workflow builds APKs but does not prove screen-level navigation, taps, authentication, deep links or device permissions work.
- **Observed impact:** A successful APK build does not prove that users can complete real workflows on Android devices.
- **Required correction:** Add emulator/device tests for signup/login, role routing, dashboard, core booking/partner flows, notification/deep links, permission prompts and logout. Use dedicated synthetic test accounts and isolated data.
- **Acceptance tests:** Defined critical paths pass on supported Android API levels; screenshots/logs attached on failure; tests never use real payment credentials or production customer data.
- **Dependencies:** Stable test accounts, emulator configuration and test data reset strategy.
- **Status:** Open — APK packaging exists; UI E2E absent.

### GAP-006 — Performance/load/stress baseline and Speed Booster are not implemented
- **Type:** Missing capability
- **Severity:** Medium
- **Affected module:** API, database, app startup, scanner orchestration
- **Evidence/source:** Scanner registry marks `performance-load` and `speed-booster` planned. No approved baseline/threshold or reproducible load test has been verified.
- **Observed impact:** No measured evidence for concurrent booking capacity, API latency, database saturation, app startup or scanner runtime regressions.
- **Required correction:** Establish baseline metrics first; add safe staging-only load tests and benchmark reports. Speed Booster may recommend measured optimizations only; no automatic production tuning.
- **Acceptance tests:** Repeatable test profile, p50/p95/p99 latency, error rate, throughput and resource measurements; thresholds documented; before/after evidence for recommendations.
- **Dependencies:** Isolated staging environment, synthetic workload and resource/cost limits.
- **Status:** Open — not implemented.

### GAP-007 — Uploaded-file malware quarantine lifecycle is not implemented
- **Type:** Missing capability / security control
- **Severity:** High
- **Affected module:** Storage, Partner KYC/documents, customer uploads
- **Evidence/source:** Scanner registry marks `upload-malware-quarantine` planned. Current ClamAV job scans tracked repository files; it is not a server-side scan of user-uploaded files.
- **Observed impact:** Repository malware scanning must not be mistaken for protection of uploaded KYC, images or attachments. No verified quarantine-before-access lifecycle exists.
- **Required correction:** Upload into private quarantine; validate type/size; scan server-side; record scan result; promote only clean objects to approved private storage; reject/quarantine suspicious or failed scans; audit all transitions.
- **Acceptance tests:** Clean file promoted; infected/unsupported/timeout file remains inaccessible; scanner outage fails closed; no public URL before clean result; safe deletion/retention policy.
- **Dependencies:** Storage bucket/policy review, worker infrastructure, file limits and retention decisions.
- **Status:** Open — not implemented.

### GAP-008 — Payment catalog grants and effective RLS policy need a human security review
- **Type:** Security finding
- **Severity:** High (investigation); potential Critical if an effective unauthorized access path is confirmed
- **Affected module:** `public.bookings`, `public.taskbuddy_payment_orders`, finance ledger and founder approvals
- **Evidence/source:** Read-only CI job `49341822002` (job `151838918244`) successfully connected to the live database and reported WARNING grants for `public.bookings` and `public.taskbuddy_payment_orders`; RLS was enabled on both. It printed policy metadata: bookings SELECT is limited to the matching customer, assigned Partner with feature gates, Admin or `bookings.read` permission; booking INSERT checks customer ownership, no assigned Partner, requested/pending state and initial zeroed quote values; payment-order SELECT permits the matching `customer_user_id` or app-role Admin; finance-ledger SELECT is Admin-only. The scanner was refined to report grants as warnings rather than declaring a leak. The scan read catalog metadata only and explicitly read no payment rows, customer identities, credentials or provider payloads.
- **Observed impact:** A grant may be constrained by RLS, but correctness depends on policy roles, commands, `USING`, `WITH CHECK`, ownership, views/functions and actual API access paths. A passing scanner job does not prove policy semantics safe.
- **Required correction:** Review effective policies and grants with security evidence; verify customer/partner/admin access matrix; test cross-user reads/writes using non-owner roles. Propose least-privilege changes only if evidence confirms exposure.
- **Acceptance tests:** Customer A cannot read/update Customer B's booking/payment rows; Partner can access only assigned/authorized records; anonymous cannot read protected data; admin access limited by approved role; server-only finance writes remain server-only.
- **Dependencies:** Dedicated test identities and isolated database test fixture. Any live grant/RLS change requires separate explicit approval.
- **Status:** Open — scanner classification corrected; policy review and negative access tests pending.

### GAP-009 — OTP provider integration and final production OTP verification remain incomplete
- **Type:** Operational dependency / verification gap
- **Severity:** High
- **Affected module:** Customer signup/login and Partner onboarding
- **Evidence/source:** OTP provider integration (Fast2SMS/WhatsApp) was deferred; test/demo bypass was requested. Existing OTP foundation and route guards require end-to-end provider verification.
- **Observed impact:** A local OTP foundation or test-mode path does not prove real SMS/WhatsApp delivery, DLT/template compliance, retry/rate limits or final production signup verification.
- **Required correction:** Complete provider credentials/template configuration, server-side delivery integration, rate limiting, expiry, resend cooldown, purpose/phone binding and abuse monitoring. Keep test mode separate from production.
- **Acceptance tests:** Valid OTP verifies correct phone and purpose; expired/replayed/wrong-purpose OTP rejected; rate limits enforced; provider failure gives clear retry path; production signup cannot bypass verification.
- **Dependencies:** Provider account/template/DLT approval and explicit go-live readiness.
- **Status:** Open — integration intentionally deferred.

### GAP-010 — Android APK installation and device acceptance verification is pending
- **Type:** Verification pending
- **Severity:** Medium
- **Affected module:** Customer, Partner and Founder Android apps
- **Evidence/source:** Latest all-app workflow `49386119114` on branch head `8918c8918a96030d00838a871a443ca121a37742` completed successfully. It produced three non-expired artifacts: Customer v0.1.24, Partner v0.1.27 and Founder/Admin v0.2.25. The build job reports successful APK build, ClamAV scan and artifact upload for the three apps. Artifact IDs: `16805697869`, `16807625890`, `16805903633`.
- **Observed impact:** Build artifacts are now available for installation testing. Successful CI packaging does not prove clean-device installation, first launch, authentication, deep links, native permissions, navigation or booking flows.
- **Required correction:** Download each artifact from the verified workflow, inspect package ID/version/signing metadata, install on clean Android emulator/device, launch and execute role-specific smoke/regression journeys. Produce device logs and test evidence.
- **Acceptance tests:** Three expected artifacts present; CI malware scan passed; package IDs/version/signature verified; each app installs and launches; correct role routing and native permissions; no production secrets bundled; critical app journeys pass on Android.
- **Dependencies:** Workflow artifacts and Android emulator/device access; non-production test accounts and deterministic test fixtures for authenticated journeys.
- **Status:** Pending verification — all three Debug APK artifacts were built, scanned and uploaded successfully; installation and real-device acceptance remain unverified.
- **Verification log (14 December 2026):** Workflow `49386119114` on commit `8918c8918a96030d00838a871a443ca121a37742` produced all three APK artifacts. This supersedes the earlier cancelled-workflow evidence; the earlier cancellation remains historical and is not the current build status.### GAP-011 — Watchtower is not an independent live-app health monitor
- **Type:** Monitoring coverage gap
- **Severity:** Medium
- **Affected module:** Watchtower, app availability, API health
- **Evidence/source:** Registry states Watchtower is a scheduled check inside `security.yml` that verifies recent quality/security workflow runs; it does not verify live app health and shares workflow failure domain.
- **Observed impact:** Green CI does not prove deployed web/API availability, authentication or booking endpoints are healthy.
- **Required correction:** Add endpoint health probes and heartbeat freshness; keep independent monitoring work tracked under GAP-004.
- **Acceptance tests:** Detect unavailable endpoint and stale deployment; distinguish app outage from CI outage; alert without writing to production.
- **Dependencies:** Approved monitoring provider/account, endpoint allowlist, heartbeat endpoint and alert destination; recurring cost review.
- **Status:** Open.

### GAP-012 — Real payment-provider end-to-end and financial lifecycle tests are not verified
- **Type:** Missing capability / verification gap
- **Severity:** High
- **Affected module:** Payments, refunds, cash records, payouts, finance ledger
- **Evidence/source:** Existing payment safety scanner is explicitly static source-pattern analysis; it does not prove provider sandbox/live webhook signature handling, idempotency, settlement, refunds or payout reconciliation.
- **Observed impact:** Static checks can pass while a provider callback, duplicate webhook, refund or reconciliation workflow is broken.
- **Required correction:** Add provider sandbox E2E with synthetic accounts and webhook fixtures; verify signature, idempotency, amount/currency/order binding, state transitions, reconciliation and immutable ledger behavior.
- **Acceptance tests:** Duplicate webhook produces one financial effect; invalid signature rejected; amount mismatch rejected; refund/payout state reconciles; no real money used in CI.
- **Dependencies:** Provider sandbox credentials and isolated webhook endpoint. Any real financial action requires separate approval.
- **Status:** Open.


### GAP-013 — Duplicate Supabase migration version identifiers in repository
- **Type:** Error / migration integrity risk
- **Severity:** High
- **Affected module:** Supabase schema migrations and deployment pipeline
- **Evidence/source:** Extended Quality Scanner in workflow job `151842813728` reported three duplicate migration version groups: `20261212170000` (Cashfree sandbox payment orders and Partner granular feature gates), `20261212171000` (Admin-approved provider RC requirement and Partner offer privacy), and `20261212172000` (Customer quote approval and Partner acceptance guard). The scan counted 69 SQL migration files. A read-only `list_migrations` check against the connected live Supabase project showed none of the three duplicate versions (`20261212170000`, `20261212171000`, `20261212172000`) in the applied migration history at the time of inspection; this does not establish whether those SQL changes were introduced under different version IDs or applied to another environment.
- **Observed impact:** Duplicate version identifiers can make migration ordering/history ambiguous and may cause migration tooling to reject, misidentify or inconsistently apply migrations. Existing live migration history must be reconciled before any rename.
- **Required correction:** Compare every duplicate file's SQL, repository history and live `supabase_migrations.schema_migrations` history; determine whether each migration is already applied and whether one or both files were intentionally bundled. Prepare a no-data-loss migration reconciliation plan. Do not rename/delete files until the live history and deployed schema are reconciled.
- **Acceptance tests:** Unique version identifiers in repository; clean migration status against a disposable database; no migration omitted or applied twice; live history reconciles exactly; no destructive SQL.
- **Dependencies:** Read-only live migration history, migration file diffs and isolated PostgreSQL/Supabase test environment. Any live migration action requires separate explicit approval.
- **Status:** Open — three duplicate version groups confirmed by static scanner; remediation intentionally held pending history reconciliation.

### GAP-014 — Edge Function JWT configuration is not explicit for three functions
- **Type:** Security configuration warning
- **Severity:** High (review); not a confirmed authentication bypass
- **Affected module:** Payment webhook, payment API and Partner RC/KYC verification Edge Functions
- **Evidence/source:** Master Scanner workflow job `151842813728` reported `PAYMENT_FUNCTION_CONFIG_MISSING` for the payment function configuration and `EDGE_FUNCTION_CONFIG_UNDECLARED` for `taskbuddy-cashfree-payments` and `taskbuddy-kyc-rc-verify`. Static checks cannot establish the deployed `verify_jwt` value or intended caller authentication.
- **Observed impact:** Missing explicit configuration makes the intended JWT boundary ambiguous to maintainers and may conceal a mismatch between browser-authenticated endpoints and provider webhooks.
- **Required correction:** Inspect each function's code, callers, webhook design and deployed Supabase function settings. Explicitly declare `verify_jwt` per function based on caller type: user-JWT endpoints must verify the user and enforce role/ownership server-side; external webhooks must authenticate with provider signature and replay/idempotency controls. Do not blindly set all functions to the same value.
- **Acceptance tests:** User endpoint rejects missing/invalid JWT and unauthorized role; webhook rejects invalid signature/replay and validates amount/order binding; deployed settings match repository config; Deno type checks pass.
- **Dependencies:** Supabase function config and deployment inspection, provider sandbox webhook fixtures. Any live function config change requires separate approval.
- **Status:** Open — static configuration warning confirmed; deployed authentication behaviour not yet verified.

### GAP-015 — Initial Gap Register validator exposed record-format defects
- **Type:** Error / scanner self-test finding
- **Severity:** Medium
- **Affected module:** Error and Gap Register Integrity Scanner
- **Evidence/source:** Workflow run `49342861816`, job `151842813728`, executed the new integrity scanner and found `GAP-010` status punctuation, missing Dependencies on `GAP-011`, and trailing punctuation in `GAP-011`/`GAP-012` status labels. This is a genuine validator/register compatibility defect, not an application outage.
- **Observed impact:** Master Meta-Scanner correctly failed closed, preventing an inconsistent Gap Register from being reported as valid.
- **Required correction:** Normalize terminal punctuation in severity/status labels, add missing dependency metadata, and retain a unit test for punctuation handling. Re-run register unit tests and Master Meta-Scanner.
- **Acceptance tests:** Complete register passes; duplicate IDs, missing fields and invalid labels fail; punctuation-only differences are accepted; full scanner run passes.
- **Dependencies:** None; branch-only code and documentation.
- **Status:** Resolved — punctuation normalization and missing Dependencies metadata were corrected. Workflow `49343402492` on commit `ff6164729dd65dcbea7868580b5ed2534f3c712f` passed the gap-register unit-test step and the full local Master Meta-Scanner; the scanner validated all 15 records with zero errors.

---


### GAP-016 — Master Rule Register is not a complete, traceable transcription of all approved rules
- **Type:** Governance / requirements traceability gap
- **Severity:** Critical
- **Affected module:** All TaskBuddy apps, backend, service workflows, Founder/Admin, SAARTHI, scanner and release acceptance
- **Evidence/source:** `docs/product/RULE_REGISTER.md` explicitly labels itself “Incomplete historical transcription” and contains selected rule records rather than a verified one-to-one transcription of the full approved baseline Rules 1–201. `docs/MASTER_RULE_REGISTER_AMENDMENTS.md` contains later amendments and confirmations, but some records explicitly state that exact original wording, source provenance or acceptance criteria must still be recovered. `docs/ROADMAP.md` also contains historical architecture statements that conflict with the later delivery decision for Customer/Partner Android apps plus private Founder/Admin Android app and Admin website.
- **Observed impact:** A rule may be omitted, misinterpreted, implemented twice or incorrectly marked complete. The implementation cannot honestly be declared fully Ready-to-Test until every approved rule and amendment is mapped to code, test evidence and a status; Pending/Future decisions must remain inactive.
- **Required correction:** Reconcile the authoritative baseline PDF, complete recovered conversation decisions and append-only amendments into a numbered traceability matrix. For every rule record source/provenance, approval state, affected app/module, implementation references, acceptance tests, cross-rule dependencies, regression coverage and evidence. Resolve contradictory roadmap statements without rewriting approved policy. Do not infer missing wording or promote Pending/Future rules.
- **Acceptance tests:** Every baseline rule and later approved amendment has exactly one traceability entry; no missing or duplicate rule IDs; Pending/Future rules remain inactive; all implementation claims link to code and passing tests; cross-rule dependencies are checked; Rule Register and Error & Gap Register validators pass.
- **Dependencies:** Baseline PDF and source records, current append-only amendment log, repository-wide code audit and executable test coverage.
- **Status:** Open — source register itself confirms incomplete historical transcription; full reconciliation and rule-by-rule cross-check have not yet been completed.

## Verified current positives (do not list as open errors)

As of verified workflow run `49341822002` on commit `19841c0335989c0baa9944d9582d213000a2cb83` (earlier than the new Gap Register scanner commits):
- Extended quality gates: **success** — scanner coordinator tests, dry-run, all registered local scanners, Customer/Partner/Founder web builds, Edge Function TypeScript checks and read-only DB catalog step passed.
- Security checks: **success** — dependency audit, Trivy, ClamAV repository scan, CodeQL and secret scanning passed.
- Public table privilege hardening regression: **success** — disposable PostgreSQL fixture only.
- Android APK workflow: Customer APK build reached successful APK build/name steps, but the full three-app artifact upload, malware scan and installation verification were not confirmed.
- New Gap Register integrity scanner: first execution correctly failed on the record-format defects listed in GAP-015. Parser/tests and register corrections are underway; do not count this scanner as passed until a later branch-head workflow succeeds.
- The previous payment-catalog direct-grant Critical classification was refined; policy semantics are still subject to GAP-008 review.

## Latest verified branch-head evidence — 14 December 2026

Branch: `rules-alignment-implementation`  
Commit: `8918c8918a96030d00838a871a443ca121a37742`

- Security workflow `49386119079`: **success**.
- Extended quality workflow `49386119170`: **success**.
- Public table privilege validation `49386119236`: **success**.
- Three-app Android workflow `49386119114`: **success**; Customer v0.1.24, Partner v0.1.27 and Founder/Admin v0.2.25 Debug APK artifacts uploaded; CI malware scan passed.
- Supabase `taskbuddy-scanner-control` Edge Function: ACTIVE v7, JWT verification enabled; live telemetry connects, but GitHub Variables permission is still missing (GAP-003).
- PR #26 remains open/unmerged. No production app deployment or full authenticated booking/device acceptance is established by these CI runs.

## Update protocol

For every newly discovered item:
1. Assign a permanent GAP ID; never reuse an ID.
2. Capture timestamp, module, exact evidence/log/workflow/commit, severity and user impact.
3. Separate observed fact from hypothesis.
4. Record safe reproduction steps without exposing secrets or real customer data.
5. Specify owner/dependency, proposed correction, acceptance tests and rollback.
6. Link the relevant Rule Book amendment and GitHub issue/PR if created.
7. Update status only when evidence supports it; preserve history and resolution proof.
8. Re-run relevant scanners and regression tests after a fix.
9. Never make a live database, security, financial, merge or production change without its separate explicit approval.

## Rule Book relationship

This register is maintained alongside `docs/MASTER_RULE_REGISTER_AMENDMENTS.md`. New governance rules and material decisions belong in the Rule Book; detailed operational defect/gap records belong here. Both must cross-reference each other.


## Latest branch-head verification — 15 December 2026

Branch: `rules-alignment-implementation`  
Commit: `f83bdcda5a5dc5eb7de715384c167424aee036d6`

- Security checks `49389562785`: **success**.
- Duplicate security run `49389546810`: **success**.
- Public table privilege validation `49389562809`: **success**.
- Extended quality gates `49389562810` and `49389546728`: **failure** because the integrity scanner rejected GAP-010's non-canonical status label (`Pending Verification`); the underlying APK/device verification remains pending, not resolved.
- The same quality run confirmed repository-level app source syntax, source/www parity, feature-path checks, OTP-stage static checks and Speed Booster static profile. It also retained warnings for three duplicate migration-version groups, payment/Edge Function JWT configuration review, and absence of dependency checks because `node_modules` was not installed.
- Android workflow `49389562866` was queued at the time of this review; no result is claimed here.
- The canonical GAP-010 status label has been normalized to the validator's accepted vocabulary. Re-run quality gates to verify the correction.
- Baseline PDF page 12 confirms the delivery scope: Customer Android app, Partner Android app, private Admin Android app and private Admin website; no public Customer/Partner websites. It also confirms central Supabase, preserve existing DB/RLS unless necessary, no fake/demo success, background refresh without navigation/state loss, and explicit approval before policy/implementation/deployment. The roadmap's conflicting Android-only/no-website statements must be reconciled against this baseline and later explicit owner decisions before release.
