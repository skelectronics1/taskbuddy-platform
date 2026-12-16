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

**Current rollout:** The Supabase diagnostics table and authenticated ingestion function are deployed. App capture and Admin UI are on PR #10 and are not production-live until CI passes and the PR is merged.


## TB-BUILD-20261216-001 — Doctor ran before source-to-www synchronization

- **Surface:** GitHub Actions Security checks / Customer and Partner Android web bundles.
- **Evidence:** Security run 49634926357, dependency-audit job 152869576340, commit `d6e0a730df717e09e86da68acfb87916b0e1e91f`.
- **Observed:** Repository Doctor reported 8 failures: Customer and Partner maintained `index.html` copies lacked the current runtime/build marker; Customer and Partner live-location, native-map and sound module copies under `www/` were stale relative to maintained source.
- **Root cause:** The Security workflow invoked `scripts/taskbuddy-doctor.mjs` before `npm run build:customer/partner/admin`. The build commands execute `scripts/write-web-version.mjs`, which copies the maintained source modules and injects the commit build marker. The Doctor therefore compared source against intentionally stale pre-build output.
- **Correction:** Reorder the dependency-audit job so all three static app bundles are synchronized first, then run the read-only Doctor against the generated outputs. This changes CI validation order only; it does not deploy or publish the generated bundles.
- **Regression guard:** Keep Doctor after the three build commands in Security checks; require all source/www parity and build-marker checks to pass on the same PR commit.
- **Status:** Fix committed to the existing development branch; rerun of Security checks and CodeQL review still required. Do not mark the overall Maps/sound workstream done until checks and device/provider tests pass.
- **Production impact:** No production database, Edge Function, deployment, merge or APK release action was performed.


## TB-MAP-20261216-001 — NativeMap v9 create readiness callback misuse

- **Surface:** Customer and Partner native map panels; shared Capacitor map adapter.
- **Observed:** Map creation could wait for its 12-second readiness timeout and destroy the native map before markers or pin interactions were initialized.
- **Root cause:** The adapter passed a second callback to `NativeMap.create(options, callback)` and awaited a Promise resolved only by that callback. The v9 API accepts a single options object; `NativeMap.create(options)` itself resolves with the ready map instance. The unsupported callback was never invoked.
- **Correction:** All three maintained adapters (shared, Customer, Partner) now await `NativeMap.create(options)` directly. Plugin mount failures are handled through the returned Promise rejection and existing screen-level fallback/cleanup.
- **Regression guard:** TaskBuddy Doctor now asserts the v9 one-argument readiness contract and exact parity between shared, Customer and Partner adapter copies. It fails if the unsupported callback pattern returns.
- **Verification:** On commit `2f850fbf748a7ff559ef05a3179e2976e630563a`, Security dependency-audit/Doctor job passed; Doctor reported the NativeMap readiness regression guard PASS and 0 failures. CodeQL and the three-app Android build were still running at the time of this entry. Real-device map-tile, pin-drag and lifecycle QA remains required.
- **Status:** Source fix committed; automated regression guard passed; end-to-end map/device acceptance remains IN PROGRESS.
- **Production impact:** No production migration, Edge Function deployment, PR merge, APK distribution or production deployment was performed.


## TB-SEC-20261216-001 — Mutable role metadata used in live-location authorization

- **Surface:** `taskbuddy-booking-live-location` Edge Function.
- **Observed:** Role selection read `user_metadata.taskbuddy_app` before checking the secure role list in `app_metadata`. The second check prevented the observed path from granting an unlisted role, but the authorization decision still depended on user-editable metadata.
- **Root cause:** The function selected its active role from mutable `user_metadata` instead of the trusted server-controlled `app_metadata.taskbuddy_role`.
- **Correction:** The function now derives role only from `app_metadata.taskbuddy_role` and verifies that role against `app_metadata.taskbuddy_roles`. TaskBuddy Doctor fails if the mutable claim returns.
- **Verification:** Security dependency-audit/Doctor job on commit `9bb0e1d426e555f63b08eca70126c6d9848d9312` passed the new authorization regression guard; CodeQL was still running at the time of this entry. Staging deployment/device test remains pending.

## TB-LOC-20261216-001 — Pending live-location consent could not be withdrawn

- **Surface:** Customer and Partner booking live-location controls.
- **Observed:** If one participant selected Share live location while waiting for the other participant, the request remained stored. There was no UI action to withdraw that pending request.
- **Root cause:** The Edge Function supported `consent`, `read`, `update` and `stop`, but no pending-session `withdraw` action; the app returned only a retry message.
- **Correction:** Added authenticated `withdraw` action. A participant can withdraw a pending request; both consent timestamps are cleared so the other participant must also start again. The Customer and Partner booking cards expose an inline Withdraw sharing request control—no separate consent popup. A participant-stopped session can be restarted only after both participants consent again.
- **Verification:** TaskBuddy Doctor checks the trusted app_metadata role, the `withdraw` endpoint action, helper parity and both app UI imports. The Doctor checks passed on commit `9bb0e1d426e555f63b08eca70126c6d9848d9312`; staging backend deployment and device test remain pending.

## TB-HOST-20261216-001 — Cloudflare Worker build failure (root cause not verified)

- **Observed:** Cloudflare reported that the TaskBuddy platform Worker production build failed on commit `1f9976a` and was not deployed; the private Founder Pages preview reported success.
- **Root cause:** NOT VERIFIED. The authenticated Cloudflare build log could not be retrieved in this session.
- **Required next step:** Inspect the exact build log in the Cloudflare dashboard before changing configuration or retrying deployment. Do not deploy Production as part of diagnosis.


## TB-MIG-20261216-001 — Staging migration version/file-name mismatch

- **Surface:** Staging Supabase migration history for Rule 198 booking live-location tables.
- **Observed:** The migration was applied with a requested name containing the original filename timestamp. Supabase recorded the execution-time version `20261215205713` and the supplied name `20261216100000_booking_live_location_tracking`, which did not match the original local filename version.
- **Root cause:** The migration tool generated its own version timestamp at execution time; the original local file timestamp was assumed to be preserved.
- **Correction:** The source migration file was renamed to `20261215205713_20261216100000_booking_live_location_tracking.sql`, matching the recorded Staging version and name. The follow-up index migration was applied and saved as `20261215205827_booking_live_locations_user_idx.sql`. TaskBuddy Doctor still referenced the old filename; Security run 49646164401 caught that stale required-file check. Doctor was corrected in commit `98addbb85e2877e7f8c50026032721b7f488d768` to require both new migration paths; the subsequent Staging workflow's Doctor step passed. No migration history rows were edited directly.
- **Verification:** Staging migration history now lists both exact versions. The live-location Edge Function is ACTIVE v1 with `verify_jwt=true`. This is Staging only; Production migration/function remain untouched.

## TB-PERF-20261216-001 — Live-location user foreign-key index

- **Observed:** Supabase Performance Advisor identified the new `booking_live_locations.user_id` foreign key as unindexed.
- **Correction:** Added `booking_live_locations_user_idx` on `user_id` in follow-up migration `20261215205827_booking_live_locations_user_idx`.
- **Verification:** A fresh Performance Advisor result no longer lists an unindexed foreign key for `booking_live_locations`. Its two indexes are reported unused because the Staging table has no location rows yet; retain them for expected booking lookups.
- **RLS note:** Supabase Security Advisor reports RLS enabled with no policies for both location tables. This is intentional: direct `anon`/`authenticated` grants are revoked, and the authenticated Edge Function accesses rows using service role only. Do not add client policies.


## TB-LOC-20261216-002 — First participant did not begin sharing after mutual consent

- **Surface:** Customer and Partner booking-card live-location controls and `taskbuddy-booking-live-location` Edge Function.
- **Observed:** The first participant's `consent` request correctly waited for the other participant. When the second participant consented, only the second app started its 15-second GPS update/read loop. The first app had already returned from its initial request and did not resume automatically. If one participant stopped or restarted the session, the other app could keep a stale local controller until a user action.
- **Root cause:** The client treated a pending mutual-consent response as a completed one-shot operation instead of keeping a status observer alive. The Edge Function had no read-only status action, and stop was not idempotent after a session had already ended.
- **Correction:** Added an authenticated read-only `status` action that reports mutual consent/session state only to the current booking participant. Customer and Partner clients now poll status while waiting and while tracking, start GPS updates automatically when both participants consent, and clear the local controller when the session ends or is reset. `stop` is now idempotent and deletes booking location points.
- **Regression coverage:** Added `scripts/test-booking-live-location.mjs` for (1) first participant auto-start after second consent, (2) pending request cancellation, and (3) remote stop detection. The Staging and Security workflows run these tests after TaskBuddy Doctor. Security run 49702056527 passed all four tests (4/4); Customer Staging job in run 49702056516 also passed Doctor and 4/4 tests. Partner Staging APK job also completed SUCCESS in run 49702056516. Latest artifacts: Customer 16955611918 and Partner 16954744709; both jobs reported Doctor 0 failures/0 warnings and 4/4 regression tests passed.
- **Deployment:** Edge Function version 3 is deployed to Staging only, ACTIVE with `verify_jwt=true`; deployed source was read back and matched GitHub exactly. Production remains untouched.


## TB-SEC-20261216-001 — Staging URL rewrite accepted partial-host matches

- **Surface:** `scripts/prepare-customer-staging.mjs` and `scripts/prepare-role-staging.mjs`.
- **Observed:** CodeQL reported incomplete URL substring sanitization because the Staging transform searched/replaced a Production Supabase URL as a substring. A URL containing that text in a path or under a different host could be modified even though it did not identify the Production Supabase origin.
- **Root cause:** The transform compared URL text rather than validating the parsed URL origin before rewriting.
- **Correction:** Both scripts now extract URL tokens, parse each candidate with the standard `URL` parser, and rewrite only when the parsed HTTPS origin exactly equals the approved Production Supabase origin. Post-transform checks also parse URL origins rather than relying on substring checks.
- **Verification:** Security run `49707166692` completed SUCCESS. CodeQL's prior inline findings on these two scripts are now resolved/outdated; Gitleaks and npm/Doctor/regression-test jobs passed. Staging APK run `49707162887` is still in progress at the time of this entry.
- **Release impact:** This fix improves build-time Staging isolation. It does not authorize or perform Production database migrations, Edge Function deployment, PR merge, or APK release.
