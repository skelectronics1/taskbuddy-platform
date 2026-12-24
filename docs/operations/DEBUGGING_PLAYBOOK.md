# TaskBuddy debugging and repair playbook

## Purpose

Make every defect traceable to its owning screen, client, backend function, database object, deployment and version. Do not add another monitoring platform or duplicate pipeline by default. Use repository evidence, GitHub Actions, Supabase logs and Cloudflare deployment logs first.

## First response to an error

Capture:
- App/surface: Customer Android, Partner Android, or private Founder/Admin Android.
- App version, build number and commit SHA.
- UTC timestamp and user's local timezone.
- Screen/action and exact steps to reproduce.
- Visible error text and safe error code.
- Request/correlation ID, Edge Function name and HTTP status if available.
- Whether it affects one user, one role, one device or everyone.

Never record passwords, OTPs, access tokens, full payment data, Aadhaar numbers, private documents or raw authorization headers. Redact phone/email and user IDs in shared issue reports.

## Fixed investigation order

1. **Reproduce** on the same app version and role. Do not immediately change code.
2. **Locate owner** using `docs/architecture/CONNECTION_MAP.md` and `apps/app-versions.json`.
3. **Check recent changes**: compare the last known-good commit with the failing commit; inspect `CHANGELOG.md`.
4. **Classify the layer**:
   - UI/navigation: owning app folder.
   - Client/API configuration: owning app's Supabase initialization.
   - Authentication/authorization: Supabase Auth, Edge Function JWT verification, role metadata and RLS.
   - Data/schema: migration and SQL policy.
   - Upload: private Storage bucket, MIME/size policy and signed access.
   - AI: `saarthi-chat`, provider key/billing, request/response logs with content redacted.
   - Hosting: Admin Pages build/deployment or Worker logs only.
   - Android packaging: Android workflow, Capacitor sync, Gradle and artifact version.
5. **Inspect authoritative logs**: GitHub Actions job logs for builds; Supabase Edge Function/Postgres/Auth logs for backend; Cloudflare build/Worker logs for Admin hosting.
6. **Form one root-cause hypothesis** and verify it with a minimal test. Avoid unrelated refactors.
7. **Fix at the correct owner**; add a regression test/check that would have caught this exact defect.
8. **Run the smallest relevant test**, then the full release gates. Verify the same user journey after deployment.
9. **Update** the issue, changelog, version and connection map only when the actual behavior/ownership changed.

## Error report template

```text
TB-YYYYMMDD-###
Surface / app version:
Commit SHA:
Role:
UTC time:
Screen and action:
Reproduction steps:
Expected:
Actual:
Safe error code / HTTP status:
Correlation ID:
Affected scope:
Last known good version:
Evidence/log link:
Root cause:
Fix commit:
Regression test:
Verification result:
Rollback plan:
```

## Error code conventions

- `TB-AUTH-xxx`: sign-in, session, role and token.
- `TB-PERM-xxx`: RLS, ownership and access denial.
- `TB-DATA-xxx`: database, migration and validation.
- `TB-NET-xxx`: network, timeout and upstream availability.
- `TB-UPLOAD-xxx`: Storage, MIME, size and signed URL.
- `TB-AI-xxx`: SAARTHI/provider response and tool execution.
- `TB-BOOK-xxx`: booking and assignment state transitions.
- `TB-PAY-xxx`: payment, refund and webhook.
- `TB-APP-xxx`: UI, navigation and local app state.
- `TB-BUILD-xxx`: CI, Gradle, packaging and release.
- `TB-HOST-xxx`: Admin Pages/Worker deployment.

Do not invent an error code if the application has not emitted one. Preserve the original provider error privately and show users a safe actionable message.

## Commands

- `npm run doctor`: read-only source/config checks; no network calls and no mutations.
- `npm run build:admin`: build Admin-only static output locally.
- GitHub Actions → Android Debug APKs: build APK artifacts.
- GitHub Actions → Android APK build: Customer, Partner, and Founder/Admin debug APK builds.
- GitHub Actions → Security checks: CodeQL, secret scan and dependency audit.

## Release and rollback

- Do not deploy production directly from a feature branch.
- Require relevant checks to pass on the exact commit being released.
- Keep the previous known-good deployment/artifact and migration compatibility in mind.
- Database migrations must be backward-compatible with the currently deployed app during rollout; never casually drop/rename production columns.
- If a release causes an incident, stop further rollout, revert the application change or redeploy the last known-good artifact, then handle any database rollback only with a reviewed migration plan.
- A green static doctor or build is not proof of live Supabase connectivity. Real authenticated role-based tests are required.

## Known boundary

Current diagnostics are static/read-only. Live booking, payment, OTP, Maps, push, KYC and real AI flows need their respective provider credentials, deployed functions and test accounts before they can be reported as verified.

## Central Diagnostics Centre

After the diagnostics release is merged and deployed, open the private Founder/Admin workspace and select **Diagnostics**.

Each event includes:
- app surface and version (Customer, Partner or Admin)
- severity and stable error code
- sanitized error message and stack trace
- request/correlation ID, timestamp, screen, feature, route and HTTP status
- lifecycle status: Open, Investigating, Fixed, Verified or Ignored
- Admin note and resolution timestamp

Use the event ID to find the diagnostics row. Correlate the original request with Supabase logs using timestamp, route and HTTP status; the original request ID is not yet propagated end-to-end. Never paste raw access tokens, OTPs, passwords, full phone numbers, emails, Aadhaar/PAN values, signed URLs or request bodies into Admin notes.

Client telemetry is session-authenticated. Errors before login/signup completion may not be written to the central table; inspect the relevant Supabase function logs for those events. A missing event is not proof that no error occurred.

**Current rollout:** The Supabase diagnostics table and authenticated ingestion function are deployed in production. Current app-capture/Admin UI changes are in PR #26 (`rules-alignment-implementation`), which remains OPEN and UNMERGED; do not treat those branch changes as production-live. The staging project used by branch APKs has environment parity gaps.

## Feature-level fault isolation and direct code lookup

1. From a Diagnostics event, copy the feature key, app/version, error code and request ID (never copy secrets or personal data).
2. Run `npm run doctor -- --feature <feature-key>`. Doctor prints the owning source and backend paths from `docs/architecture/FEATURE_MODULE_INDEX.json` and checks that each indexed path exists.
3. Open the indexed path at the stack trace line/column using the exact app version/commit recorded on the event. If the stack is minified or line numbers do not map to source, reproduce against the matching source build; do not guess a line in a newer build.
4. Make the smallest change in the owning module. Add a targeted regression test and a cross-feature smoke check. Do not refactor unrelated Admin UI or shared code unless the failing contract is proven to be shared.
5. Optional integrations must be contained at their feature boundary and be independently disableable through existing feature controls where available. Never catch-and-ignore errors that hide a broken core workflow.

**Important:** The feature index and Doctor navigation are implemented, but they do not yet prove every legacy screen is a separate runtime module. Continue extracting modules only in small, tested changes; do not claim full fault isolation until feature-specific failure tests demonstrate it.

## Expanded Doctor scan and runtime error capture

- Run `npm run doctor` for the repository read-only checks. Doctor now recursively syntax-checks JavaScript source under `apps/`, `scripts/` and `supabase/functions/`, excluding generated/vendor/build folders and duplicate `www` copies. It also validates every indexed feature path.
- Run `npm run doctor -- --feature repository-doctor` to locate the scanner itself; use a feature key to locate that feature's owner files.
- Runtime diagnostics in Customer, Partner and Founder/Admin capture unhandled browser errors, unhandled promise rejections, selected HTTP failures and rejected network fetches. Events include feature/screen, app version, request ID and redacted stack details; the central Edge Function verifies the signed-in user and app-role match before storing the event.
- A failed request to the diagnostics endpoint itself is not recursively reported. A browser error occurring before a user session exists may not be accepted by the authenticated ingest endpoint. Provider-side logs, build/CI scans and device tests remain separate required sources.
- Doctor is a static repository scanner, not a live production health probe. It cannot guarantee that every runtime, database, provider, Android-device or browser error is captured. Verify those separately; never claim full coverage from a green static scan alone.


## Extended quality scanners (testing branch)

Run `npm run quality:scan` for local import resolution, local HTML script/stylesheet references, feature-index ownership paths, and empty/duplicate-version SQL migration hygiene. Run `npm run doctor` for repository consistency and JavaScript syntax checks. The GitHub Actions **TaskBuddy extended quality gates** workflow additionally runs all three web builds and Deno type-checks every Supabase Edge Function entry point. The existing **Security checks** workflow runs CodeQL, Gitleaks and npm dependency audit.

When a gate fails, start with the exact failing file and line in the workflow log. Use `npm run doctor -- --feature <feature-key>` to locate the feature's owner paths. Fix only that module or a proven shared contract, then rerun the targeted check plus all app builds and relevant regression tests. Full scope, limitations and safe boundaries are documented in `docs/architecture/QUALITY_GATES.md`.

These are detection gates, not automatic repair tools. The migration hygiene scan does not parse SQL semantics or apply migrations. Deno type-checking does not prove live Supabase/provider behavior. No green scanner authorizes merge, production deployment or live database changes.


### First extended Deno scan: findings and corrections

The new Edge Function type gate exposed a real declaration-order bug in `supabase/functions/department-admin-management/index.ts`: the department-admin directory response referenced `summary` before its declaration. The summary object is now initialized before the department-admin branch. The same scan found Supabase client type-signature and implicit-parameter typing issues in the Partner KYC review, SAARTHI alert ingest and SAARTHI chat rate-limit helpers; those helpers now have explicit boundary typing. The web updater source file is also maintained and synchronized with the Founder web output.

**Verification on commit `4f1bb63ea74ea729dd061fd4068e2df503fa358d`:** extended scanner passed, Doctor passed, all three web builds passed, and every Supabase Edge Function entry point passed Deno type-check. Security and Android artifact workflows are separate checks and must be read independently.


## Continuous database, runtime and malware monitoring

- **Daily live database monitor:** the saved TaskBuddy Database & Security Monitor checks Supabase Advisors, project health, migration history, logs and aggregate `taskbuddy_error_events` data in read-only mode. Critical/high or new recurring findings are sent to this conversation.
- **CI database catalog scan:** `scripts/taskbuddy-database-scan.sql` reports public-schema RLS gaps, public tables without primary keys, RLS-enabled tables without policies (informational until grants are reviewed), and SECURITY DEFINER functions executable by PUBLIC/anon/authenticated. It only reads catalog metadata. GitHub Actions runs it against the live database only when `SUPABASE_DB_URL` is configured as a repository secret.
- **Continuous code/security scans:** quality workflow runs on PR/push and daily; security workflow runs on PR/relevant push and daily. Security gates include CodeQL, Gitleaks, npm audit, Trivy and ClamAV.
- **CI failure routing:** failed scanner workflows create/update a deduplicated GitHub issue with commit and run link. Repository watch/notification preferences control delivery.
- **Runtime alert routing:** `taskbuddy-error-ingest` stores the sanitized event first. For `error` or `critical` severity, it attempts to create a deduplicated high/critical notification for verified Founder Admin accounts. The Admin notification bell receives it through the existing Realtime notification channel; selecting it opens Technical Diagnostics. If alert creation fails, the diagnostic event remains stored and the Edge Function logs the routing failure.

### Runtime alert troubleshooting
1. Check the event in Admin → Technical Diagnostics and note app/version, severity, feature, error code, timestamp and event ID.
2. Check the matching notification inbox and the `taskbuddy-error-ingest` Edge Function logs for alert-routing failures.
3. If no event exists, verify the client had an authenticated session and network access and that the diagnostics Edge Function was reachable.
4. If the event exists but no alert arrived, verify Founder Admin app metadata role, notification insert errors and Realtime connection. Do not expose user IDs, tokens, OTPs or KYC content in issue reports.

These mechanisms do not provide closed-app mobile push or SMS/WhatsApp alerts until a push provider and its credentials/device permissions are configured. No scanner automatically changes database policy or source code.


## Environment-specific triage — 16 December 2026

1. **Confirm the target project before debugging.** Branch APKs target staging project `ikiwbynlobyyquiwwymp`; production is `pmfsdxdtaeoahibvcqnx`. Never use production as a substitute for missing staging test data.
2. **Staging booking catalog empty:** zero active service areas, zero active categories, zero area controls and zero Partner mappings. Booking is globally disabled. A Customer booking failure in this state is expected configuration, not proof of a client regression.
3. **Production booking coverage mismatch:** global booking is enabled and Patna/Hospital Assistance is enabled, but there are zero Partner profiles/mappings. Do not create live test bookings; the current Customer/DB path does not enforce Partner coverage.
4. **Auth mismatch:** branch Customer/Partner Auth is OTP-only; approved preference remains email/password plus mobile OTP. Do not merge or deploy until policy provenance and production/staging function contracts are reconciled.
5. **Partner eligibility:** KYC provider is OFF and training is not enforced. Do not activate a Partner or accept a job as proof of KYC/training readiness.
6. **Booking data integrity:** participant update triggers restrict many fields, but direct UPDATE grants remain broad. Verify the explicit allowlist covers every booking column, especially `id`, `booking_number`, `created_at` and `service_form_data`.
7. **Partner identity:** verified DOB is not immutable at the database column layer; KYC legal name/DOB/address are not synchronized into the Partner profile.
8. **CI versus E2E:** static scanners, Deno type checks and APK compilation do not prove device login, OTP delivery, booking, dispatch, completion, refund or Admin website access. Always record exact commit SHA and test environment.
9. **Canonical tracking:** record new findings in `ERROR_GAP_REGISTER.md` and `MASTER_RULE_TRACEABILITY.md`; do not create disconnected bug notes or invent Rule IDs.


