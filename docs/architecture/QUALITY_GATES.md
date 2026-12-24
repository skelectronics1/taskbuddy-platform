# TaskBuddy extended quality gates

## Purpose
Catch defects during testing and make failures actionable without broad rewrites. These checks are read-only; they do not repair files, mutate Supabase, deploy apps or merge pull requests.

## Commands
- `npm run quality:scan`: check relative source imports, local scripts/stylesheets referenced by Customer/Partner/Founder HTML entry points, feature ownership paths, and SQL migration filename/version hygiene.
- `npm run doctor`: run the existing repository consistency and JavaScript syntax checks.
- `npm run doctor -- --feature <feature-key>`: print the indexed owner files for one feature.
- `npm run payment:safety:scan`: inspect payment Edge Function source for required auth, ownership, feature switch, approved quote, balance timing, webhook signature, amount comparison, sandbox endpoint and secret-handling guardrails.
- `npm run connection:scan`: check Supabase project-ref consistency, local Edge Function entrypoints, config declarations and hard-coded project endpoint candidates.
- GitHub Actions **TaskBuddy extended quality gates**: runs the quality scanner, Doctor, all three web builds, and Deno type-checks every Supabase Edge Function entry point.
- GitHub Actions **Security checks**: CodeQL, Gitleaks and npm dependency audit.

## What each gate can detect
| Gate | Detects | Does not prove |
|---|---|---|
| Relative import scan | Missing local module targets in supported JS/TS import syntax | Correct business logic or runtime loading |
| HTML asset scan | Missing local script and stylesheet references in app entry points | Every dynamically assembled URL or Android packaged asset |
| Feature ownership scan | Invalid/missing paths in the feature-to-code index | Complete runtime separation of legacy modules |
| Migration hygiene | Empty SQL files and duplicate 14-digit migration versions | PostgreSQL semantic validity or safety of applying a migration |
| Deno check | TypeScript/type errors visible to Deno in Edge Function entry points | Deployed secrets, provider connectivity or live database behavior |
| Web builds | Build-time errors in Customer, Partner and Founder/Admin | Real OTP, payment, push, KYC or booking E2E behavior |
| Security checks | Selected code vulnerabilities, exposed secrets and dependency advisories | Absence of every security weakness |\n| Payment safety scan | Regression tripwires for known payment authorization, quote, amount, webhook and secret-handling controls | Live payment correctness, provider settlement, webhook replay resistance, refunds, chargebacks or ledger reconciliation |\n| Connection scan | Project-ref consistency, local Edge Function entrypoints/config drift candidates and hard-coded endpoint candidates | Live DNS/TLS/API availability, deployed function drift, runtime secrets or provider connectivity |

## Failure-to-fix workflow
1. Open the failed GitHub Actions job and identify the exact file, line and check.
2. For a feature-owned error, run `npm run doctor -- --feature <feature-key>` and use `docs/architecture/FEATURE_MODULE_INDEX.json` to find its client/backend owner.
3. Reproduce against the same commit and app version. Correlate runtime events using request ID, timestamp and feature; do not use stack line numbers from a different build.
4. Make the smallest fix in the owning module or explicitly shared contract. Avoid editing unrelated screens and avoid broad catch-and-ignore handlers.
5. Re-run the targeted check, all three web builds, Doctor, security checks and relevant regression/E2E tests before considering the fix complete.

## Safe boundaries
- These scanners report findings; they do not auto-edit code. Automated fixes can introduce secondary defects and require review.
- SQL migrations are never applied by these checks. Use a disposable/test database and PostgreSQL/Supabase migration validation before any live migration.
- No production deployment, branch merge, live DB mutation, paid provider activation or Admin UI redesign is authorized by a green scan.
- Offline/pre-login failures, provider-side delivery failures, Android device-specific behavior and live integration errors require separate device/provider/E2E checks. Authenticated telemetry may not capture events before login or when the network/diagnostics endpoint is unavailable.
- A clean scan reduces risk but cannot guarantee a bug-free application.


## Existing migration-history findings
The first CI scan identified three pre-existing duplicate filename-version pairs: `20261212170000`, `20261212171000` and `20261212172000`. A read-only Supabase migration-history check showed these version IDs are not recorded as applied in the live project's migration history; several matching migration names exist there under different applied version IDs. The scanner allowlists only those exact existing filename pairs as warnings so they remain visible without blocking unrelated checks. Any additional duplicate version, or any change to the allowlisted filenames, fails the scanner. Do not rename, delete or reorder these legacy SQL files until their SQL contents and live schema history have been reconciled.


## Continuous monitoring and database security

- The extended quality workflow runs on every PR, branch push and manual dispatch, plus a daily scheduled run. It also has a read-only live PostgreSQL catalog scan using `scripts/taskbuddy-database-scan.sql` when the GitHub Actions secret `SUPABASE_DB_URL` is configured. The SQL checks only PostgreSQL catalogs; it does not read application rows or modify anything.
- The separate security workflow runs on PRs, relevant pushes and a daily schedule. It retains CodeQL, Gitleaks and npm audit, and adds Trivy filesystem vulnerability/misconfiguration/secret scanning plus ClamAV malware scanning of tracked repository files.
- Failed CI scanners create or refresh a deduplicated GitHub issue containing the exact workflow run and commit. GitHub notifications depend on repository notification/watch settings.
- A daily read-only **TaskBuddy Database & Security Monitor** checks the connected live Supabase project's Advisors, project health, logs, migration history and aggregate runtime diagnostics. It alerts this conversation when it finds critical/high or new recurring issues. It does not modify the database.
- For runtime app errors with severity `error` or `critical`, the diagnostics Edge Function now creates a deduplicated high/critical notification for the verified Founder Admin. The existing Admin notification inbox uses Realtime on `taskbuddy_notifications`; selecting the alert opens Technical Diagnostics. Warnings remain in the diagnostics list without generating notification noise.

### Notification and antivirus boundaries

- Runtime error alerts require the diagnostics Edge Function to be deployed with this branch's code and the Founder Admin to have a connected session/network. Offline/pre-login errors and failures that prevent the event from reaching Supabase cannot be reported instantly by this pipeline.
- CI alerts are GitHub issues/notifications, not SMS or WhatsApp. Closed-app Android push delivery still depends on a separately configured push provider and device permissions.
- Trivy checks known vulnerabilities, misconfigurations and secrets; ClamAV scans tracked repository files and each generated Customer/Partner/Founder debug APK for known malware signatures. Neither is a complete endpoint antivirus or a guarantee against zero-day malware. Generated APKs and uploaded customer/partner files require their own artifact/upload scanning gates before release or processing.
- To enable the live SQL CI scan, add the database connection string as a masked GitHub Actions secret named `SUPABASE_DB_URL`. Never commit a database URL, password, service-role key or access token.


### Not yet covered: uploaded customer/partner files
ClamAV currently scans repository files and generated Android APKs in CI. It does **not** yet scan files uploaded into Supabase Storage (KYC documents, photos, audio or PDFs). That requires a server-side quarantine-and-scan worker: uploads remain private/quarantined, a malware scanner checks the object, and only clean files are promoted for normal processing. Do not process unscanned uploads as trusted. This worker is pending a cost/hosting decision and a safe Storage lifecycle design; no paid scanner or new server has been enabled.


## Payment, money-flow and integration safety scanners

- The read-only payment source scanner is `scripts/taskbuddy-payment-safety-scan.mjs`, run with `npm run payment:safety:scan`. It checks for expected safety controls in the Cashfree payment Edge Function and flags configuration drift. A source-pattern pass is a regression tripwire only; it does not certify the payment flow.
- The payment catalog scanner is `scripts/taskbuddy-payment-catalog-scan.sql`. When `SUPABASE_DB_URL` is configured, CI checks metadata for payment/finance table RLS and direct client grants, plus payment-related triggers. It does not read customer/payment rows or change grants/policies.
- The Supabase connection scanner is `scripts/taskbuddy-connection-scan.mjs`, run with `npm run connection:scan`. It checks local config/source consistency. Live project reachability, deployed Edge Function inventory/version/JWT configuration, Auth/PostgREST/Storage/Realtime availability, database pool state and secret presence without secret values are checked by the daily connected monitor where supported.
- The daily monitor now includes aggregate payment-order status/purpose trends, payment/webhook/settlement/reconciliation logs, payment-table metadata and project/function connection drift. It must never initiate a payment, refund, payout or webhook replay, or read personal/financial row details.
- Payment safety coverage still requires sandbox E2E tests for success, failure, pending, duplicate webhook, invalid signature, amount mismatch, repeated verification, customer/booking ownership, partial advance, full upfront Gift booking, post-completion balance, refunds and payout/ledger reconciliation. No production gateway activation is implied.
- No scan may treat a successful HTTP response alone as proof that a payment settled. The trusted state must be reconciled against the provider and TaskBuddy's own order/booking ledger using idempotent server-side logic.
- Uploaded-file malware quarantine/scanning, live provider settlement testing and full cross-role payment E2E remain separate implementation/verification items. Mark unavailable or not implemented rather than reporting clean.


## Verified delivery gate snapshot — 16 December 2026

- PR #26 remains OPEN/UNMERGED. Latest documentation head `c58b1a7` has no associated workflow run; the following CI results belong to preceding code/QA head `d97bb8b`.
- Passed: Extended Quality Gates (live DB catalog scan, Deno Edge Function checks, imports/assets/feature map/migrations); Booking OTP type-check; PostgreSQL 17 public-table privilege regression on disposable test DB; Security checks (Trivy, ClamAV, secret scan, CodeQL, npm audit).
- Android APK workflow for `d97bb8b` was cancelled. No current APK build or device E2E pass is established.
- Local Meta-Scanner Run All previously reported 6 local scanners passed, 5 external and 5 unavailable. A local structural validation of the current Gap Register passed with 63 unique headings (GAP-001 through GAP-063), with no duplicates, malformed headings or missing required fields/status/severity values.
- The live database catalog scan reports 8 RLS-enabled public tables with no policies (no direct anon/authenticated/PUBLIC grants were found on those tables) and warnings for direct grants on `bookings` and `taskbuddy_payment_orders`; RLS/trigger behavior must be tested, not inferred from grants alone.
- Production booking is enabled with zero Partner profiles/mappings; staging has no active booking catalog or Partner fixtures. This is a release blocker independent of CI.
- Do not equate green CI with production readiness. Required next gates: Auth reconciliation, server-side booking column allowlist, Partner KYC/training enforcement, staging parity/fixtures, service workflow configs, booking coverage guard, device E2E and private Admin website verification.




## Fresh verification snapshot — 16 December 2026 (PR #26 code/QA head `dadeba7569c79b903e4eefd37952e58ba8c941ef`)

- GitHub Actions for this commit: **SUCCESS** — TaskBuddy Extended Quality Gates; **SUCCESS** — Public Table Privilege Hardening Validation; **SUCCESS** — Booking OTP Validation. **CANCELLED** — TaskBuddy Android APKs (Customer/Partner/Founder); **CANCELLED** — Security Checks. Do not describe the cancelled workflows as passed. This snapshot is tied to the stated commit; any later branch commit requires a fresh run check.
- Read-only Supabase inventory: production has 49 public tables; staging has 70. The 21 additional staging tables cover account deletion, payment webhooks, finance documents/transactions/journals/refunds/payouts/settlements/alerts, payment QR, cash collections/limits/refills, customer wallet and booking live-location. The compared inventories returned no production-only public tables. This is a drift finding, not authorization to replay migrations.
- Production Security Advisor: 8 RLS-enabled tables have no policies; catalog inspection found no direct anon/authenticated/PUBLIC grants on those eight, so verify service-role-only access paths before classifying as exposed. Leaked-password protection is disabled (WARN). Performance Advisor reports 26 unindexed foreign keys, 31 unused indexes and 15 multiple-permissive-policy groups. Do not bulk-add/drop indexes or merge policies without workload/policy review.
- Production and staging Edge Function inventories differ (20 listed vs 8 listed). Applied migration history lists 95 production entries vs 119 staging entries, but name/version-set differences are not conclusive because several equivalent migrations use different names or version prefixes. Exact migration SQL/source hashes, schema effects, function slugs/versions/source hashes/JWT settings and dependencies require reconciliation.
- No production schema/function changes, migration replay, Auth setting changes, PR merge or deployment were performed during this read-only verification.
- Linked gaps: GAP-058 (environment parity), GAP-059 (leaked-password protection), GAP-060 (cancelled APK/security workflows). Related traceability entries must remain Open until evidence-based acceptance criteria pass.


### Gap-register validator correction — 16 December 2026
- The first CI run after adding GAP-058 through GAP-060 correctly failed the register-integrity check because GAP-058 used a parenthetical variant of the required `Evidence/source:` field label.
- Corrected the field label to the exact register schema on branch commit `9b44b6b3844e9a4ae037a1e6ef4ab3f529209328`. The register then contained 60 unique sequential headings (GAP-001–GAP-060); subsequent additions GAP-061 and GAP-062 are separately validated below.
- Root cause: documentation-format deviation, not an application defect. No application source, database or deployment was changed.


### App/backend integration and auth baseline — 16 December 2026
- Android build workflow `.github/workflows/android-debug-build.yml` targets staging project `ikiwbynlobyyquiwwymp`. Static inspection found 14 distinct Edge Function invocations across Customer, Partner and Founder/Admin; staging is missing 9 invoked slugs, including seven core flows (role provisioning, booking start/completion, dispatch, Founder/Admin login/bootstrap and scanner control). Cashfree and provider RC-KYC are two additional missing but feature-gated provider paths. See GAP-061.
- Four shared function slugs have staging deployed source differing from the implementation branch: `taskbuddy-phone-otp`, `taskbuddy-partner-offers`, `department-admin-management`, `taskbuddy-ota-update`; `taskbuddy-create-app-account` matches the branch. Production source for the seven missing core functions matches the reviewed branch, but these functions are absent from staging. Record exact versions, source hashes, JWT settings and secrets before any staging deployment.
- Auth review: Customer/Partner app login UI is phone+OTP only; signup omits a user-supplied password; account-creation code generates a random password; OTP login rotates the Auth password to a random temporary value. This contradicts the approved Email + Password + Mobile OTP baseline. See GAP-062. No code/Auth settings were changed.


### Current audit and CI status — 16 December 2026
- Gap Register now contains 62 unique sequential headings (GAP-001–GAP-062). Local structural validation against the repository validator's required fields, allowed status/severity values and unique IDs passed; no missing required fields were found.
- Latest Extended Quality Gates run on PR head `4be137ae947deebb7cdd924f28632b5937415aca` completed successfully: live read-only Supabase catalog scan, imports/assets/feature-map/migration checks and Edge Function TypeScript checks all SUCCESS.
- Latest Security Checks run on that head: secret scan, Trivy/ClamAV and npm dependency audit SUCCESS; CodeQL was CANCELLED and has been explicitly re-run as a single job. Do not mark the complete security workflow passed until the rerun result is confirmed.
- Android APK build rerun from workflow run `49731517670` is in progress/queued on the earlier code snapshot `dadeba7569c79b903e4eefd37952e58ba8c941ef`; that run is code-equivalent to the latest branch for application source (later commits in this sequence are documentation-only), but no APK artifacts are yet verified. Customer, Partner and Founder/Admin device smoke/E2E remain open.
- Auth and staging integration blockers are recorded as GAP-061 and GAP-062. No Edge Function deployment, Auth configuration change, migration replay, PR merge or production deployment was performed.


### Founder/Admin login abuse-control gate — 16 December 2026
- Production `founder-admin-auth` v14 uses `verify_jwt=false` for its login endpoint, performs its own password sign-in, and calls service-role `auth.admin.listUsers` before password verification. No function-level rate-limit/lockout call is visible in the inspected handler. Supabase Auth/platform limits may apply downstream but do not yet prove protection of the preceding privileged lookup. See GAP-063. Verify effective throttling and add a server-side limiter before directory lookup; do not expose account-existence details.

- Founder/Admin login hardening: production `founder-admin-auth` v14 performs a service-role user-directory lookup before password verification and has no visible function-level rate limiter. Upstream Supabase Auth/platform limits may still apply to the password sign-in stage, but the preceding privileged lookup is not covered by a verified application-level abuse control. See GAP-063; no live change was made.


## Branch APK to staging Edge Function compatibility — 16 December 2026
- The Android branch workflow rewrites Customer, Partner and Founder/Admin app assets to staging project `ikiwbynlobyyquiwwymp` (see CONNECTION_MAP). Staging has eight function slugs; production has twenty. Seven core app-invoked functions are absent from staging: `taskbuddy-provision-app-role`, `taskbuddy-booking-start-v2`, `taskbuddy-booking-completion-v2`, `taskbuddy-booking-dispatch`, `founder-admin-auth`, `bootstrap-founder-admin` and `taskbuddy-scanner-control`. Two additional app-invoked functions absent from staging, `taskbuddy-cashfree-payments` and `taskbuddy-kyc-rc-verify`, are provider-gated and must remain OFF until separately approved. GAP-061 tracks this blocker.
- This inventory does not prove function source parity, correct secrets/JWT configuration or runtime behavior. Do not deploy automatically. Review each source, dependencies, migration requirements and authorization before a staging-only deployment approved separately. Keep provider switches off and production untouched.


### Latest code/QA workflow result — 16 December 2026
- Last code/QA commit before the subsequent docs-only updates: `efcc162703c6ad9bd894f5b2248ce619658f39e5`. Extended Quality Gates, Public Table Privilege Hardening Validation and Booking OTP Validation completed SUCCESS.
- Android APK workflow run `49813161302`: Customer, Partner and Founder APK jobs all CANCELLED; no current APK artifact was established.
- Security workflow run `49813161351`: secret scan SUCCESS; npm dependency audit SUCCESS; CodeQL CANCELLED; Trivy vulnerability/misconfiguration + ClamAV malware scan CANCELLED. Overall workflow CANCELLED, not passed.
- Later head `a2745ffe509f0db862fdc40929b536febc54c61b` contains docs-only changes, and Android workflow path filters do not trigger on docs-only changes. A new APK run is required after relevant code changes; no final device/E2E evidence exists.
