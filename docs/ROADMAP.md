## Current verified release checkpoint — 2026-12-23
**This section supersedes earlier CI/KYC checkpoint summaries below the previous version of this document.**

- Tested source head: `b697aba173a699d2924c31d74893d4aa7b749d07`. A later documentation-only commit updated the migration parity audit; no application source changed after the tested head.
- Booking OTP workflow PASS: isolated local Supabase clean reset and migration apply; booking OTP, Customer Gender, security catalog, Partner KYC, Partner offer eligibility, phone OTP final-state parity and 16-table realtime publication SQL regressions all PASS; Edge Function type-check PASS.
- Security workflow PASS: Gitleaks, npm audit and CodeQL.
- Android workflow PASS: Customer `v0.1.26`, Partner `v0.1.29`, Founder/Admin `v0.2.27` debug APKs built and uploaded. TaskBuddy Doctor and mobile-browser smoke passed for all three. Customer and Partner restricted Maps key injection passed.
- Android emulator install/launch and UI snapshot were SKIPPED because `TASKBUDDY_ANDROID_EMULATOR_CI=true` is not enabled on a KVM-capable runner. Physical-device startup, permissions, maps, back navigation and app lifecycle acceptance remain pending. Debug APK build success is not a startup-stability claim or signed production release.
- Production migration inventory: 98 ledger entries vs 77 candidate files; 30 Production-only names, 9 candidate-only names and 20 same-name timestamp differences. Four exact Production migrations restored; OTP chain and 20 feature/booking entries mapped to consolidated sources; realtime publication reconciled by a late idempotent migration. Timestamp pairs now classified as 11 whitespace-identical, seven formatting/comment-only, one consolidated OTP base and one historical Admin bootstrap seed difference.
- Remaining parity review: full final catalog comparison, candidate-only migration approval, and the documented `private.guard_booking_participant_updates` bike-ride completion behavior difference. Full migration/catalog parity remains BLOCKED.
- Customer/Partner login remains password-based. No OTP-only auth conversion was made.
- No Production database writes, migration repair/replay, Edge Function deploy, Cloudflare Production deployment, live payment/refund/payout activation or public APK distribution.
- PR #53 remains Draft/unmerged. Separate Cloudflare Worker build/entrypoint issue remains unresolved.
- Detailed evidence: [Production migration parity audit](operations/PRODUCTION_MIGRATION_PARITY_AUDIT_2026-12-23.md), [Partner KYC audit](operations/PARTNER_KYC_AUDIT_2026-12-23.md).

## Partner assigned-booking in-app map — implementation checkpoint (2026-12-19)

- Partner assigned-booking query already retrieves `address_snapshot`; Customer booking creation stores the selected map pin as `address_snapshot.latitude` and `address_snapshot.longitude`. The Partner UI now exposes an in-app map action only when both finite coordinates are present.
- The map uses the existing Capacitor Google Maps plugin, centers on the persisted booking pin, and shows the assigned service location. It does not fabricate a road route, distance, travel time or ETA.
- The optional “Show my location” action requests/uses device location only after a Partner tap, adds a one-time position to the map, and explicitly does not start background tracking or share coordinates with Customer/Admin.
- The existing `maps_provider` Admin feature control is checked before opening the map. Missing coordinates, disabled feature control, missing key, denied permission or map SDK failure retain the textual assigned-address fallback.
- Android build workflow now supports a separate Android-restricted `TASKBUDDY_MAPS_ANDROID_PARTNER` secret; it is injected into the generated Partner manifest and runtime config without committing the key.
- Release gate: add/verify a Google Maps Android key restricted to package `com.taskbuddy.partner` and the Partner signing certificate fingerprint, then rerun CI and verify map rendering on a physical Android device. Until that secret is configured, the Partner map intentionally reports that Maps is unavailable.
- Live road routing/ETA, navigation guidance, and Rule 198 live sharing remain separate unimplemented/disabled capabilities; do not represent the two-pin map as live tracking.

# TaskBuddy Implementation Roadmap

**Status:** Planned; phases are not complete until their exit criteria are verified.

## Phase 0 — Product truth and repository foundation
- [x] Confirm complete fresh rebuild and independent Supabase backend.
- [x] Confirm three distinct apps: Customer, Partner, Founder/Admin.
- [x] Record known product constraints and partial rule register.
- [ ] Recover exact historical text/status for all Rules 1–201 and subsequent additions.
- [ ] Resolve missing/contradictory requirements with owner.
- [ ] Approve architecture and initial design directions for each app.

**Exit:** Master rule register has complete source text and statuses; no pending/future rule is accidentally launch-enabled.

## Phase 1 — Engineering foundation
- [ ] Select and pin frontend framework/toolchain.
- [ ] Configure monorepo workspace, formatting, linting, type checking and CI.
- [x] Confirm Customer and Partner distribution: Google Play Store + direct APK.
- [x] Confirm delivery surfaces: Customer Android + public Customer Website; Partner Android only; private Founder/Admin Android + private Admin Website.
- [ ] Select and validate private/restricted Admin app distribution route; never publicly discoverable.
- [ ] Complete Customer Android + public Website from one canonical source, Partner Android only, and private Founder/Admin Android + private Admin Website.
- [ ] Complete authorized Founder/Admin modules, reports, controls and SAARTHI Business Manager in the private Android app.
- [ ] Add safe environment configuration and secret scanning.
- [ ] Add automated build/test pipeline.

**Exit:** All three apps build independently; CI catches type, lint and test failures.

## Phase 2 — New Supabase foundation
- [ ] Owner creates a new independent Supabase project.
- [ ] Configure environments, auth, redirect URLs and allowed providers.
- [ ] Design core schema from approved rules.
- [ ] Add migrations, constraints, indexes and seed data.
- [ ] Enable RLS and write role/resource policies.
- [ ] Create private storage buckets and policies.
- [ ] Add database/RLS tests and migration verification.

**Exit:** Fresh environment can be created from migrations; access tests prove isolation between roles.

## Phase 3 — Domain workflows
- [ ] Identity/profile and onboarding.
- [ ] Partner skills, eligibility, documents, verification and availability.
- [ ] Service catalogue and area-level launch controls.
- [ ] Booking creation, pricing quote, acceptance and state transitions.
- [ ] Work completion, evidence and Customer confirmation.
- [ ] Payments, refunds, Partner earnings and payouts, subject to approved provider/business rules.
- [ ] Support, dispute and safety workflows.
- [ ] Booking history, bills and feedback.

**Exit:** End-to-end workflows pass automated tests and manual acceptance tests.

## Phase 4 — Three application experiences
- [ ] Customer Android + public Website: shared discovery, booking, tracking, communication, history, billing and support.
- [ ] Partner App: onboarding, verification, availability, eligible requests, active work, earnings and support.
- [ ] Founder/Admin Android + private Website: same authorized verification queues, operations, pricing governance, bookings, support, safety, finance, reports and audit.
- [ ] Separate design systems and navigation.
- [ ] Android-first, accessible and low-bandwidth app UX for the selected app packaging target.
- [ ] Implement app crash/error/performance telemetry and release regression checks with privacy-safe data minimization.

**Exit:** Role-specific journeys work on real Android devices using the selected app packaging target; no cross-role data leakage.

## Phase 5 — Notifications and integrations
- [ ] Event catalogue and notification preferences.
- [ ] In-app notifications and unread/read state.
- [ ] Web push subscription lifecycle and delivery.
- [ ] Retry, deduplication and delivery observability.
- [ ] Email/SMS/other provider integrations only after provider and compliance decisions.
- [ ] Prominent exact service category in Partner request notifications.

**Exit:** Notification tests prove correct recipient, event, content minimization and duplicate handling.

## Phase 6 — AI assistance and operational intelligence
- [ ] Customer SAARTHI AI first: approved customer intents, authorized event trail, booking guidance and status explanations.
- [ ] Partner SAARTHI AI second: onboarding, eligibility, availability and active-work guidance.
- [ ] Founder/Admin SAARTHI AI third: proactive AI Business Manager with A-to-Z reports, department/work queue coordination, app-health monitoring, pre-complaint anomaly alerts, improvement suggestions, authorized task follow-up, escalation and outcome verification.
- [ ] Define typed event contracts, data minimization, retention and role-based access before production collection.
- [ ] Add end-to-end AI operations: observe, record, discover needs/gaps, detect, diagnose, recommend, safely execute approved low-risk tasks, verify and report.
- [ ] Add Customer/Partner app-health monitoring for crashes, login, booking, assignment, location/permissions, notifications, API/database/integration errors, latency and release regressions where observable.
- [ ] Add SAARTHI self-monitoring for model/tool health, failures, latency, cost limits, missed events and safe degraded operation.
- [ ] Add evidence-backed proactive recommendations and prioritized business/product gap reports; never claim coverage where telemetry is absent.
- [ ] Add traceable gap/recommendation queue; new rules, features and data collection remain awaiting Owner approval until explicitly approved.
- [ ] Categorization, summaries and operational recommendations.
- [ ] Internal routing/coordination only when approved and staffed.
- [ ] Human approval gates for high-impact actions.
- [ ] Audit trail for AI recommendation, human decision and outcome.
- [ ] Test role isolation, prompt-injection resistance, duplicate/stale events, permission denial and demo-mode isolation.

**Exit:** AI cannot independently execute prohibited high-impact actions.

## Phase 7 — Launch readiness
- [ ] Select initial launch categories and geographic areas.
- [ ] Verify Partner capacity, skills, eligibility, availability and equipment/licences.
- [ ] Verify backup capacity.
- [ ] Complete safety, privacy, legal and payment reviews.
- [ ] Run pilot and incident-response exercises.
- [ ] Complete production backup/restore and rollback test.
- [ ] Founder signs release checklist.

**Exit:** Only adequately staffed and verified category/area combinations are enabled publicly.

## Explicitly not launch-enabled by default

- Rule 197: Pending.
- Rule 198: Final — mutual Customer/Partner live location is limited to active bookings and stops on completion/cancellation.
- Rule 201 Furniture Assembly/Installation: Future/inactive.
- Utility bill payment: explicitly removed from scope; do not implement unless explicitly re-approved.
- Staff departments: inactive at initial launch unless separately approved.


## Confirmed platform delivery constraint

See [Platform Delivery Decision](product/PLATFORM_DELIVERY_DECISION.md). Customer Android + public Customer Website share one canonical source; Partner is Android-only; Founder/Admin has a private Android app + private Website behind Cloudflare Access. There is no public Partner Website. All surfaces share one backend with role-based access. Do not mark app delivery complete until Android builds and real-device checks pass.


## First implementation sequence (approved direction; no production data changes)
1. Read-only audit of current Customer app, auth hook, migrations, Supabase project and deployment configuration.
2. Choose and document the Android/web technology after checking compatibility with the existing HTML/CSS/JS Customer shell and required native location capabilities.
3. Build app shells and shared authenticated domain layer without enabling new production data collection.
4. Build Customer flows, then Partner flows, then unified private Admin app and website.
5. Add telemetry, role-isolated SAARTHI assistants and Admin Business Manager only after event contracts, access rules and retention are approved.
6. Run Android build, security, RLS, role-isolation and real-device tests; Owner approves app releases.


## Capacitor foundation checkpoint — 2026-12-10

**Android CI build milestone reached; physical-device and release gates remain.**
- [x] Add separate Capacitor workspace packages and initial Android app configurations for Customer, Partner and Founder/Admin.
- [x] Preserve the existing Customer HTML unchanged and copy it into the Customer Capacitor web-assets directory.
- [x] Create initial Partner and private Admin Android app shells.
- [x] Create initial private Admin Android shell; legacy website shell subsequently removed.
- [x] Add setup documentation and clean Capacitor web asset directories.
- [ ] Install and resolve workspace dependencies; generate lockfile.
- [x] Generate the three native Android projects in CI on demand.
- [x] Build unsigned debug APKs for Customer, Partner and Founder/Admin in CI.
- [ ] Run physical-device acceptance tests and prepare signed release APK/AAB.
- [ ] Implement real Customer/Partner/Admin authentication and server-enforced role permissions.
- [ ] Implement Partner workflows and the unified private Admin backend.
- [ ] Implement SAARTHI assistants and evidence-backed telemetry after data contracts and retention are approved.
- [ ] Complete security, privacy, accessibility, performance and release checks.

The initial Partner/Admin screens are non-functional shells. No production app publishing is claimed.


## Original integration candidate status — 2026-12-19

- PR #53 consolidates the original security, role UX/navigation, Customer Website map adapter and explicit permission-flow changes. It remains Draft/unmerged.
- Customer, Partner and Founder/Admin Doctor + mobile browser smoke passed. All three original-package debug APKs built and uploaded. Security and local Booking OTP/schema regression checks passed.
- Physical-device acceptance remains pending because emulator execution is disabled without a verified KVM runner. Customer Pages deployment and private Admin Cloudflare Access are not yet verified.
- Production Supabase, Cloudflare Pages and live financial/booking switches remain untouched. Do not treat CI APK builds as production release approval.


## UI, map and motion acceptance — 2026-12-19

- [x] Complete source-level Customer/Partner/Founder-Admin UI and navigation audit; record findings and acceptance matrix in `docs/operations/UI_UX_ANIMATION_AUDIT_2026-12-19.md`.
- [ ] Redesign Customer Home as a genuine in-app map-first, search-first experience while retaining manual-address fallback and the canonical shared Customer source.
- [ ] Verify Customer Website Places and native Android map picker independently with live keys, pin selection, reverse geocoding, denied permissions and failure fallbacks.
- [ ] Verify Partner real map/location/route/ETA separately from decorative route-progress UI; enforce booking-scoped explicit-consent tracking.
- [ ] Complete screen-by-screen Customer, Partner and Admin action, profile-folder, loading/empty/error/success and back-navigation acceptance.
- [ ] Standardize motion tokens and transitions; verify reduced-motion, accessibility, no clipping and low-end Android performance.
- [ ] Add automated navigation/visual regression and complete physical-device acceptance before marking UI/UX complete.

The source audit is not visual acceptance. The reference recording was not inspectable frame-by-frame during this audit. PR #53 remains Draft/unmerged; no Production deployment or live financial/booking activation is authorized by these audit tasks.


## Customer map-first home implementation — 2026-12-19

- [x] Recompose the canonical Customer home around search-first service location selection and existing in-app map/GPS controls.
- [x] Pass TaskBuddy Doctor and Customer mobile browser smoke after synchronizing the canonical dashboard module to the maintained Website/Android asset copy.
- [x] Retain manual address fallback and the existing Website Places/native Android map-picker adapters without requesting location permission automatically.
- [x] Remove duplicate service hero composition and keep Customer root/`www` entrypoints byte-identical.
- [ ] Verify Customer Website and Android with valid restricted Maps keys, map provider enabled, GPS granted/denied, map pin and reverse-geocoding scenarios.
- [ ] Complete visual review on physical Android devices and narrow mobile/web widths; tune based on screenshots/video frames when available.
- [ ] Implement and verify the separate Partner live-map/route experience; decorative route progress is not live navigation.

This is a code implementation checkpoint, not release or visual acceptance. CI run 50485413068 for the implementation commit was queued at documentation time. PR #53 remains Draft/unmerged; no Production deploy or live booking/payment activation was performed.


## Booking-linked live GPS foundation — implementation checkpoint (2026-12-27)

- Production Supabase migration `20261227105302_taskbuddy_booking_live_location_foundation` adds one latest-location row per active booking, authenticated participant-only SELECT under RLS, a Partner-only guarded RPC, and Realtime publication.
- Production Supabase migration `20261227105428_taskbuddy_booking_live_location_role_guard` makes the Partner role check explicit and rejects missing/unknown app roles.
- Partner app starts real device GPS updates for bookings in `assigned`, `partner_en_route`, or `in_progress`; it publishes through the guarded RPC, not direct table writes. GPS sharing is stopped on sign-out and stops when the booking leaves the active statuses.
- Customer My Bookings subscribes to the assigned booking's latest location and renders an in-app map marker when the Maps key is available. Booking changes refresh the tracking panel.
- Location rows are deleted automatically when a booking is completed/cancelled/disputed or the Partner assignment changes. No simulated coordinates are generated.
- Security validation confirmed RLS enabled, SELECT policy scoped to active booking participants, function security-definer status, and Realtime publication membership.
- Not yet release-complete: APK/CI build and physical-device end-to-end tracking test remain pending; background/foreground-service continuity is not yet implemented; road routing, ETA, rerouting, voice turn-by-turn navigation, 3D/photorealistic rendering, pickup/drop multi-point workflows, and Android Navigation SDK integration remain open. Do not label the overall Maps system complete until these gates pass.


## Partner native turn-by-turn navigation — source implementation checkpoint (2026-12-27)

- Partner assigned-booking map action now invokes a Capacitor native bridge and opens Google's NavigationFragment in-app.
- Native guidance requests real road routing from current device GPS to the verified booking pin; route failures are shown and never replaced by straight-line or fabricated directions.
- The camera follows device location in tilted perspective; voice guidance is enabled after Google confirms a route.
- Pickup/drop and delivery slugs request TWO_WHEELER routing; other jobs use DRIVING.
- Partner no longer bundles the Capacitor Google Maps plugin alongside Navigation SDK. CI injects Navigation SDK 7.9.0 into the generated Android project and verifies its dependency graph.
- Google Cloud Navigation SDK API enablement, billing, Terms acceptance, min SDK/API 24+, Google attributions, real-device routing tests, and background live-location behavior remain release gates. No production merge/deployment is implied.


### SDK toolchain compatibility decision (2026-12-27)

- Pinned Partner to Navigation SDK 7.9.0 and its compatible SupportNavigationFragment API to avoid forcing an unverified Android Gradle Plugin 9 / Gradle 9.1 toolchain migration into the Capacitor 9 app.
- Navigation SDK 8.0+ requires AGP 9.0.1, Gradle 9.1.0 and Kotlin 2.3.0; this is a separate toolchain migration and must not be smuggled into a feature build without its own validation.
- The 7.9.0 line still requires minSdk 24 and targetSdk 36+, which the generated Partner app is configured to meet.


## Customer live road route and ETA — source implementation checkpoint (2026-12-27)

- Added JWT-protected taskbuddy-booking-route Edge Function. It verifies Customer app role and booking ownership, requires an assigned active Partner, checks Admin maps-provider switch, validates saved Customer pickup pin and fresh assigned-Partner GPS, then requests a traffic-aware Google Routes API route.
- Google Routes key is read only from server environment variable GOOGLE_MAPS_ROUTES_API_KEY; it is never exposed to Customer or Partner APKs.
- Pickup/drop and parcel workflows request TWO_WHEELER; other service categories request DRIVE.
- Customer live map draws returned encoded road polyline and displays provider ETA/distance. It refreshes at most every 20 seconds and reports stale GPS, missing pin, disabled provider, missing server key, quota or no-route conditions without inventing straight-line directions.
- Deployment requires setting GOOGLE_MAPS_ROUTES_API_KEY as a Supabase Edge Function secret and enabling Routes API with billing in Google Cloud. Until then, live GPS marker remains separate from route/ETA and route is not falsely displayed.


## Founder-controlled live-location gate — implementation checkpoint (2026-12-27)

- Partner GPS publishing now requires all three Founder controls: maps_provider, live_location_tracking and partner_live_updates.
- Customer live-map subscription and route computation require maps_provider, live_location_tracking and customer_live_updates.
- If any control is off, the app displays a disabled state and does not start location publishing/subscription. No feature flag is silently enabled by client code.
- Partner Capacitor OTA version was synchronized with package version 0.1.30.


## Android Partner foreground GPS service — implementation checkpoint (2026-12-27)

- Native Partner GPS now starts an Android location foreground service while an active assigned booking is eligible and Founder controls permit tracking.
- The service publishes precise GPS, accuracy, heading, speed and capture timestamp through the existing server-guarded Supabase RPC, using the authenticated Partner access token and refresh flow. No service-role credential is shipped to the app.
- A persistent Android notification makes active location sharing visible to the Partner. Tracking stops when the app receives booking closure/assignment changes or the server rejects an inactive/unassigned booking.
- This foreground service supports backgrounding while Android keeps the service alive. Force-stop, device reboot/process-death recovery, battery-optimization behavior and real-device lifecycle tests remain release gates.
- Partner app version advanced to 0.1.31 / versionCode 32.


## Verified assigned pickup pin — implementation checkpoint (2026-12-27)

- Added a SECURITY DEFINER RPC that returns a booking's saved Customer pickup coordinates/address only to the authenticated Partner currently assigned to that active booking.
- Partner app now requests this pin through the RPC and uses it as the only navigation destination; missing or invalid coordinates block navigation rather than falling back to a guessed address.
- Customer road-route Edge Function now resolves the booking's saved customer_addresses row using both customer_address_id and the authenticated Customer ID, with address_snapshot only as a backward-compatible fallback.
- The additive SQL migration must be applied before Partner navigation can resolve saved pickup pins in production.


## Server-side live GPS feature-control enforcement — 2026-12-27

- The Partner GPS publishing RPC now independently checks maps_provider, live_location_tracking and partner_live_updates before accepting a coordinate.
- A client cannot bypass disabled Founder controls by calling the RPC directly.
- Production migration applied and the corresponding versioned SQL is committed with the maps feature branch.


## Partner Google Maps emergency navigation fallback — implementation checkpoint (2026-12-27)

- Every assigned booking with verified coordinates now exposes a separate "Open in Google Maps (backup)" action.
- If TaskBuddy's native in-app Navigation SDK launch throws an error, Partner UI automatically attempts to open Google Maps for the same verified booking destination.
- Android uses the Google Maps navigation URI when installed and falls back to Google Maps web directions if it is not installed.
- Browser sessions open Google Maps web directions. The fallback is independent of the TaskBuddy in-app maps feature switch, but never uses estimated or unverified coordinates.
- External Google Maps routing is a continuity fallback; it does not replace TaskBuddy booking status, OTP checks, or live-location sharing. The web URL requests driving directions; Google Maps may choose its available route mode.


## Partner floating TaskBuddy overlay for Google Maps backup — implementation checkpoint (2026-12-27)

- Native Partner Google Maps fallback now checks Android's `Settings.canDrawOverlays`; if permission is missing it opens the system "Display over other apps" settings page and tells the Partner to return and tap the backup action again.
- With permission granted, the native bridge starts a dedicated foreground overlay service before launching Google Maps. The floating card identifies TaskBuddy backup navigation and offers "Back to TaskBuddy" plus a hide action.
- Android manifest injection declares `SYSTEM_ALERT_WINDOW`, the Android 14+ special-use foreground-service permission, and the overlay service subtype. The service shows an ongoing notification while the floating card is active.
- The overlay does not automate or bypass booking state, OTP, payment, or completion. The user must explicitly grant Android overlay permission.
- Partner version advanced to 0.1.32 / versionCode 33.
- Still pending: CI/Doctor and Gradle build, Google Maps launch/overlay permission behavior on physical Android devices (including OEM battery management), process-death/reboot behavior, and Google Navigation API/billing/key authorization. Do not mark this feature release-ready until those checks pass.
