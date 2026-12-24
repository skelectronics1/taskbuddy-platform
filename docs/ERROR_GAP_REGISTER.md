# TaskBuddy Error & Gap Register

**Register version:** 1.0  
**Last reviewed:** 16 December 2026  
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
- **Verification log (14 December 2026):** Latest branch head `8918c8918a96030d00838a871a443ca121a37742`. Security run `49386119079`, extended quality run `49386119170`, public privilege validation `49386119236`, and three-app Android run `49386119114` all completed successfully. This CI evidence does not resolve the GitHub Variables permission, real UI-to-backend workflow dispatch, durable audit or independent-monitor gaps.

### GAP-004 — External Sentinel is not independently deployed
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
- **Severity:** High
- **Affected module:** `public.bookings`, `public.taskbuddy_payment_orders`, finance ledger and founder approvals
- **Evidence/source:** Read-only CI job `49341822002` (job `151838918244`) successfully connected to the live database and reported WARNING grants for `public.bookings` and `public.taskbuddy_payment_orders`; RLS was enabled on both. It printed policy metadata: bookings SELECT is limited to the matching customer, assigned Partner with feature gates, Admin or `bookings.read` permission; booking INSERT checks customer ownership, no assigned Partner, requested/pending state and initial zeroed quote values; payment-order SELECT permits the matching `customer_user_id` or app-role Admin; finance-ledger SELECT is Admin-only. The scanner was refined to report grants as warnings rather than declaring a leak. The scan read catalog metadata only and explicitly read no payment rows, customer identities, credentials or provider payloads.
- **Observed impact:** Investigation severity is High; raise to Critical only if an effective unauthorized access path is confirmed. A grant may be constrained by RLS, but correctness depends on policy roles, commands, `USING`, `WITH CHECK`, ownership, views/functions and actual API access paths. A passing scanner job does not prove policy semantics safe.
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
- **Verification log (14 December 2026):** Workflow `49386119114` on commit `8918c8918a96030d00838a871a443ca121a37742` produced all three APK artifacts. This supersedes the earlier cancelled-workflow evidence; the earlier cancellation remains historical and is not the current build status.

### GAP-011 — Watchtower is not an independent live-app health monitor
- **Type:** Monitoring coverage gap
- **Severity:** Medium
- **Affected module:** Watchtower, app availability, API health
- **Evidence/source:** Registry states Watchtower is a scheduled check inside `security.yml` that verifies recent quality/security workflow runs; it does not verify live app health and shares workflow failure domain.
- **Observed impact:** Green CI does not prove deployed web/API availability, authentication or booking endpoints are healthy.
- **Required correction:** Add endpoint health probes and heartbeat freshness; keep independent monitoring work tracked under GAP-004.
- **Acceptance tests:** Detect unavailable endpoint and stale deployment; distinguish app outage from CI outage; alert without writing to production.
- **Dependencies:** Approved monitoring provider/account, endpoint allowlist, heartbeat endpoint and alert destination; recurring cost review.
- **Status:** Open — independent live-app health monitoring remains unverified.

### GAP-012 — Real payment-provider end-to-end and financial lifecycle tests are not verified
- **Type:** Missing capability / verification gap
- **Severity:** High
- **Affected module:** Payments, refunds, cash records, payouts, finance ledger
- **Evidence/source:** Production has only `taskbuddy-cashfree-payments` (ACTIVE v11, `verify_jwt=false` with manual user authentication and webhook HMAC validation) and it hardcodes `https://sandbox.cashfree.com/pg`; `cashfree_payments=false` and `razorpay_payments=false`. The deployed return URL still points to `taskbuddy-platform.pages.dev`; PR #26 branch changes it to canonical `taskbuddy-customer.pages.dev` and adds static regression tests. Production public schema has `taskbuddy_payment_orders` and `taskbuddy_finance_ledger`, but no payout, refund, wallet or settlement tables were found; no Razorpay payment function or payout Edge Function is deployed. Payment orders and ledger entries are currently zero. Static checks do not prove provider callbacks, idempotency, settlement, refunds or payouts.
- **Observed impact:** Static checks can pass while a provider callback, duplicate webhook, refund or reconciliation workflow is broken.
- **Required correction:** Add provider sandbox E2E with synthetic accounts and webhook fixtures; verify signature, idempotency, amount/currency/order binding, state transitions, reconciliation and immutable ledger behavior.
- **Acceptance tests:** Duplicate webhook produces one financial effect; invalid signature rejected; amount mismatch rejected; refund/payout state reconciles; no real money used in CI.
- **Dependencies:** Provider sandbox credentials and isolated webhook endpoint. Any real financial action requires separate approval.
- **Status:** Open — provider activation and live/sandbox E2E remain unverified; Cashfree is sandbox-only and disabled, Razorpay is disabled/not deployed, payouts/refunds/wallet/settlement workflows are absent from Production. Branch URL correction is committed but not deployed.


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
- **Severity:** High
- **Affected module:** Payment webhook, payment API and Partner RC/KYC verification Edge Functions
- **Evidence/source:** Master Scanner workflow job `151842813728` reported `PAYMENT_FUNCTION_CONFIG_MISSING` for the payment function configuration and `EDGE_FUNCTION_CONFIG_UNDECLARED` for `taskbuddy-cashfree-payments` and `taskbuddy-kyc-rc-verify`. Static checks cannot establish the deployed `verify_jwt` value or intended caller authentication.
- **Observed impact:** This is a configuration-review warning, not a confirmed authentication bypass. Missing explicit configuration makes the intended JWT boundary ambiguous to maintainers and may conceal a mismatch between browser-authenticated endpoints and provider webhooks.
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



### GAP-017 — Staging app-to-Edge Function contract is incomplete
- **Type:** Environment integration / release blocker
- **Severity:** Critical
- **Affected module:** Customer Android, Partner Android, Founder/Admin Android, Supabase staging
- **Evidence/source:** 16 December 2026 audit of PR head `311f820c60938d54724b5cfe7c774b0b4a935d61`. The Android workflow explicitly rewrites all three app assets to staging project `ikiwbynlobyyquiwwymp`. The three app source surfaces invoke 14 distinct Edge Functions; staging has 8 active functions and is missing `bootstrap-founder-admin`, `founder-admin-auth`, `taskbuddy-booking-completion-v2`, `taskbuddy-booking-dispatch`, `taskbuddy-booking-start-v2`, `taskbuddy-cashfree-payments`, `taskbuddy-kyc-rc-verify`, `taskbuddy-provision-app-role` and `taskbuddy-scanner-control`. The app calls role provisioning during Customer/Partner signup; Founder/Admin login calls `founder-admin-auth`; booking OTP and dispatch call the missing functions. Cashfree and provider-KYC paths are separately feature-gated OFF. Staging `taskbuddy-create-app-account` matches branch source and `taskbuddy-phone-otp` supports Customer/Partner login purposes.
- **Observed impact:** The three APKs cannot complete all core journeys against their configured staging backend. Customer/Partner signup role provisioning, Founder/Admin login, booking start/completion OTP, dispatch and scanner control are blocked by missing endpoints.
- **Required correction:** Reconcile the app-to-function contract and deploy the reviewed, approved function set to staging, or explicitly gate/remove calls that are not in scope. Keep Cashfree and provider KYC disabled until their required checks pass. Do not point test APKs at production as a workaround.
- **Acceptance tests:** Every invoked function is present or explicitly gated; Customer signup/login and Partner signup/login complete; Founder/Admin login and bootstrap work; Customer booking start OTP and Partner completion OTP work; Founder dispatch produces the expected offer; scanner control authenticates and dispatches; unauthorized roles and missing JWTs fail closed.
- **Dependencies:** Staging Edge Function deployment approval, per-function JWT settings, required provider secrets, role-isolation tests and authenticated three-app E2E.
- **Status:** Open — nine invoked functions are absent from the configured staging project; no staging deployment or E2E correction has been performed.

### GAP-018 — Production Auth Edge Functions do not match the branch Auth contract
- **Type:** Production deployment / API contract drift
- **Severity:** High
- **Affected module:** Customer signup/login, Partner signup/login, Supabase Auth
- **Evidence/source:** 16 December 2026 comparison of production project `pmfsdxdtaeoahibvcqnx` with branch source. Production `taskbuddy-phone-otp` maps Customer/Partner requests to signup purposes and does not implement the branch's `customer_login` / `partner_login` purpose selection. Production `taskbuddy-create-app-account` requires a password in the request; branch source generates a server-side password and does not send one. The staging project differs: its OTP function supports login purposes and its account-creation function matches branch source.
- **Observed impact:** Deploying the branch app to production without aligning the production Edge Functions would break the branch login/signup contract. This does not prove the staging APK has the same failure; staging is a separate backend.
- **Required correction:** Resolve the approved Customer/Partner login policy first, then align and deploy the corresponding production Edge Function source with reviewed JWT, OTP-purpose, session and email-verification behavior.
- **Acceptance tests:** Existing account login, new signup, OTP replay/expiry/rate limits, wrong-app purpose rejection, session recovery, email verification deep-link, duplicate account handling and role isolation pass against production-like fixtures before release.
- **Dependencies:** Authentication policy provenance, reviewed Edge Function source, production deployment approval and SMS-provider E2E.
- **Status:** Open — deployed production Auth source differs from branch source; no production function update has been performed.

### GAP-019 — Partner activation can bypass mandatory Partner KYC
- **Type:** Eligibility / identity-verification control gap
- **Severity:** Critical
- **Affected module:** Partner onboarding, Founder/Admin Partner activation, booking eligibility
- **Evidence/source:** Both production and staging have `partner_kyc_provider=false` and `partner_job_acceptance=true`. Branch Admin UI explicitly permits manual activation when the provider is OFF using profile completion and five basic-skill declarations; it does not require a verified KYC submission. The live activation trigger requires Aadhaar verification only when the provider switch is ON. If the provider is ON, the branch Admin UI currently checks Aadhaar, PAN and Driving Licence together, while the approved service-specific rule does not make PAN/DL universal requirements.
- **Observed impact:** A Partner can be activated without a verified KYC record while the provider switch is OFF. If the provider is later enabled, the Admin UI may over-require documents that are not approved as universal Partner KYC requirements.
- **Required correction:** Fail closed on Partner activation until the mandatory KYC verification requirement is satisfied. Use KYC-verified legal name, DOB and address as the profile source of truth and prevent Partner edits to those fields. Do not invent a global document list: retain Aadhaar only for the approved address-verification purpose and apply Driving Licence/vehicle RC only to the service-specific requirements already approved. Customer KYC remains not required.
- **Acceptance tests:** Activation is blocked without verified Partner KYC; legal name/DOB/address are populated from verified KYC and immutable to Partner; no global PAN/DL requirement is imposed; Driving service requires the applicable verified licence; two-wheeler Pickup & Drop requires verified RC; cycle Pickup & Drop does not require RC.
- **Dependencies:** Partner KYC provider/API Setu approval or an explicitly approved verified manual-review path, Admin review workflow and role-isolation tests.
- **Status:** Open — PR #26 branch now blocks manual activation when `partner_kyc_provider` is OFF and requires verified Aadhaar before activation; Admin UI/bundled Admin source now require Aadhaar only (PAN and Driving Licence remain service-specific). CI and KYC-provider E2E are pending. Production trigger/UI and live feature switch remain unchanged until reviewed migration deployment.

### GAP-020 — Mandatory Partner training is absent while job acceptance is enabled
- **Type:** Eligibility / safety control gap
- **Severity:** Critical
- **Affected module:** Partner onboarding, training, quiz, certificate, offer acceptance and dispatch
- **Evidence/source:** 16 December 2026 schema and source audit found no dedicated training, quiz or certificate tables/modules. Staging and production both have `partner_job_acceptance=true`. The deployed dispatch function, Partner offers function and database offer-acceptance trigger check onboarding, availability, service/area, skills and applicable vehicle/licence rules, but no training-pass or certificate gate.
- **Observed impact:** An activated Partner can receive and accept work without completing the mandatory TaskBuddy training, practical demonstrations and knowledge check.
- **Required correction:** Implement the approved training content, chapter progress, service-specific practical demos, quiz/attempt records, certificate status and Admin visibility. Add a fail-closed database/backend eligibility guard so no Partner receives or accepts work until the required training pass is recorded. Keep all unapproved quiz parameters Pending.
- **Acceptance tests:** Untrained Partner cannot receive or accept an offer through UI, REST or direct RPC; completed and passed Partner can proceed; failed/incomplete attempts remain blocked; suspended/deactivated Partner certificate status does not authorize work; Admin sees version and pass evidence.
- **Dependencies:** Final approved rule content, training media/question approval, training schema, backend guard and Partner E2E.
- **Status:** Open — PR #26 branch adds server-only `public.partner_training_completions`, RLS/client-grant isolation, offer/booking-assignment triggers requiring current passed training + quiz + certificate evidence, and dispatch/offer filtering. Training content, chapter progress UI, practical demos, quiz/attempt/certificate issuance workflow and Admin visibility remain unimplemented; therefore no completion record can currently be issued and Partner work stays blocked by the branch gate. Production still has no training table/gate and `partner_job_acceptance` remains ON until the migration is reviewed/deployed.

### GAP-021 — Matching is simultaneous and offer expiry is three minutes, not the approved sequential flow
- **Type:** Booking workflow / matching policy violation
- **Severity:** Critical
- **Affected module:** Booking dispatch, Partner offers, matching fairness and offer timeout
- **Evidence/source:** Deployed `taskbuddy-booking-dispatch` maps all eligible Partners into one upsert to `booking_partner_offers`; it does not send one offer and wait before selecting the next Partner. Live `booking_partner_offers.expires_at` default is `now() + 00:03:00` in both production and staging. The approved baseline requires one suitable Partner at a time and a 10-second default offer window; only the configurable range/reassignment parameters remain Pending.
- **Observed impact:** Multiple Partners receive the same booking simultaneously and the system uses a three-minute offer window, contrary to the sequential matching and 10-second baseline.
- **Required correction:** Implement a server-controlled sequential offer orchestrator with safe timeout, rejection/no-response handling, idempotent next-Partner selection and fair-distribution inputs. Preserve the 10-second approved default; do not invent Pending timeout ranges or fairness weights.
- **Acceptance tests:** Only one pending Partner offer exists per booking at a time; accept/reject/timeout advances exactly once; concurrent acceptance cannot double-assign; 10-second default is enforced; retries and duplicate dispatch are idempotent.
- **Dependencies:** Matching policy reconciliation, transactional dispatch/offer state, approved timeout configuration and concurrency tests.
- **Status:** Open — simultaneous dispatch and three-minute expiry remain in live production (`booking_partner_offers.expires_at` defaults to 3 minutes); the approved 10-second sequential offer workflow is not yet implemented. No live function or schema change was made.

### GAP-022 — Sensitive Admin mutations and audit writes are not consistently atomic
- **Type:** Audit integrity / privileged action control
- **Severity:** High
- **Affected module:** Founder/Admin Partner activation/suspension, booking quote/status changes and other direct mutations
- **Evidence/source:** Branch Admin code updates `partner_profiles` or `bookings` directly and then performs a separate best-effort audit/event insert. It explicitly handles the case where the mutation succeeds but the audit insert fails. Feature-control changes use a separate atomic RPC, but this pattern is not consistently applied to other sensitive actions.
- **Observed impact:** A privileged action can persist without its required audit record, leaving incomplete before/after history and weakening investigation and rollback evidence.
- **Required correction:** Move sensitive mutations and their audit records into server-side transactional RPCs/database functions where possible. Where Supabase Auth Admin APIs are involved, use durable intent/result records and explicit recovery/compensation rather than a best-effort second write.
- **Acceptance tests:** Force audit-write failure and prove the underlying mutation rolls back or remains in a durable recoverable state; verify actor, reason, before/after state, timestamp and idempotency for each privileged action.
- **Dependencies:** Admin permission matrix, transactional backend changes, migration review and failure-injection tests.
- **Status:** Open — direct mutation followed by separate audit/event write is present in branch source.

### GAP-023 — Public Customer and Partner website switches are ON despite public sites being out of scope
- **Type:** Product-scope / access configuration mismatch
- **Severity:** High
- **Affected module:** Customer/Partner website availability, public access controls, deployment governance
- **Evidence/source:** Both production and staging have `customer_website=true` and `partner_website=true`. The feature-control descriptions state that these switches control public access to the respective websites, and the RLS policy allows anonymous users to read these availability switches. The approved delivery decision defers public Customer and Partner websites; this audit did not verify that public Pages projects are deployed.
- **Observed impact:** Backend availability flags advertise public Customer/Partner website access even though public websites are not approved for the current delivery scope.
- **Required correction:** Keep public Customer/Partner website access disabled before any public site deployment and reconcile the switch state with the approved delivery decision. Do not infer that a flag proves a website is deployed. The private Founder/Admin website remains a separate approved deliverable behind Cloudflare Access.
- **Acceptance tests:** Anonymous requests cannot access Customer/Partner web surfaces; only approved private Admin hostname is reachable after Cloudflare Access; app API access remains independent of public website switches.
- **Dependencies:** Explicit deployment approval, feature-switch review and Cloudflare Access verification.
- **Status:** Open — both website availability switches are ON; no public-site deployment was confirmed in this audit.

### GAP-024 — Staging Maps Provider switch is ON while its description says credentials are not configured
- **Type:** External integration configuration mismatch
- **Severity:** High
- **Affected module:** Customer booking address, GPS/map pin, map tiles, geocoding and routing
- **Evidence/source:** Staging has `maps_provider=true`; the same feature-control record states that map API credentials are not configured. Production has `maps_provider=false`. The Customer booking UI gates map/GPS controls on this feature switch.
- **Observed impact:** Staging can expose map/GPS controls without a verified working provider configuration, producing a visible but non-functional booking location path.
- **Required correction:** Keep the switch OFF until provider credentials, allowed origins, geocoding, map display and route requests are verified. Then enable only in the approved environment.
- **Acceptance tests:** Map opens, GPS permission is handled, movable pin/search resolves the correct address, denied GPS falls back safely, provider errors never lose typed address data, and no secret is embedded in app assets.
- **Dependencies:** Approved Maps provider credentials, privacy/permission review and Android device E2E.
- **Status:** Open — staging switch is ON despite the recorded missing-credentials description.

### GAP-025 — Safety Center and shareable live-booking link are not complete
- **Type:** Safety feature / privacy workflow gap
- **Severity:** High
- **Affected module:** Customer Safety Center, Partner safety, live location sharing, emergency escalation
- **Evidence/source:** Staging has `taskbuddy-booking-live-location` v3 ACTIVE and the `booking_live_locations`/`booking_location_sessions` tables, but `live_location_tracking=false`. Production has no corresponding live-location Edge Function or those two tables; the feature switch is also false. Customer, Partner and Admin app screens contain no Safety Center/SOS/live-share UI. The staging function authorizes only the booking Customer and currently assigned Partner; it does not provide an external share-token link. No dedicated SOS/emergency-contact tables or safety evidence intake workflow were found.
- **Observed impact:** The approved shareable live-location link, SOS fan-out to emergency contacts and TaskBuddy Emergency Support/Admin, and dedicated safety complaint/evidence workflow are not available.
- **Required correction:** Complete participant consent, live session start/stop, revocation, privacy-safe external share token, booking-completion auto-stop, emergency contacts, SOS routing and private evidence intake with audit. Do not imply police/ambulance dispatch.
- **Acceptance tests:** Only active-booking participants can start tracking; external link grants only the intended privacy-limited view; link stops/revokes on completion/cancellation; SOS sends booking ID/location to configured contacts and TaskBuddy Admin; unauthorized access and expired links fail closed.
- **Dependencies:** Safety policy parameters, secure location storage, notification delivery and device/location permission tests.
- **Status:** Open — live-location feature is OFF and the external share/SOS workflows are absent.

### GAP-026 — Production still has excess table privileges removed in staging
- **Type:** Database security / least-privilege gap
- **Severity:** High
- **Affected module:** Supabase public schema grants and RLS boundary
- **Evidence/source:** 16 December 2026 read-only grants audit found `anon` and `authenticated` each hold TRUNCATE, REFERENCES and TRIGGER grants across the same 18 production public tables. Staging has the `revoke_extra_public_table_privileges` migration recorded and no such TRUNCATE/REFERENCES/TRIGGER grants. The production migration history does not contain that exact migration name.
- **Observed impact:** Production client roles retain unnecessary table-level privileges that violate least privilege; RLS does not govern TRUNCATE.
- **Required correction:** Review the intended grants table-by-table, reconcile migration versions/history, then apply a reviewed least-privilege migration to production only after explicit approval. Do not blindly replay the staging migration or assume matching names imply matching versions.
- **Acceptance tests:** No unintended TRUNCATE/REFERENCES/TRIGGER grants remain for anon/authenticated/PUBLIC; intended SELECT/INSERT/UPDATE/DELETE behavior still passes positive/negative role tests; migration history and live schema are reconciled.
- **Dependencies:** Migration version reconciliation, table ownership/grant review, production change approval and role-isolation tests.
- **Status:** Open — excess grants are verified in production; no production grant change has been performed.

### GAP-027 — Scanner Control is deployed to production but targets the feature branch and is absent from staging
- **Type:** Scanner orchestration / environment drift
- **Severity:** High
- **Affected module:** Founder/Admin Scanner Control Center, Meta-Scanner, GitHub Actions dispatch
- **Evidence/source:** Production `taskbuddy-scanner-control` is ACTIVE v8 and its deployed source matches the branch source. The function hard-codes GitHub ref `rules-alignment-implementation`; that branch is currently three commits behind `main`. The staging project used by debug APKs does not have `taskbuddy-scanner-control`. Availability/permissions of `TASKBUDDY_GITHUB_ACTIONS_TOKEN` were not independently verified.
- **Observed impact:** Production scanner control operates against a feature branch rather than the current mainline, while the staging Admin app calls an Edge Function that is absent. Scanner status therefore cannot be treated as a verified production-wide Meta-Scanner.
- **Required correction:** Define an approved target-branch policy, reconcile the branch with main, deploy the matching control function to the intended environment, verify least-privilege GitHub permissions and add durable control audit. Do not accept arbitrary branch/workflow/run IDs.
- **Acceptance tests:** Founder and authorized Scanner Operations role can run allow-listed scans; unauthorized roles are denied; target ref is the approved branch; Run All reports each workflow distinctly; secret is never exposed; audit records every control action; staging Admin scanner calls succeed.
- **Dependencies:** Branch reconciliation, GitHub token/permission verification, staging deployment approval and positive/negative scanner tests.
- **Status:** Open — production function is branch-pinned and staging function is missing.

### GAP-028 — Pickup & Drop cycle eligibility is incorrectly transcribed in later documentation
- **Type:** Rule provenance / traceability discrepancy
- **Severity:** High
- **Affected module:** Partner eligibility, Pickup & Drop, Master Rule Register and traceability
- **Evidence/source:** Retrieved user decisions dated 5 December 2026 explicitly allow a cycle or two-wheeler and exclude three-/four-wheelers; the 12 December clarification accepts RC verification only. The live database acceptance trigger allows `cycle` or `two_wheeler`, requires verified RC only for a two-wheeler, and does not apply this rule to Home Shifting. However, amendment section AG and traceability row MB-TRAINING-01 incorrectly state that cycle alone is ineligible.
- **Observed impact:** The Rule Book and traceability report contradict the user's confirmed rule and could cause an unnecessary database/UI restriction.
- **Required correction:** Append a superseding Rule Book clarification and correct the traceability row. Preserve the earlier incorrect wording as historical provenance, but mark it superseded. Do not change the live DB vehicle rule.
- **Acceptance tests:** Cycle without RC is eligible; two-wheeler requires verified RC; three-/four-wheeler is rejected; Home Shifting remains outside this restriction.
- **Dependencies:** Append-only Rule Book correction, traceability update and regression test evidence.
- **Status:** Open — authoritative user decision and live DB agree; documentation correction and regression verification are pending.

### GAP-029 — Customer/Partner authentication mode has unresolved approval provenance
- **Type:** Authentication policy / governance conflict
- **Severity:** Critical
- **Affected module:** Customer signup/login, Partner signup/login, Auth Edge Functions and release approval
- **Evidence/source:** The repository amendment records Partner OTP-only login and the branch implements OTP-only Customer/Partner login. The user's previously recorded preference is email/password plus mobile OTP for Customer and Partner, with Google sign-in excluded. The accessible repository evidence does not establish the approval that superseded that preference.
- **Observed impact:** The branch may implement an unapproved authentication policy. Production Auth Edge Functions still reflect a password-based account-creation contract, while the branch uses a passwordless client flow.
- **Required correction:** Keep the policy Unreconciled until authoritative approval provenance is recovered. Do not mark OTP-only as Final, merge the auth change or deploy it to production based solely on the amendment text.
- **Acceptance tests:** After policy resolution, both apps pass signup/login/recovery/session tests; Google sign-in remains disabled; email verification and mobile OTP behavior match the approved rule; no stale password or OTP routes remain.
- **Dependencies:** Original approval evidence, Master Rule Register correction, matching client/backend contracts and authenticated E2E.
- **Status:** Open — policy provenance is unresolved; no auth policy promotion or production deployment has been performed.

### GAP-030 — Customer mobile-number change backend is not connected to the Customer UI
- **Type:** Feature integration gap
- **Severity:** High
- **Affected module:** Customer Profile, mobile-number change, OTP verification
- **Evidence/source:** Staging has active `taskbuddy-customer-mobile-change` v4 and its OTP function supports old/new mobile verification actions. The audited Customer profile workspace contains no mobile-change UI or invocation of this function; the traceability audit also records the missing Customer mobile-change workflow.
- **Observed impact:** Customers cannot complete the approved secure mobile-number change flow through the app despite backend function availability.
- **Required correction:** Add a profile flow that verifies the current and new mobile numbers, retains the old verified number as primary until both checks succeed, then commits the new number and refreshes the Auth session.
- **Acceptance tests:** Old OTP required; new OTP required; mismatched/expired/replayed OTP rejected; old phone remains primary until success; profile and Auth remain consistent; unauthorized users cannot change another account's number.
- **Dependencies:** Customer profile UI, OTP provider E2E, session-refresh tests and account recovery regression.
- **Status:** Open — backend function exists in staging but Customer UI is not wired to it.

### GAP-031 — Private Founder/Admin website delivery and Access verification are not represented consistently
- **Type:** Product delivery / access verification gap
- **Severity:** High
- **Affected module:** Founder/Admin website, Cloudflare Pages, Cloudflare Access and connection documentation
- **Evidence/source:** The approved delivery decision and Cloudflare delivery plan include a private Founder/Admin website behind Cloudflare Access; Customer/Partner public websites are explicitly out of scope. The connection map has been corrected. However, production and staging `taskbuddy_feature_controls` currently report `customer_website=true` and `partner_website=true` (and `admin_website=true`). This audit did not verify actual Customer/Partner Pages deployments, the Admin Pages hostname, signed-out default-deny behavior or Cloudflare Access policy.
- **Observed impact:** The delivery map understates the approved four deliverables and there is no current evidence that the private Admin website is deployed and protected as required.
- **Required correction:** Keep the connection map at three Android apps plus the private Founder/Admin website; Customer/Partner public websites remain excluded. Reconcile or disable the `customer_website`/`partner_website` switches so they cannot imply or enable public web delivery. Verify the private Pages project and Cloudflare Access default-deny before sharing or releasing the Admin website. Do not deploy without explicit approval.
- **Acceptance tests:** Signed-out/incognito visitors are blocked before Admin assets load; only Founder/authorized identities pass Access and Supabase role checks; website and Admin Android app share the same backend/modules/permissions; no service-role key is present in assets.
- **Dependencies:** Cloudflare dashboard access, Pages project/hostname verification, Access policy review and explicit release approval.
- **Status:** Open — scope documentation is inconsistent and private website Access has not been independently verified.



### GAP-032 — Rule 197 AI-first training content status lacks full wording approval provenance
- **Type:** Historical Rule ID / approval provenance conflict
- **Severity:** High
- **Affected module:** Partner training content, AI-first training generation, Master Rule Register and release traceability
- **Evidence/source:** The 14 December 2026 conversation records the user's direction that AI should handle Partner training content and that real Partners/people should not be required to produce it. The detailed revised Rule 197 wording (AI scripts, voice-over, avatars, demonstrations and independent validation) was proposed by the assistant; retrieved conversation context does not show explicit user confirmation of the complete wording. Existing amendment section AG labels Rule 197 Pending, while later assistant-generated summaries label it Confirmed. Rule 186 is separately Confirmed and governs genuine, necessary, work-related training questions.
- **Observed impact:** The Rule 197 status can be overstated as Confirmed, or the user-approved AI-first direction can be lost, leading to implementation of unapproved detail or omission of an approved constraint.
- **Required correction:** Preserve AI-first training content as a user constraint. Keep the complete Rule 197 wording/status Unreconciled until explicit approval provenance and historical Rule ID mapping are recovered. Do not promote Rule 197 to Final or implement unapproved detail. Keep Rule 186 separate.
- **Acceptance tests:** Rule Book, Master Rule Register and traceability all show the same Unreconciled status; AI-first direction remains recorded; no unapproved content-generation specification is marked Final; Rule 186 remains Confirmed.
- **Dependencies:** Historical conversation/source reconciliation and explicit approval of the full Rule 197 wording.
- **Status:** Open — AI-first direction is evidenced, but full Rule 197 wording approval is not.




### GAP-033 — Staging has no active booking catalog or Partner coverage; production has no Partner profiles
- **Type:** Booking readiness / operational coverage gap
- **Severity:** Critical
- **Affected module:** Customer booking, service-area controls, Partner matching, launch readiness
- **Evidence/source:** 16 December 2026 read-only database/source audit. Staging has `booking_control_settings.global_enabled=false`, 0 service areas, 0 active service categories, 0 enabled booking-area controls, 0 Partner profiles and 0 Partner service-area/category mappings. Production has `booking_requests=true` and `booking_control_settings.global_enabled=true`, 1 active service area (Patna), 8 active service categories, 1 enabled area control and 2 area-service controls; Patna/Hospital Assistance is enabled. Production has 0 Partner profiles and 0 Partner service-area/category mappings. Customer `loadCustomerCatalogData` filters only by active category/area/service controls and does not query Partner coverage. The booking INSERT RLS policy and `enforce_taskbuddy_booking_controls` trigger validate customer ownership, active category/area, global/area/service switches and daily limits, but do not require eligible Partner coverage before accepting a booking.
- **Observed impact:** Staging cannot create a booking because global booking is disabled and it has no active area/service catalog. Production Customer UI can display and submit the enabled Hospital Assistance booking in Patna even though there are no Partner profiles or mappings; the database accepts the request without any Partner candidate, leaving it unassignable.
- **Required correction:** Keep production global booking paused until the Founder-approved Partner coverage condition is satisfied; zero eligible Partners must always block booking. This is a launch gate, not a request to invent a numeric threshold. Add a server-side coverage check to booking creation and make the Customer UI reflect the same authoritative result. Prepare isolated, explicitly identified staging test fixtures for an approved area/service and authorized test Partner. Complete approved Partner recruitment, mandatory KYC, training, activation and service/area mapping before enabling real bookings. Any change to live booking switches requires separate explicit approval.
- **Acceptance tests:** With zero eligible Partner coverage, production booking insert is rejected/paused before a booking is accepted; Customer UI does not present the service as bookable; no charge or dangling matching record is created. Coverage below the later-approved threshold remains blocked. Staging Customer can create a test booking only after approved staging area/service controls and an authorized test Partner mapping exist; dispatch selects only mapped verified eligible Partners; uncovered services/areas reject booking safely.
- **Dependencies:** Partner KYC, training gate, service workflow configuration, area/service approval and recruitment.
- **Status:** Open — staging has no booking coverage data and production has no Partner profiles or mappings.

### GAP-034 — Service-specific workflow configuration is empty for every service category
- **Type:** Service workflow / product implementation gap
- **Severity:** High
- **Affected module:** Customer booking forms, Partner job instructions, Founder/Admin service controls and server-side validation
- **Evidence/source:** The service workflow architecture document describes only a versioned configuration foundation, not activated service-specific workflows. Production has eight active service categories, each with `workflow_version=1` and `workflow_config={}`; staging has the same eight categories in Draft with empty workflow configs. No service-specific form schema is active.
- **Observed impact:** Service categories may appear in the catalog, but the Customer/Partner/Admin experience does not yet provide the approved service-specific fields, evidence requirements, instructions, eligibility and stage transitions as a complete workflow.
- **Required correction:** Map only already-approved service-scope rules into versioned service workflow configurations. Keep unapproved field lists, pricing, documents and operational steps Pending. Render and validate the same configuration across Customer, Partner and Admin; enforce it again on the server.
- **Acceptance tests:** Each approved service config validates against a schema; Customer form renders only approved fields; Partner receives matching instructions; server rejects missing/invalid fields; booking captures immutable workflow version/snapshot; existing bookings retain their original snapshot.
- **Dependencies:** Service-by-service rule approval, shared form components, backend validation and service E2E.
- **Status:** Open — workflow configuration foundation exists but all eight service configs are empty.

### GAP-035 — Customer Rewards/Referral and Partner incentive/leaderboard modules are absent
- **Type:** Business feature / financial ledger gap
- **Severity:** High
- **Affected module:** Customer Rewards, Membership, Referral, Campaigns, Partner incentives, Leaderboards and Founder/Admin controls
- **Evidence/source:** The 16 December 2026 public-schema audit found no dedicated points, rewards, referral, membership, leaderboard, rating or review tables in production or staging. The traceability audit records all 19 Customer Rewards/Referral/Membership/Campaign clauses and all 15 Partner Rewards/Leaderboard clauses as not end-to-end implemented. The approved 15-day points expiry and first-qualifying-booking referral split are policy only; conversion value, redemption cap, membership thresholds and several campaign parameters remain Pending.
- **Observed impact:** No Customer points, membership qualification, referral attribution, Partner incentives, leaderboard ranking or reward Admin controls are operational. The generic finance ledger does not prove reward-fund segregation.
- **Required correction:** Implement separate deterministic ledgers and Admin controls only from approved rules. Keep points out of Partner payout/GST/tax funds; referral applies only to the first qualifying booking and actual net profit; preserve all Pending conversion, cap, tier and campaign values as unset. SAARTHI remains optional and must not be required for core processing.
- **Acceptance tests:** Eligible completed booking credits once; each credit expires 15 days after its own timestamp; refund/cancellation reversals are idempotent; referral pays once after first qualifying booking at the approved 0.5%/0.5% split of actual net profit; no later-booking rewards; Partner payout/tax funds cannot be used; Admin changes are permissioned and audited.
- **Dependencies:** Pending conversion/cap/settlement and tier parameters, financial unit-economics validation, reward ledgers and audit RPCs.
- **Status:** Open — reward/referral/leaderboard subsystems and their dedicated data structures are absent.

### GAP-036 — AI-first Partner recruitment direction has no operational module
- **Type:** Growth automation / Partner recruitment gap
- **Severity:** High
- **Affected module:** Founder/Admin recruitment intelligence, AI-assisted outreach, Partner application pipeline and area readiness
- **Evidence/source:** Rule 201 is recorded as a confirmed Partner Recruitment clarification, and the user approved an AI-based recruitment direction. The exact complete Rule 201 wording and granular filters/thresholds remain unrecovered or deferred. The current feature index and audited schema contain no recruitment intelligence, prospect, outreach, invitation or follow-up module.
- **Observed impact:** AI-assisted identification of Partner supply gaps, outreach, application tracking and recruitment progress are not operational. Area expansion remains dependent on manual work and unverified Partner supply.
- **Required correction:** Preserve the high-level AI recruitment direction without inventing recruitment filters or thresholds. Recover the exact Rule 201 wording and approve the workflow before activation. Keep application, KYC, eligibility, training, assessment and activation as distinct controlled stages; AI recommendations must not auto-approve or activate a Partner.
- **Acceptance tests:** AI identifies an approved area/service supply gap using authorized data; outreach is consent-aware and auditable; applications move through explicit stages; KYC/training/assessment gates cannot be bypassed; no unapproved filter or threshold is used; Founder can pause and review the pipeline.
- **Dependencies:** Rule 201 source reconciliation, approved outreach channels/consent, Partner KYC, training and Founder approval.
- **Status:** Open — high-level AI recruitment direction is recorded, but the module and exact operational specification are not available.



### GAP-037 — Master Meta-Scanner Run All does not execute every registered scanner
- **Type:** Scanner orchestration / coverage gap
- **Severity:** High
- **Affected module:** Master Meta-Scanner, Scanner Registry, Founder/Admin Scanner Control Center
- **Evidence/source:** Latest Extended Quality Gates run `49726830957` on 16 December 2026. The local Meta-Scanner summary reports `executed=6`, `passed=6`, `failed=0`, `skipped=0`, `external=5`, `unavailable=5`. The six local scanners pass, but the five external and five unavailable scanners are not executed by that local Run All.
- **Observed impact:** Run All currently means all implemented local scanners, not every scanner in the registry. External monitoring, device E2E, full load/stress, production Storage quarantine and other planned integrations remain unavailable or gated.
- **Required correction:** Preserve the distinction between Passed, External, Planned and Unavailable. Complete the missing runner integrations and independent schedules/alerts. The UI must never display a full-system success when registered scanners remain external, unavailable or skipped.
- **Acceptance tests:** Run All enumerates every registered scanner; each receives a terminal status and reason; configured external scanners execute; unconfigured scanners show explicit blockers; summary distinguishes local pass from full registry coverage; manual single-scanner execution is available only for supported entries.
- **Dependencies:** Scanner-specific secrets, approved external endpoints, device E2E suite, load-test target/approval, Storage quarantine worker and alternate alert route.
- **Status:** Open — six local scanners pass, but five external and five unavailable scanners remain unexecuted.

### GAP-038 — Speed Booster is a static profiler, not an app runtime optimizer
- **Type:** Performance optimization / evidence gap
- **Severity:** Medium
- **Affected module:** Customer, Partner and Founder/Admin app performance
- **Evidence/source:** `scripts/taskbuddy-speed-booster.mjs` explicitly performs read-only HTML/JS/CSS size and duplicate-asset analysis. Its own limitations state that it does not measure Android device startup, network waterfall, CPU, memory, API latency or interactions, and it never modifies app code.
- **Observed impact:** A passing Speed Booster scan proves only that configured static payload budgets were not exceeded; it does not prove that apps became faster or meet runtime performance targets.
- **Required correction:** Keep the static profiler read-only. Add reproducible Android device/emulator baselines for cold/warm startup, screen transitions, memory, CPU, network and API latency. Apply only reviewed optimizations and compare before/after measurements.
- **Acceptance tests:** Capture repeatable baseline and post-change metrics on supported devices; no regression in auth, booking, notifications, offline recovery or navigation; report median and tail latency with test conditions.
- **Dependencies:** Instrumented device suite, deterministic test accounts/data, staging backend and approved performance budgets.
- **Status:** Open — static analysis is implemented; device/runtime measurement and actual optimization evidence are not.

### GAP-039 — Uploaded-file malware scanning is not connected to Supabase Storage lifecycle
- **Type:** File security / quarantine lifecycle gap
- **Severity:** High
- **Affected module:** Customer/Partner/Admin photo, video, voice and document uploads; Supabase Storage
- **Evidence/source:** `scripts/taskbuddy-upload-malware-quarantine-scan.mjs` scans only a private local directory supplied through `TASKBUDDY_QUARANTINE_SCAN_DIR`. It does not promote, reject or modify uploaded objects. The scanner registry explicitly marks production Storage quarantine, audited promotion/rejection lifecycle and worker as pending.
- **Observed impact:** A successful local ClamAV scan does not prove that files uploaded through Customer, Partner or Admin apps are quarantined and scanned before use or download.
- **Required correction:** Implement a private quarantine bucket and server-side lifecycle: upload -> quarantine -> scan -> clean/rejected state -> audited promotion or deletion. Prevent unscanned objects from being served or used in KYC/support/booking workflows.
- **Acceptance tests:** Clean file is promoted once; infected/unsupported/oversized file remains quarantined or rejected; scanner timeout fails closed; duplicate events are idempotent; unauthorized users cannot read quarantine objects; every decision has an audit record.
- **Dependencies:** Supabase Storage policies, ClamAV worker/runtime, file-size/type limits, service-role isolation and audit lifecycle.
- **Status:** Open — local directory scanner exists; production Storage quarantine integration is not implemented or verified.

### GAP-040 — Watchtower monitors workflow recency, not live TaskBuddy service health
- **Type:** Observability / independent monitoring gap
- **Severity:** Medium
- **Affected module:** Customer/Partner/Admin availability, Auth, booking, dispatch, OTP and notification endpoints
- **Evidence/source:** Scanner Registry defines Watchtower as a scheduled job inside `security.yml` that checks recent quality/security workflow runs. It shares the security workflow failure domain and does not probe live app/API health or deployment heartbeat.
- **Observed impact:** Green CI and a recent workflow run can coexist with an unavailable production app, broken login, failed booking or stale Edge Function.
- **Required correction:** Add independent, read-only health probes and heartbeat freshness for approved production/staging endpoints, with an alternate alert route and deduplicated incidents. Never perform booking/payment writes from health checks.
- **Acceptance tests:** Detect unavailable endpoint, invalid auth configuration, stale deployment and OTP/dispatch health failure; distinguish CI outage from app outage; alert once per incident and recover cleanly.
- **Dependencies:** Approved endpoint allowlist, independent scheduler/monitoring provider, safe probe credentials and alternate alert destination.
- **Status:** Open — current Watchtower is workflow-health monitoring only.



### GAP-041 — Partner Cash Credit Limit has initial provisioning and manual Admin control, but no automatic increase engine
- **Type:** Financial engine / risk-scoring gap
- **Severity:** High
- **Affected module:** Partner Cash Credit Limit, cash collections/refills, Central Financial Engine and Founder/Admin finance controls
- **Evidence/source:** Staging contains `provision_partner_cash_limit()`, which creates a verified Partner's initial limit at 150000 paise (₹1,500), plus enforcement guards, refill/obligation functions and manual `taskbuddy_admin_set_partner_cash_limit()`. No automatic recalculation/scoring function or scheduled engine was found in staging or production; the production project has no matching cash-limit functions in the inspected function inventory.
- **Observed impact:** The initial ₹1,500 limit and manual Admin adjustment exist in staging, but the approved gradual automatic limit-increase assessment is not implemented. Production does not yet have the same cash-limit backend.
- **Required correction:** Implement the Central Financial Engine's gradual limit review using the approved combined inputs: work volume, continuity, assigned/accepted/in-progress/completed/pending trends, workload, reliability, verified complaints/cancellations/no-shows, cash collections, TaskBuddy dues, verified refills/outstanding obligations and risk indicators. Keep thresholds, weights, increase steps and review cadence Pending until explicitly approved. Partner must not edit the limit; never deduct from Partner earnings or create cash payouts.
- **Acceptance tests:** Verified Partner receives ₹1,500 initial limit; automatic increases occur only after approved policy conditions and are capped/audited; missing/negative risk signals block increases; manual Admin override requires permission/reason/audit; cash outstanding and refills reconcile; Partner cannot change the limit; no earnings deduction or cash payout is created.
- **Dependencies:** Central financial metrics, approved thresholds/weights/cadence, risk inputs, production migration/function deployment and finance E2E.
- **Status:** Open — initial/manual cash-limit controls exist in staging; automatic engine and production parity are absent.



### GAP-042 — Customer address structure is incomplete in UI and differs between environments
- **Type:** Customer profile / address data contract gap
- **Severity:** High
- **Affected module:** Customer Profile, saved addresses, booking location and Supabase schema parity
- **Evidence/source:** Customer profile UI exposes only label, free-text address, postal code, city, state and landmark. Staging `customer_addresses` has additional `apartment_building`, `flat_house_number`, `floor`, `block_tower`, `street_road` and `additional_instructions` columns, but the audited UI does not collect/use them. Production `customer_addresses` lacks those additional columns entirely. Both environments retain latitude/longitude columns.
- **Observed impact:** The approved address structure cannot be captured consistently; data shape differs between staging and production, and Customers may be forced to compress apartment/building, flat, floor, block/tower and street details into one free-text field.
- **Required correction:** Align the production/staging schema through reviewed migrations and expose the approved optional structured fields in the Customer address form and booking-time location flow. Preserve one or more addresses only as already approved; do not require multiple saved addresses. GPS/search/map pin remains separately gated by verified Maps provider credentials.
- **Acceptance tests:** Create/update an address with optional Home/Work/Other label, apartment/building, flat/house, floor, block/tower, street/road, area/locality, landmark and instructions; verify round-trip in both environments; null optional fields remain valid; map pin coordinates are preserved; booking uses the selected address snapshot.
- **Dependencies:** Schema migration reconciliation, Customer UI form, Maps provider verification and address/booking E2E.
- **Status:** Open — staging has extra columns not present in production and the Customer UI does not expose the full approved structure.



### GAP-043 — Verified Partner identity is not synchronized into a locked Partner profile
- **Type:** KYC data integrity / profile source-of-truth gap
- **Severity:** High
- **Affected module:** Partner KYC, Partner profile, Admin identity review and eligibility
- **Evidence/source:** Both environments have `partner_identity_verifications` with `verified_name`, `verified_date_of_birth` and `verified_address`; `partner_kyc_submissions` stores `legal_name`, `date_of_birth` and `residential_address`. `partner_profiles` has `display_name` and `date_of_birth` but no legal-name or address fields. Production `taskbuddy-kyc-rc-verify` v11 inserts identity-verification records but does not update `partner_profiles`. Partner UI loads only identity status/masked identifier and does not auto-fill or display verified name/DOB/address as locked fields; profile editor allows display name/city/state edits.
- **Observed impact:** The KYC-verified legal name, DOB and address are not reliably represented as the Partner profile's immutable source-of-truth fields. A verified identity record can exist separately without the approved profile synchronization/lock behavior.
- **Required correction:** Implement a server-controlled, audited synchronization from verified KYC data to dedicated immutable legal identity/address profile fields. Display those fields read-only to Partner. Keep any separately approved public/display name distinct from legal name. Partner-side update APIs must reject edits to verified legal identity/DOB/address; Admin corrections require reason and audit.
- **Acceptance tests:** Successful verification populates legal name/DOB/address exactly once; Partner UI shows read-only values; direct REST/RPC attempts to change them fail; provider rejection/timeout does not populate or unlock fields; Admin correction is permissioned and audited; booking/KYC uses the verified source.
- **Dependencies:** Mandatory KYC activation gate, approved provider flow, schema parity migration, Admin review process and role-negative tests.
- **Status:** Open — verified identity records are stored separately; profile synchronization and immutable display are absent.



### GAP-044 — In-app notifications exist, but push/background delivery is disabled
- **Type:** Cross-app notification delivery gap
- **Severity:** High
- **Affected module:** Customer, Partner and Founder/Admin notifications; booking, safety, support and Admin alerts
- **Evidence/source:** All three apps contain an in-app notification center backed by `taskbuddy_notifications`, Supabase Realtime INSERT/UPDATE subscriptions and a 30-second refresh poll. Both production and staging have `notification_in_app=true` and `push_notifications=false`. No active push-dispatch Edge Function or verified device-token delivery path was found in the inspected function inventory.
- **Observed impact:** Notifications can appear while an app is open or after its polling refresh, but reliable background/killed-app push delivery is not operational. The user-requested strong cross-app notification behavior is therefore incomplete.
- **Required correction:** Keep in-app Realtime/polling as the baseline and implement an approved push-token registration/rotation path, server-side push dispatcher, retry/deduplication and role-specific deep links. Do not expose sensitive booking/KYC details on lock screens.
- **Acceptance tests:** Foreground Realtime delivery; background and killed-app push; duplicate suppression; token rotation/logout revocation; retry and dead-letter behavior; correct role/booking deep-link; quiet hours/preferences where approved; privacy-safe lock-screen payload.
- **Dependencies:** Approved FCM configuration, token lifecycle schema, push dispatcher, notification policy and Android device E2E.
- **Status:** Open — in-app notification center is present; push switch is OFF and background delivery is not verified.



### GAP-045 — SAARTHI is gated OFF; voice/image/PDF capability is not fully available across environments
- **Type:** Optional AI assistant / multimodal integration gap
- **Severity:** Medium
- **Affected module:** Customer SAARTHI, Partner SAARTHI, Founder/Admin SAARTHI, file uploads and AI provider integration
- **Evidence/source:** SAARTHI feature switches are OFF in production and staging. Production `saarthi-chat` v16 returns HTTP 503 when `OPENAI_API_KEY` is not configured and also respects Founder Admin feature switches. Staging does not have the `saarthi-chat` function. The three app widgets provide browser speech-to-text voice typing and text-to-speech read-aloud; the Edge Function accepts images and PDFs, but no audio-file upload/transcription path was found.
- **Observed impact:** SAARTHI is not operational in either environment. Image/PDF support exists in production source but cannot be used while the feature/provider is unavailable; voice typing is browser-dependent and is not the same as uploading a recorded voice message.
- **Required correction:** Keep SAARTHI optional and keep core booking/auth/payment/support workflows independent of AI. After provider cost/quality approval, configure a secure provider key, deploy the same reviewed function to staging and production, and implement the approved voice/image/PDF upload path through the quarantine lifecycle. Do not expose provider keys to app clients.
- **Acceptance tests:** Customer, Partner and Founder/Admin each send text, image, PDF and recorded voice; provider-off state fails gracefully; file type/size/quarantine checks apply; role-specific data access is enforced; rate/cost limits and audit work; AI output cannot execute privileged actions without the normal approval flow.
- **Dependencies:** Provider selection and credentials, staging function deployment, file quarantine, multimodal limits, role-specific prompts and privacy/security tests.
- **Status:** Open — SAARTHI is disabled; provider key is missing in production and the function is absent from staging.



### GAP-046 — Booking participant update guard does not explicitly protect every mutable column
- **Type:** Database authorization / booking data integrity
- **Severity:** High
- **Affected module:** Customer/Partner booking updates, booking identifiers, service form data and audit integrity
- **Evidence/source:** Production and staging both grant `authenticated` UPDATE on all `bookings` columns and have broad row-level Customer/Partner UPDATE policies. Both environments attach and enable `guard_booking_participant_updates`, which correctly restricts many ownership, pricing, payment, address, quote and status fields. Separate triggers protect required skill, OTP transitions and workflow version/config snapshots. However, the participant guard does not explicitly compare `id`, `booking_number`, `created_at` or `service_form_data`; the workflow snapshot trigger does not protect `service_form_data`. No separate booking trigger was found that protects those fields.
- **Observed impact:** The main status/financial fields have server-side guards, so this is not unrestricted row access. However, participant UPDATE requests may still be able to alter unguarded booking metadata or structured service-form data, subject to database constraints. No write exploit test was performed.
- **Required correction:** Make participant updates default-deny by comparing the full row and allowing only a minimal explicit field allowlist for each action. Prefer column-level UPDATE grants or server-side RPCs for quote approval, cancellation and Partner status transitions. Explicitly protect primary key, booking number, created/updated timestamps, service form data and every future booking column.
- **Acceptance tests:** Customer and Partner direct REST updates to each forbidden column fail; approved quote approval/cancellation/status transitions still pass; Partner cannot modify price/payment/ownership/scope; OTP requirements remain enforced; Admin/service-role workflows continue; schema additions default to protected until allowlisted.
- **Dependencies:** Reviewed RLS/column-grant migration, trigger/RPC hardening, booking API contract and positive/negative role tests.
- **Status:** Open — static trigger review found unguarded participant-update fields; no write exploit test or live change was performed.



### GAP-047 — Partner can directly update date_of_birth despite the KYC-locked profile rule
- **Type:** Partner identity integrity / authorization gap
- **Severity:** High
- **Affected module:** Partner profile, KYC verified date of birth, profile UPDATE grants and RLS
- **Evidence/source:** Production and staging both grant authenticated UPDATE on `partner_profiles.date_of_birth`. The Partner UPDATE RLS policy checks owner, Partner role and feature switches, but does not restrict the DOB column. The enabled `guard_partner_profile_activation_changes` trigger blocks Partner changes to `onboarding_status` and gates display_name/city/state/vehicle/pet/availability, but contains no check preventing `date_of_birth` changes. The Partner UI does not expose a DOB field, but the direct REST column grant remains.
- **Observed impact:** A Partner can attempt to change their DOB through a direct authenticated API request even though KYC-verified DOB must be immutable. No write exploit test was performed.
- **Required correction:** Revoke Partner UPDATE on `date_of_birth` at the column privilege layer and add a server-side immutable-field guard. Only the verified KYC synchronization path may set the field; any authorized Admin correction must require a reason and audit record. Keep legal name/address fields separately protected when added to the profile.
- **Acceptance tests:** Direct REST/RPC DOB updates by Partner fail in both environments; KYC verification sets DOB correctly; repeat verification cannot silently overwrite it; Admin correction requires permission/reason/audit; Customer DOB edit remains unaffected.
- **Dependencies:** KYC profile synchronization, column-grant migration, trigger hardening and negative REST tests.
- **Status:** Open — UPDATE grant and missing DOB guard are verified by static inspection; no write test or live change was performed.



### GAP-048 — Booking-scoped Customer–Partner Work Chat is absent
- **Type:** Booking communication / service coordination gap
- **Severity:** High
- **Affected module:** Customer booking detail, Partner job detail, Founder/Admin oversight and support escalation
- **Evidence/source:** Production and staging public-schema searches found no booking-scoped chat/message table. The Customer and Partner apps expose support-ticket messaging, but the audited booking/job screens contain no booking conversation UI or booking-message API. Support-ticket messages are a separate support workflow and do not provide a live booking work chat.
- **Observed impact:** Customer and assigned Partner cannot communicate in a scoped in-app thread about arrival, access, scope clarification or work progress; the platform cannot reliably retain booking-related communications for Admin review.
- **Required correction:** Implement a booking-scoped message thread for the Customer, currently assigned Partner and authorized Admin roles. Enforce participant access server-side, preserve history across reassignment, prevent unauthorized phone/contact disclosure, and route media through the approved quarantine lifecycle. Do not replace the separate Support Center.
- **Acceptance tests:** Only booking participants and authorized Admin can read/write; previous Partner loses write access after reassignment but history remains auditable; messages are idempotent and timestamped; attachments remain quarantined until clean; completed/cancelled booking retention follows approved policy.
- **Dependencies:** Booking state machine, notification dispatcher, file quarantine, role-based RLS and privacy/retention rules.
- **Status:** Open — no booking-scoped chat schema, API or UI was found.

### GAP-049 — Partner delay, cancellation, no-show and reassignment handling is incomplete
- **Type:** Booking lifecycle / exception handling gap
- **Severity:** High
- **Affected module:** Partner job actions, Customer booking status, Admin dispatch/reassignment and cancellation/refund handling
- **Evidence/source:** Partner app booking actions expose the normal assigned → en-route → in-progress → awaiting-customer-approval workflow only. No Partner-side delay, cancellation, no-show or exception action was found. Customer cancellation is a direct booking update restricted by the database trigger to requested/matching/assigned stages and a reason. The dispatch function currently sends offers to all eligible Partners simultaneously; no sequential reassignment workflow or dedicated no-show/delay state record was found.
- **Observed impact:** Operational exceptions cannot be handled through a complete, role-specific and auditable lifecycle. Admin may need manual status edits, and reassignment after Partner cancellation/no-show is not a deterministic guarded workflow.
- **Required correction:** Implement server-side exception transitions for Partner delay, cancellation, no-show evidence, Customer cancellation and Admin reassignment. Apply approved role/stage rules, reason codes, notification, audit, refund/fee handling and sequential next-Partner selection. Keep time windows, fees and thresholds Pending where not explicitly approved.
- **Acceptance tests:** Invalid role/stage transitions fail; Partner cannot self-complete or cancel outside approved stages; no-show requires the approved evidence/review path; reassignment revokes old Partner actions and resets required OTP stages safely; refunds/fees are idempotent and audited; Customer sees accurate status.
- **Dependencies:** Cancellation policy reconciliation, matching orchestrator, OTP lifecycle, finance/refund engine and booking-scoped chat.
- **Status:** Open — normal workflow transitions exist, but Partner exception actions and deterministic reassignment are absent.



### GAP-050 — Partner activation/suspension is Founder-only; suspected approval bypass disproved
- **Type:** Privileged Admin action / governance verification
- **Severity:** Low
- **Affected module:** Founder/Admin Partner Operations, KYC activation, Partner suspension/deactivation and Founder Approvals
- **Evidence/source:** Re-audit of branch `apps/founder/admin.js` shows activation/suspension buttons are rendered only when `currentAdminRole === "admin"` (Founder/Super Admin). Department Admins receive `taskbuddy_role="department_admin"` from `department-admin-management`, and the Admin module map grants them `partners.read` only. The RLS policy `Admins manage partner profiles` checks `taskbuddy_app_role() = 'admin'`; `taskbuddy_app_role()` returns `department_admin` for Department Admins unless they have an explicit app-role entry, so the policy excludes them. The Founder-only UI gate and RLS gate align.
- **Observed impact:** No Department Admin bypass of Partner activation/suspension was confirmed. The earlier concern that any Department Admin could directly perform these actions was too broad. Separate gaps remain: mandatory KYC can be bypassed when the provider is OFF (GAP-019), training is not enforced (GAP-020), and Admin mutation/audit writes are not consistently atomic (GAP-022).
- **Required correction:** No access-policy change is indicated by this finding. Preserve the Founder-only action gate and add regression tests proving Department Admin direct REST/RPC updates fail. Keep mandatory KYC/training and audit remediation tracked under their own gaps.
- **Acceptance tests:** Department Admin with `partners.read` cannot activate/suspend via UI or direct REST/RPC; Founder can perform the action only after mandatory KYC/training gates; all actions record actor/reason/before/after audit data.
- **Dependencies:** Role metadata contract, RLS regression tests, KYC/training gates and atomic audit implementation.
- **Status:** Resolved — re-audit disproved the suspected Department Admin approval bypass; no live policy change was made.


### GAP-051 — Production Supabase Auth leaked-password protection is disabled
- **Type:** Authentication security configuration
- **Severity:** Medium
- **Affected module:** Customer/Partner password authentication and Founder/Admin account security
- **Evidence/source:** Production Supabase Security Advisor on 16 December 2026 reports `auth_leaked_password_protection` as WARN: leaked-password protection is disabled. The inspected staging Security Advisor did not report this warning. The production app/Auth contract still includes password-based account creation, while branch Customer/Partner Auth mode remains Unreconciled.
- **Observed impact:** If password authentication is used, compromised passwords are not checked against the provider's breached-password dataset. This weakens account protection even if minimum length/complexity checks exist.
- **Required correction:** After the Customer/Partner authentication policy is reconciled, enable Supabase leaked-password protection in production and confirm the corresponding staging setting. Preserve the approved minimum password rules and test the existing OTP/session flows; do not change login mode as part of this setting change.
- **Acceptance tests:** Known compromised password is rejected; strong non-compromised password is accepted; password reset/update path works; OTP login and email verification remain unaffected; no password is logged or exposed.
- **Dependencies:** Auth policy reconciliation, Supabase Auth configuration access and password-reset regression tests.
- **Status:** Open — production advisor confirms the setting is disabled; no Auth configuration change was made.


### GAP-052 — Rule 199 Home Shifting multi-Partner workflow is not implemented
- **Type:** Service-specific workflow / multi-Partner orchestration gap
- **Severity:** High
- **Affected module:** Home Shifting booking, AI workload assessment, Partner assignment, truck/tempo responsibility and Customer approvals
- **Evidence/source:** `docs/product/RULE_REGISTER.md` Rule 199 is Final and requires Customer-arranged/paid truck or tempo, AI workload assessment, multiple Partners as needed, item verification/unloading/room placement, Customer approval for scope/price changes, fixed workload payout and no bike requirement. Current service workflow configurations are empty. `bookings` has a single `partner_user_id`; no booking-to-multiple-Partner assignment table or Home Shifting item/logistics workflow was found. Dispatch assigns one Partner to a booking. SAARTHI/provider is OFF.
- **Observed impact:** The approved Home Shifting workflow cannot capture the required inventory/assessment or coordinate multiple Partners and transport responsibility. A single-Partner dispatch cannot satisfy the multi-Partner rule.
- **Required correction:** Build a Home Shifting-specific workflow and multi-Partner assignment model. Capture photos/video, item list/quantity/condition, floors, lift/stairs and distance; route assessment through the approved AI service; keep truck/tempo procurement/payment with Customer; require Customer approval for scope/price changes; preserve fixed workload payout and no hidden fees. Do not impose bike ownership.
- **Acceptance tests:** Multi-Partner assignment and per-Partner work state; inventory and assessment snapshot; truck/tempo responsibility visible to Customer; scope/price changes require Customer approval; completion and payout reconcile across assigned Partners; no bike requirement; no duplicate assignment or payout.
- **Dependencies:** Service workflow config, multi-Partner schema, AI provider, Customer approval flow, matching/finance and notification/chat modules.
- **Status:** Open — Rule 199 is Final, but no multi-Partner Home Shifting workflow or data model is present.

### GAP-053 — Rule 195 Driving service lacks Customer-owned vehicle and time-based booking workflow
- **Type:** Service-specific eligibility / pricing workflow gap
- **Severity:** High
- **Affected module:** Driving service booking, Customer vehicle details, Partner driving licence verification and quote/pricing
- **Evidence/source:** `docs/product/RULE_REGISTER.md` Rule 195 is Final: Customer supplies the vehicle; Partner supplies driving; approved pricing includes hourly, half-day, full-day and approved extended-hour pricing. Current service workflow configs are empty; the audited Customer booking form has no structured Customer-owned vehicle details or time-block selection. Neither production nor staging service catalog contains a `driving` category slug, so the dispatch branch that checks a verified Partner driving licence is not reachable through the current catalog. It also does not bind the job to a Customer-owned vehicle or match licence class to vehicle class.
- **Observed impact:** Driving work cannot be safely scoped or priced from the Customer booking form, and Partner licence eligibility is not matched to the Customer vehicle class.
- **Required correction:** Add a Driving-specific booking form for Customer-owned vehicle details and approved time blocks; validate Partner licence class against the selected vehicle; do not treat a Partner-owned vehicle as required or substitute it for the Customer's vehicle.
- **Acceptance tests:** Customer must confirm own vehicle and select approved time block; Partner without matching verified licence is excluded; no vehicle ownership requirement is imposed on Partner; pricing/extended-hour changes require Customer approval; receipt and Partner net payout reconcile.
- **Dependencies:** Rule 195 service workflow, licence verification data, pricing engine, Customer approval and booking E2E.
- **Status:** Open — Partner licence check exists, but Customer-owned vehicle and matching/pricing workflow are absent.

### GAP-054 — Service-specific prohibited-scope and responsibility boundaries are not enforced
- **Type:** Service safety / scope-control gap
- **Severity:** High
- **Affected module:** Government Office Assistance, Document/Form Assistance, Hospital Assistance, Cleaning and booking description validation
- **Evidence/source:** Confirmed operating boundaries include: Government Office Assistance excludes bank-related work; Document/Form Assistance excludes legal advice; Hospital Assistance is non-medical; Cleaning is performed by TaskBuddy worker and Customer supplies materials/tools. All eight production service workflow configurations are empty. Customer booking accepts free-text task description and the booking database guard validates active category/area but does not enforce these scope/responsibility exclusions.
- **Observed impact:** A Customer may submit a prohibited or out-of-scope request under an otherwise enabled category; Partner/Admin screens do not have a reliable structured boundary to accept, reject or route it.
- **Required correction:** Add service-specific form fields, clear customer-facing exclusions, server-side validation and Admin review/rejection reasons. Enforce non-medical scope, no bank-related Government Office tasks, no legal advice, and Cleaning worker/material responsibilities. Do not add new prohibited categories or legal/medical advice capabilities.
- **Acceptance tests:** Bank-related Government Office request rejected/rerouted; legal-advice request rejected while basic form assistance remains available; medical treatment requests rejected while non-medical assistance remains available; Cleaning assigns TaskBuddy worker and displays Customer-supplied materials/tools; direct REST/RPC cannot bypass scope checks.
- **Dependencies:** Service workflow configs, catalog copy, server-side validators, Admin review and role-negative tests.
- **Status:** Open — operating boundaries are approved, but service-specific forms and backend scope enforcement are absent.


### GAP-055 — Pet Care opt-in guard is disconnected from the active service catalog
- **Type:** Service eligibility / Partner opt-in gap
- **Severity:** Medium
- **Affected module:** Pet Care catalog, Partner profile opt-in and booking dispatch
- **Evidence/source:** `partner_profiles.pet_care_opt_in` exists and dispatch source contains a `pet-care` eligibility check. However, neither production nor staging `service_categories` contains a `pet-care` slug, and all eight current service categories have `requires_partner_opt_in=false`. The Pet Care-specific dispatch check is therefore not reachable through the current catalog.
- **Observed impact:** The approved opt-in-only Pet Care service is not available as a distinct configured service; if later mapped under a generic category without a workflow flag, non-opted-in Partners could be considered.
- **Required correction:** Add the approved Pet Care service/subservice configuration and connect it to `requires_partner_opt_in` plus server-side Partner eligibility. Keep the service unavailable if no eligible opted-in Partner exists. Do not expose it as a general Home Services job.
- **Acceptance tests:** Only opted-in Partners receive Pet Care offers; non-opted-in Partner direct acceptance fails; opt-in changes are audited; no eligible opted-in Partner means no assignment; Pet Care-specific safety/workflow fields are enforced.
- **Dependencies:** Service catalog/subcategory model, Partner profile opt-in, service workflow config and matching E2E.
- **Status:** Open — Partner opt-in field and dispatch condition exist, but the active catalog has no Pet Care service slug or opt-in flag.


### GAP-056 — Customer mobile-number change is not available in the profile UI or production backend
- **Type:** Customer account security / profile lifecycle gap
- **Severity:** Medium
- **Affected module:** Customer Profile, Auth phone identity, OTP verification and account recovery
- **Evidence/source:** Customer profile UI provides an email-change flow using Supabase email verification but exposes no mobile-number change action. Staging has `taskbuddy-customer-mobile-change` v4 ACTIVE; production Edge Function inventory does not contain that function. Customer phone is held in Auth rather than a `customer_profiles` column.
- **Observed impact:** A Customer cannot use the approved in-app phone-change journey. A staging-only backend function is not enough, and production lacks parity.
- **Required correction:** Add a Customer profile phone-change screen that uses the approved OTP verification policy, updates Auth phone only after verification, records an audit event and preserves current sessions safely. Deploy the reviewed function to production only after approval. Do not expose direct phone mutation from the client. The current staging function requires both old and new OTPs within 30 minutes; that additional dual-verification/window detail is not separately established by the user rule and must remain Pending until approved.
- **Acceptance tests:** OTP verification per the approved policy passes; wrong/expired/used OTP fails; Auth phone changes only after required verification; email verification remains independent; existing booking ownership/session handling remains correct; direct client phone mutation is rejected. Do not require both old/new OTPs or a 30-minute window unless approved.
- **Dependencies:** Auth contract reconciliation, mobile-change Edge Function production deployment, Customer profile UI and OTP E2E.
- **Status:** Open — staging function exists, but Customer UI and production function are absent.


### GAP-057 — Customer profile email-change verification does not use the native app deep link
- **Type:** Customer Auth callback / email verification UX gap
- **Severity:** Medium
- **Affected module:** Customer Profile email change, native Android deep link and verification success handling
- **Evidence/source:** Customer signup/resend flow detects the native app and uses `taskbuddy://auth/callback` as `customerEmailRedirect`. The separate profile module `customer-workspace.js` calls `supabase.auth.updateUser({email: next}, {emailRedirectTo: window.location.origin + window.location.pathname})` unconditionally. It does not reuse the native deep-link target.
- **Observed impact:** A native Customer changing email may be redirected to the web origin rather than returning to the installed app's verification callback/success screen. Signup verification and profile email-change verification therefore use inconsistent redirect behavior.
- **Required correction:** Reuse the same native/web redirect resolver for profile email changes and route the callback through the existing verification handler. Show explicit success/failure state and refresh the verified email status only after Auth confirms completion.
- **Acceptance tests:** Native Android email change opens TaskBuddy callback; web email change returns to the web route; invalid/expired token fails safely; old email remains active until verification; success screen and profile status update only after verified Auth state.
- **Dependencies:** Shared Auth redirect resolver, Android deep-link intent filter, Customer verification callback and device E2E.
- **Status:** Open — signup flow uses the native deep link, but profile email-change flow hardcodes the web origin.



### GAP-058 — Staging and production schema/function parity is not established
- **Type:** Environment parity / release blocker
- **Severity:** High
- **Affected module:** Supabase schema, finance, wallet, cash collection, live booking location, Customer deletion and all app integrations
- **Evidence/source:** (read-only snapshot, 16 December 2026) Production project `pmfsdxdtaeoahibvcqnx` has 49 public tables; staging project `ikiwbynlobyyquiwwymp` has 70. The 21 staging-only tables are: `customer_account_deletion_requests`, `taskbuddy_payment_webhook_events`, `taskbuddy_finance_documents`, `taskbuddy_finance_document_lines`, `taskbuddy_finance_transactions`, `taskbuddy_finance_journal_entries`, `taskbuddy_finance_journal_lines`, `taskbuddy_finance_refunds`, `taskbuddy_partner_payouts`, `taskbuddy_gateway_settlements`, `taskbuddy_finance_alerts`, `taskbuddy_payment_qr_sessions`, `taskbuddy_cash_collections`, `taskbuddy_partner_cash_obligations`, `taskbuddy_partner_cash_settlements`, `taskbuddy_partner_cash_limits`, `taskbuddy_partner_cash_refills`, `taskbuddy_customer_wallet_accounts`, `taskbuddy_customer_wallet_ledger`, `booking_location_sessions` and `booking_live_locations`. No production-only public tables were returned by the same comparison. Production lists 20 Edge Functions and staging lists 8. Production-only functions: `bootstrap-founder-admin`, `taskbuddy-booking-completion`, `taskbuddy-booking-dispatch`, `taskbuddy-booking-start-v2`, `taskbuddy-kyc-rc-verify`, `taskbuddy-booking-completion-v2`, `saarthi-chat`, `founder-admin-auth`, `taskbuddy-provision-app-role`, `taskbuddy-send-sms-hook`, `taskbuddy-scanner-control`, `before-user-created-hook`, `taskbuddy-booking-start`, `taskbuddy-cashfree-payments` and `taskbuddy-error-ingest`. Staging-only functions: `taskbuddy-customer-mobile-change`, `taskbuddy-razorpay-payments` and `taskbuddy-booking-live-location`; five slugs are shared. Applied migration history lists 95 production entries and 119 staging entries; name/version comparisons are not conclusive because equivalent migrations may use different names or version prefixes. Compare exact migration SQL/source hashes, versions, schema effects, function source hashes, JWT settings and dependencies before treating either environment as a release mirror.
- **Observed impact:** Features represented in staging may fail or behave differently in production because their tables/functions are absent. In particular, staging-only finance/wallet and live-location structures are not evidence of production availability. Migration names/versions alone are insufficient to prove parity.
- **Required correction:** Build a migration-by-migration and Edge-Function-by-Edge-Function parity matrix using exact applied migration versions, schema definitions, grants, RLS policies, function versions/source hashes/JWT settings and feature switches. Classify every difference as intentional, pending, or defect. Do not replay migrations or deploy functions to production as part of this audit.
- **Acceptance tests:** Every production-bound migration is verified against exact source and applied version; staging/prod table, column, constraint, index, policy, grant and function differences are explained; feature switches remain safe; rollback and backup plans are reviewed; production changes separately approved.
- **Dependencies:** Complete migration/source reconciliation, feature-to-schema mapping, security review and explicit approval for each live change.
- **Status:** Open — read-only inventory confirms 21 staging-only public tables and different Edge Function inventories; no parity certification or production migration is claimed.

### GAP-059 — Supabase Auth leaked-password protection is disabled
- **Type:** Security configuration finding
- **Severity:** Medium
- **Affected module:** Customer and Partner password creation/change, Auth security settings
- **Evidence/source:** Production Supabase Security Advisor on 16 December 2026 reports `auth_leaked_password_protection` as WARN. The setting checks passwords against known compromised-password data and is currently disabled. The same advisor reports eight RLS-enabled tables without policies; catalog review found no direct anon/authenticated/PUBLIC grants on those eight tables, so those are recorded as service-role-only candidates requiring verification, not as confirmed public exposure.
- **Observed impact:** Customers/Partners may be able to set a password known to be compromised; account-takeover resistance is weaker than the available Auth control permits.
- **Required correction:** Review password policy and enable leaked-password protection in a controlled Auth configuration change; verify sign-up, password update, reset and existing-account behavior. Do not weaken minimum password requirements or change user credentials automatically.
- **Acceptance tests:** Known compromised test password rejected; strong test password accepted; reset/update flow remains usable; no password value is logged or stored outside Auth; user-facing error is clear.
- **Dependencies:** Auth configuration review, test accounts and explicit approval before changing the live Auth setting.
- **Status:** Open — production warning observed; setting not changed.

### GAP-060 — Latest PR Android APK and security workflows were cancelled
- **Type:** Release verification gap
- **Severity:** High
- **Affected module:** Customer, Partner and Founder/Admin APK packaging; repository security pipeline
- **Evidence/source:** For PR #26 commit `efcc162703c6ad9bd894f5b2248ce619658f39e5` (latest code/QA commit before subsequent docs-only commits), workflow runs on 16 December 2026 show Extended Quality Gates SUCCESS, Public Table Privilege Hardening Validation SUCCESS and Booking OTP Validation SUCCESS. Android Customer, Partner and Founder APK matrix jobs all completed CANCELLED. Security Checks was also CANCELLED: secret scan and npm dependency audit succeeded, but CodeQL and Trivy/ClamAV were cancelled. The subsequent `a2745ffe509f0db862fdc40929b536febc54c61b` commit changed documentation only; Android workflow path filters do not trigger on docs-only changes. Earlier APK artifacts are historical and do not prove that this code head produced releasable APKs.
- **Observed impact:** No current-commit APK artifacts or complete security workflow result are established. The passing three checks do not replace dependency/secret/code scanning, APK malware scanning, package validation or device acceptance.
- **Required correction:** Determine why the two workflows were cancelled; run the relevant workflows on the final reviewed code head; inspect all job results and artifacts; then perform clean-device installation and critical-path E2E. Do not use historical artifacts as current release evidence.
- **Acceptance tests:** Android workflow completes successfully and publishes all three expected APKs from the same reviewed commit; Security Checks completes with all required jobs; APK package/version/signature and malware scan verified; device smoke/E2E evidence attached.
- **Dependencies:** Final PR code head, GitHub Actions capacity/permissions, emulator/device test accounts and test fixtures.
- **Status:** Open — two latest workflows were cancelled; no release sign-off.



### GAP-061 — Staging is missing seven core Edge Functions invoked by the three Android apps
- **Type:** App-to-backend integration / environment parity
- **Severity:** Critical
- **Affected module:** Customer signup/role provisioning and booking lifecycle; Partner role provisioning, booking start/completion and KYC; Founder/Admin authentication, booking dispatch and scanner controls; Android staging test environment
- **Evidence/source:** Read-only inventory on 16 December 2026. The Android workflow `.github/workflows/android-debug-build.yml` explicitly sets `TASKBUDDY_BUILD_TARGET=staging` and rewrites app assets to Supabase staging project `ikiwbynlobyyquiwwymp`. Static inspection of the Customer, Partner and Founder/Admin app sources found 14 distinct Edge Function invocations. Staging has only 8 active functions and is missing 9 of those 14: `taskbuddy-provision-app-role`, `taskbuddy-booking-start-v2`, `taskbuddy-booking-completion-v2`, `taskbuddy-booking-dispatch`, `founder-admin-auth`, `bootstrap-founder-admin`, `taskbuddy-scanner-control`, `taskbuddy-cashfree-payments` and `taskbuddy-kyc-rc-verify`. The first seven are core app/admin flows; Cashfree and provider-RC KYC are separately feature-gated OFF and must remain disabled until approved. Five of the 14 app-invoked slugs are present in staging. Production has all 14 invoked slugs, but this does not make the staging APKs functional against staging.
- **Observed impact:** Staging Customer/Partner signup role provisioning, booking start/completion, Founder/Admin login/bootstrap, dispatch and scanner controls cannot complete against the configured staging backend when those code paths are exercised. Production is not a safe test workaround. The seven core functions exist in production and their deployed `index.ts` source content exactly matches the reviewed branch for these slugs: `taskbuddy-provision-app-role` v19, `taskbuddy-booking-start-v2` v5, `taskbuddy-booking-completion-v2` v5, `taskbuddy-booking-dispatch` v12, `founder-admin-auth` v14 (`verify_jwt=false`, as expected for its custom login handler), `bootstrap-founder-admin` v11 and `taskbuddy-scanner-control` v8. All other six functions report `verify_jwt=true`. None of these seven functions is deployed to staging. The four overlapping function slugs `taskbuddy-phone-otp`, `taskbuddy-partner-offers`, `department-admin-management` and `taskbuddy-ota-update` also have staging source content that differs from the branch; `taskbuddy-create-app-account` matches the branch. These are version/source-drift findings, not a claim that each difference is defective.
- **Required correction:** Reconcile each app invocation against the approved feature map and exact branch source; prepare a staging deployment set for the seven core functions with required secrets, JWT settings, database dependencies and rollback plan; review source drift for shared functions. Keep Cashfree and provider-KYC gated OFF. Do not deploy or change production as a workaround.
- **Acceptance tests:** Staging function inventory contains the reviewed core set; exact deployed source/version/JWT settings are recorded; Customer and Partner signup + role provisioning pass; booking start and completion OTP pass; Founder/Admin login/bootstrap, dispatch and scanner controls pass; disabled payment/KYC paths fail closed with clear UI; all three APKs install and pass device smoke/E2E against staging.
- **Dependencies:** Function source review, staging secrets/configuration, migration/schema parity, feature controls, test identities and explicit approval before deploying Edge Functions.
- **Status:** Open — read-only source/inventory comparison confirms seven missing core functions in the APK target environment; no staging or production function deployment was performed.

### GAP-062 — Customer and Partner auth implementation contradicted the approved Email + Password + Mobile OTP baseline
- **Type:** Authentication policy / signup and login regression
- **Severity:** Critical
- **Affected module:** Customer signup/login; Partner signup/login; Supabase Auth password lifecycle; app onboarding and session creation
- **Evidence/source:** Branch source on 16 December 2026: Customer `apps/customer/index.html` and Partner `apps/partner/index.html` expose mobile-number + OTP login screens (no email/password login fields). Their signup requests call `taskbuddy-create-app-account` without a `password` field. The branch function `supabase/functions/taskbuddy-create-app-account/index.ts` generates a random internal password instead of requiring the user's password. The branch and staging `taskbuddy-phone-otp` login handler generates a temporary random password, updates the user's Auth password after OTP verification, then signs in with that temporary password. Thus successful OTP login rotates the user's password and does not implement the approved email/password + mobile OTP flow. The Master Rule Register Amendments already records the approved baseline and identifies the OTP-only implementation as unapproved; one later paragraph in that same document incorrectly says Partner signup/login remain OTP-only and is being corrected in the same documentation update.
- **Observed impact:** Customer and Partner cannot use the approved email/password credential flow as specified; a user-supplied signup password is not collected or persisted by the branch signup UI/function, and OTP login replaces the Auth password with a generated temporary value. This is a release-blocking auth mismatch, not a confirmed account compromise. Production's deployed `taskbuddy-create-app-account` source differs from the branch and expects a user-supplied password of at least 12 characters, so branch app/backend compatibility also differs by environment.
- **Required correction:** Restore the approved email + password signup/login with mobile OTP verification/step-up as specified; do not silently substitute passwordless OTP. Preserve no-Google policy, verify OTP before permanent account creation, and ensure existing users can sign in without forced credential reset. Review and test recovery/password change separately; do not reintroduce the removed broken password-change route without a complete server-side implementation.
- **Acceptance tests:** Signup rejects missing/weak password and creates no permanent user before OTP + required profile fields + password are complete; stored Auth password is the user-chosen password; OTP login/verification does not rotate or replace it; email/password login works for Customer and Partner; OTP challenges are app/phone/purpose/request-bound and replay-protected; recovery/change flows work; no Google login; existing-account regression tests pass on staging.
- **Dependencies:** Approved auth UX, coordinated app + Edge Function + DB migration changes, test accounts, OTP provider and session E2E. Any code/Auth/schema changes require explicit implementation approval before application.
- **Status:** Open — branch-level code correction applied on 24 December 2026: Customer/Partner signup now collects and server-validates a user-chosen password; both login forms use email/mobile + password; OTP login/password rotation was removed from the phone OTP endpoint; bundled HTML copies were synchronized. Merge readiness remains blocked until CI, password signup/login regression tests and real Auth/session E2E pass. Production source, deployed Edge Functions and live Auth settings were not changed.


### GAP-063 — Founder/Admin custom login endpoint has no visible function-level abuse limiter
- **Type:** Admin authentication hardening
- **Severity:** High
- **Affected module:** Founder/Admin login by User ID/password; Supabase Edge Function `founder-admin-auth`; Admin identity directory lookup
- **Evidence/source:** Read-only inspection of production Edge Function `founder-admin-auth` v14 on 16 December 2026. Deployed `verify_jwt=false` is expected for a login endpoint, and the function performs its own password authentication. For each login request it validates the submitted login ID format, then calls `auth.admin.listUsers({page:1, perPage:1000})` using the service-role client to locate the matching Admin/active Department Admin before calling `auth.signInWithPassword`. No function-level rate-limit RPC, per-account/IP throttling, lockout, progressive delay or abuse counter is present in the inspected handler. Supabase Auth/platform protections may still apply to downstream password sign-in; their effective coverage for this custom wrapper and the preceding privileged directory lookup has not been verified.
- **Observed impact:** Repeated unauthenticated requests can trigger privileged user-directory lookups before the Auth password endpoint's protections are reached. This increases abuse/availability risk for the Admin login surface; no successful bypass or account compromise was demonstrated.
- **Required correction:** Add a server-enforced rate-limit/abuse-control step before directory lookup and password verification, using a privacy-safe key strategy and bounded response behavior. Avoid revealing whether a login ID exists. Review whether paginated directory scans can be replaced with a safer indexed lookup. Preserve the approved User ID/password flow and Department Admin active-status checks.
- **Acceptance tests:** Repeated invalid IDs and passwords are throttled before privileged directory lookup; per-account and source-abuse tests pass; responses do not disclose account existence; valid Founder/active Department Admin login works; inactive Department Admin and non-Admin roles are denied; lockout cannot be weaponized to permanently deny a target; security logs contain no passwords, tokens or raw login identifiers.
- **Dependencies:** Security design review, existing rate-limit primitives, Admin test identities, observability and explicit approval before changing the live login function.
- **Status:** Open — no function-level limiter was found in the inspected deployed handler; upstream Supabase Auth/platform limits remain to be verified; no code or live configuration was changed.
