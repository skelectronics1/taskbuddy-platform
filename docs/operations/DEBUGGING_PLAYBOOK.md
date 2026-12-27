## Partner assigned-booking in-app map — implementation checkpoint (2026-12-19)

- Partner assigned-booking query already retrieves `address_snapshot`; Customer booking creation stores the selected map pin as `address_snapshot.latitude` and `address_snapshot.longitude`. The Partner UI now exposes an in-app map action only when both finite coordinates are present.
- The map uses the existing Capacitor Google Maps plugin, centers on the persisted booking pin, and shows the assigned service location. It does not fabricate a road route, distance, travel time or ETA.
- The optional “Show my location” action requests/uses device location only after a Partner tap, adds a one-time position to the map, and explicitly does not start background tracking or share coordinates with Customer/Admin.
- The existing `maps_provider` Admin feature control is checked before opening the map. Missing coordinates, disabled feature control, missing key, denied permission or map SDK failure retain the textual assigned-address fallback.
- Android build workflow now supports a separate Android-restricted `TASKBUDDY_MAPS_ANDROID_PARTNER` secret; it is injected into the generated Partner manifest and runtime config without committing the key.
- Release gate: add/verify a Google Maps Android key restricted to package `com.taskbuddy.partner` and the Partner signing certificate fingerprint, then rerun CI and verify map rendering on a physical Android device. Until that secret is configured, the Partner map intentionally reports that Maps is unavailable.
- Live road routing/ETA, navigation guidance, and Rule 198 live sharing remain separate unimplemented/disabled capabilities; do not represent the two-pin map as live tracking.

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


## 2026-12-18 — Customer location control hidden on home screen

**Symptom:** Customer opened the app and could not see a current-location action on the home/booking experience.

**Root cause:** The Customer GPS button was hidden whenever the Admin-controlled maps_provider feature switch was OFF. This incorrectly coupled native one-time GPS permission/current-position capture to embedded Maps provider availability. The switch is for map-provider-dependent features; it must not hide the independent user-initiated GPS action.

**Fix on branch feat/premium-ui-location-experience-20261218:**
- Added a visible Customer home location card with current GPS action, manual area/address entry, selected-location state and external Google Maps handoff.
- Customer GPS action uses the installed Capacitor Geolocation plugin on Android and browser geolocation on supported web previews. It checks current permission state and requests permission only after a user taps the location action.
- App-open permission checks do not trigger an OS prompt. Manual address entry remains available if permission is denied or GPS is unavailable.
- A new GPS point clears previously entered address text so stale address data cannot be silently paired with new coordinates. A complete, matching service address and six-digit PIN remain required before booking.
- Partner app checks permission state on app open and exposes a user-initiated GPS readiness action. This action does not transmit or persist coordinates and is not a replacement for Rule 198 mutual booking tracking.
- Customer bottom navigation now opens Home, Bookings, Support and Profile. Customer booking creation now shows a review summary and requires a separate explicit confirmation before inserting the booking.

**Regression coverage added:**
- TaskBuddy Doctor verifies native geolocation dependencies, app-open permission checks and explicit user-initiated GPS actions in Customer and Partner.
- Shared browser smoke checks Customer location controls, manual address-to-booking synchronization, map handoff, Customer navigation and Partner navigation.
- Generated apps/*/www/index.html entry points must be byte-for-byte synchronized from the canonical app source.

**Remaining acceptance gates:** physical Android permission/GPS testing; Google Maps SDK key restrictions and tile rendering; interactive pin picker; Places autocomplete/reverse geocoding; Routes/ETA; Rule 198 consent/lifecycle E2E; full role-screen visual acceptance. Do not claim those items complete based on this fix.


## Customer Support text contrast regression — 2026-12-18

**Observed:** On a real Android screenshot, the Customer Support panel rendered a light surface while its heading, field labels and empty-history text inherited near-white foreground colors. Inputs also inherited the global dark-surface treatment. This made labels and form content difficult to read despite the panel itself rendering.

**Root cause:** The Customer dashboard uses a light `.demo-view` surface inside a dark global theme. Global `h1/h2/h3`, body text and input rules were applied after the legacy light-panel rules and were not overridden with component-scoped foreground/background tokens.

**Fix:** Added scoped dark foreground colors for support headings/labels/history, white input surfaces with dark text, readable placeholder colors, visible focus rings and narrow-screen control sizing. Added an automated browser regression check for computed foreground/background contrast (WCAG AA 4.5:1) on support labels, heading and input text.

**Acceptance:** Re-test the Customer Support view on Android at narrow widths; verify the entire label, placeholder, typed text, request history, submit button and bottom navigation remain readable and are not clipped. This screenshot-specific fix does not certify every screen; apply the same contrast and clipping audit across Customer, Partner and Founder/Admin.


## Video-referenced mobile navigation and lifecycle checks — 2026-12-18

**Expected interaction:** the supplied portrait recording demonstrates a service-discovery home, persistent bottom navigation, profile/account sections, nested detail screens and predictable Back behaviour. TaskBuddy must use its own approved service categories, content, identity and role-specific workflows.

**Automated checks:**
- Customer: Home, Bookings, Support and Profile each switch to their own screen; active tab state updates; browser/native history returns to the previous screen; Customer Centre nested Back returns to Profile.
- Partner: Home, Jobs, Bookings, Earnings, Profile and Support each show their own content panel; Back returns to the prior screen.
- Founder/Admin: authorized module navigation retains its stack; Back returns to the previous module and Home returns to Overview.
- Shared lifecycle bridge loads for each role, route/scroll snapshots are safe, and no password/OTP/file values are written to storage.
- Run TaskBuddy Doctor, browser smoke at 320/360/390/430 CSS-pixel widths, and the complete Customer/Partner/Founder Android CI matrix.

**Manual Android test matrix:**
1. Open a nested screen, press Android Back once, and confirm the previous in-app screen appears without a reload.
2. Open a form, enter non-secret draft details, press Android Home, wait, then return from Recent Apps; confirm the same screen, scroll position and in-memory form values remain.
3. Repeat with network disconnected/reconnected; background refresh must not navigate backwards, erase the draft or duplicate a request.
4. Open/close the keyboard on a narrow device; focused fields and submit controls remain visible above bottom navigation and system insets.
5. Repeat with reduced-motion enabled and verify no critical information depends on animation.
6. Force-stop/relaunch only as a separate process-death case: safe route/scroll may restore, but credentials, OTPs and uploaded files must not be restored from convenience storage.

**Status:** source-level implementation is in Draft PR #53. Automated CI passed on code head `8e7c9f35181e5b874c388e91fbf114928bd29ff3`; emulator execution was skipped due to no verified KVM runner. Physical-device acceptance remains pending.


## Android CI emulator/KVM failure — 2026-12-18

**Observed:** Customer, Partner and Founder/Admin Gradle APK compilation completed successfully, and the mobile browser smoke passed. All three matrix jobs then failed at emulator boot with `adb: device 'emulator-5554' not found` and `Timeout waiting for emulator to boot`.

**Verified root cause:** GitHub-hosted runner logs report `/dev/kvm` is unavailable to the runner user, followed by `x86_64 emulation currently requires hardware acceleration!`. The workflow had explicitly set `disable-linux-hw-accel: false`, forcing an x86_64 emulator that cannot start without KVM. This is runner capability/configuration, not an app or Gradle compile defect.

**Permanent CI isolation:** APK compilation and APK artifact upload must not depend on a GitHub-hosted emulator. The emulator install/launch/snapshot steps are now opt-in via repository variable `TASKBUDDY_ANDROID_EMULATOR_CI=true`; enable it only on a runner whose `/dev/kvm` availability and permissions have been verified. Default CI still runs Doctor, browser smoke, Capacitor sync and Gradle build, then uploads the debug APKs.

**Release boundary:** A skipped emulator check is not a passed native runtime test. Before production/Play Store release, run the install/launch/crash/UI acceptance suite on a KVM-enabled emulator runner or real Android devices and record the evidence. Do not convert the optional emulator check into an unconditional success or claim native acceptance from a successful APK compilation.

**Regression checks:** Verify all three role APK artifacts upload even when emulator validation is disabled; verify setting the opt-in variable on a KVM-capable runner executes install/launch/snapshot; verify a real emulator failure remains visible as a failed native validation.

## Customer/Website map integration — duplicate platform flag (2026-12-19)

**Symptom:** TaskBuddy Doctor reports `Identifier 'isNativeCustomerApp' has already been declared` while parsing the Customer inline module script.

**Root cause:** The Customer source already declared the native-platform flag in the inherited mobile UX branch. The Website Maps integration added a second declaration instead of reusing the existing value.

**Fix:** Keep a single top-level `isNativeCustomerApp` declaration, derive the `tb-native-app` / `tb-web-app` document classes from it, and synchronize the generated Customer Website entry point from `apps/customer/index.html`.

**Regression coverage:** TaskBuddy Doctor parses all Customer inline module scripts and checks that the Customer Website map adapter is present, synchronized into `www`, included by the version builder, and uses only in-app map controls. The first failed integration run is evidence of the regression; corrected-head TaskBuddy Doctor passed on `8e7c9f35181e5b874c388e91fbf114928bd29ff3`.


**Permission prompt ordering:** The Customer first-open explainer's explicit Allow action must call `requestCustomerStartupLocationPermission()` directly. Do not gate the OS/browser permission prompt on a Supabase feature-control read, because the explainer can appear before sign-in. The prompt result is not persisted or shared. Actual GPS/map selection remains gated by the Admin-controlled `maps_provider` flag. Not now must continue to manual address entry.


## Customer browser smoke — map action no longer uses an external URL (2026-12-19)

**Symptom:** Playwright failed at the Customer location test when it called `.includes()` on a null `href` from `#customerOpenHomeMap`.

**Root cause:** The old smoke test still expected the former external Google Maps URL. The approved Customer UI now uses an in-app button with no `href`, so the old assertion was stale rather than a production UI regression.

**Fix:** Assert that the location action is a button and has no `href`; verify GPS selection through the TaskBuddy location hint. In the offline smoke harness, stub only the `maps_provider` feature-control read as enabled while continuing to abort all other Supabase requests.

**Regression coverage:** Customer contract includes the Website map search input and map container. Corrected-head Customer browser smoke passed on `8e7c9f35181e5b874c388e91fbf114928bd29ff3`.


## Partner permission overlay intercepts browser smoke clicks (2026-12-19)

**Symptom:** Playwright times out clicking `#partnerUseCurrentLocation`; the first-open `#partnerPermissionIntro` dialog and `#taskbuddy-splash` intercept pointer events.

**Root cause:** The browser smoke harness was written before the Partner first-open permission dialog was added. It removed older overlay selectors but did not dismiss the new permission dialog or startup splash.

**Fix:** Remove the transient splash in the offline harness, wait for `#partnerPermissionIntro`, click the real `Not now` control, and wait for the dialog to close before continuing. Keep the production permission prompt unchanged.

**Regression coverage:** Assert the Partner permission dialog, Allow button, Not now button and status region exist; exercise Not now; then continue with Partner GPS/navigation smoke. Corrected-head Partner browser smoke passed on `8e7c9f35181e5b874c388e91fbf114928bd29ff3`.


## Android emulator step cannot find an already-built APK (2026-12-19)

**Symptom:** Gradle `assembleDebug` succeeds, but the optional emulator step fails at `test -s "$APK"` because the relative path is resolved from a different working directory.

**Root cause:** The emulator action's working-directory hand-off is not guaranteed to remain at the repository root.

**Fix:** Resolve the APK with `$GITHUB_WORKSPACE/apps/${{ matrix.app }}/android/app/build/outputs/apk/debug/app-debug.apk` before checking/installing it. This absolute-path correction is ported from PR #48.

**Release gate:** Emulator execution remains disabled on GitHub-hosted runners without verified KVM access. Do not infer emulator acceptance from a successful Gradle build; physical-device testing is still required.


## Original integration candidate — final automated checks (2026-12-19)

- Customer, Partner and Founder/Admin TaskBuddy Doctor checks passed.
- Customer, Partner and Founder/Admin mobile browser smoke checks passed.
- Customer v0.1.26, Partner v0.1.29 and Founder/Admin v0.2.27 debug APK builds passed and artifacts were uploaded.
- Secret scan, npm dependency audit and CodeQL passed. Booking OTP Edge Function type-check, isolated local migration reset, Booking OTP SQL, Customer Gender SQL and read-only security catalog audit passed.
- The emulator install/launch step was skipped because no GitHub runner with verified KVM is configured. Do not mark physical-device acceptance complete.
- Live Production E2E, Pages deployment, private Admin Access, external provider activation and live financial/booking testing remain release gates.


## 2026-12-19 — Customer dashboard module source/www parity

**Symptom:** TaskBuddy Doctor failed on the first map-first Customer UI commit with `Customer module source/www copy missing or out of sync: modules/dashboard/customer-dashboard.js`.

**Root cause:** The canonical dashboard module was updated under `apps/customer/modules/dashboard/` but its maintained static Website/Android asset copy under `apps/customer/www/modules/dashboard/` was not synchronized. The Customer HTML entrypoints themselves remained identical; the module parity contract is checked separately.

**Fix:** Copied the canonical module byte-for-byte to the `www` module path. The synchronization commit is `358942b7f9bd517245efd04fb1de90cd41504c36`. A new three-app Android CI run (50485516519) was queued for the synchronized source. Do not bypass this parity check; future Customer module changes must update both paths or use the approved build synchronization mechanism.

### Partner Verification & Skills smoke test false failure — 2026-12-19
- Symptom: Partner browser smoke failed with “Partner Verification & Skills must contain KYC, live photo, skills and vehicle RC only inside its dedicated screen.”
- Root cause: the test asserted visibility for `#essentialSkillsSection` and `#vehicleRcCard` even though Skills/RC content is legitimately conditionally hidden until the partner state/eligibility data loads. The implementation had moved the nodes under the new Verification & Skills screen correctly.
- Fix: assert DOM containment within `[data-partner-profile-screen="verification"]` and visibility of the parent screen; do not force conditional child content visible.
- Regression: `scripts/taskbuddy-browser-smoke.mjs` now checks placement and parent screen state. Re-run full Partner browser smoke and APK build before acceptance.


## 2026-12-20 — Customer signup PII storage / CodeQL alerts #26–#29
- Root cause: Customer signup code wrote pending name, date of birth, gender and email into browser `localStorage`; the same code exists in the Customer Website source and generated Customer Android web mirror.
- Fix: keep pending signup profile/email in page memory only; remove the plain-text storage writes and clear legacy `taskbuddy_pending_customer_profile` / `taskbuddy_customer_pending_email` values left by earlier builds.
- Regression review: verified both Customer HTML files are byte-identical and neither writes or reads those signup PII keys. Existing non-PII UI preferences remain unchanged.
- Validation: Security, Android APK and Booking OTP workflows were triggered for the updated PR head; CodeQL and build results are pending. Do not mark alerts resolved until GitHub CodeQL reports the updated PR analysis clean.

## 2026-12-20 — Customer invisible text and Profile navigation runtime error

**Observed:** Customer reported text becoming invisible across screens and a runtime exception while opening My Profile: `Cannot read properties of null (reading 'addEventListener')`. The Rapido reference recording in the Library was reviewed; it demonstrates map-first discovery, persistent bottom navigation, nested profile destinations and predictable Back navigation.

**Verified source defect:** Customer `show('dashboard')` attempted to bind a click listener to `#tbExploreServices` every time Dashboard was shown. That element is not present in the current Customer markup, so the unguarded call dereferenced null and could stop the screen initialization path. Replaced it with a null-safe, one-time binding and a null-safe scroll target.

**Contrast remediation:** Added a Customer-wide contrast safety net for light content surfaces, profile workspace, bookings, support, cards, form controls, placeholders, links and fixed bottom navigation. Added a Partner-wide contrast safety net for home, workspace, nested profile folders, form controls and navigation. Existing brand-specific surfaces retain their explicit styling.

**Mirroring:** Updated `apps/customer/index.html` and `apps/customer/www/index.html` with identical content so Customer Web and Android WebView remain aligned. Partner Android source updated separately.

**Verification still required:** Run TaskBuddy Doctor, Customer/Partner mobile browser smoke, contrast assertions on all screens and nested profile folders, console-error capture, Customer/Partner APK builds, and physical Android acceptance. These source edits do not by themselves certify every screen or device.

**Map boundary:** The current implementation includes a native Customer map picker and a web Google Maps/Places adapter, plus a Partner assigned-booking map using saved address coordinates. Google Maps key injection, Places autocomplete, tile rendering and Partner native map rendering still require valid restricted keys and physical-device checks. Do not claim live road routing, ETA or continuous tracking from the pin map.
