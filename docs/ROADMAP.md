## Candidate CI and Android build verification — 2026-12-23

- Candidate head `365bd61fc4bc94ad71b9cef0711c00ed3b15baa6`: Security workflow PASS (Gitleaks, CodeQL, TaskBuddy Doctor, static web bundles, high/critical npm audit).
- Isolated local Supabase workflow PASS: migration reset, booking OTP, Customer Gender, read-only security catalog and Partner KYC mandatory-manual-review SQL regression; Booking OTP Edge Function type-check PASS.
- Android CI PASS: Customer `v0.1.26`, Partner `v0.1.29`, Founder/Admin `v0.2.27` debug APKs built and uploaded; TaskBuddy Doctor and mobile-browser smoke passed for all three. Restricted Customer and Partner Maps key injection steps passed. Artifact workflow: [Android debug APK run 51261211690](https://github.com/skelectronics1/taskbuddy-platform/actions/runs/51261211690).
- Emulator install/launch and UI snapshot steps were skipped for all three apps. This does not establish Android startup stability or physical-device acceptance; debug APKs are not signed production releases.
- Full read-only migration inventory comparison found 98 Production ledger entries vs 72 candidate files: 34 Production-only names, 8 candidate-only names, and 20 same-name timestamp mismatches. This supersedes the earlier incomplete four-version gap assessment. Four latest Production SQL sources were restored verbatim; notification schema foundation was reconstructed from Production catalog metadata after clean-reset exposed its absence. Full SQL-content/dependency mapping remains BLOCKED. See [Production migration parity audit](operations/PRODUCTION_MIGRATION_PARITY_AUDIT_2026-12-23.md). Separate Worker build/entrypoint remains unresolved; do not deploy it.
- Production Supabase, Cloudflare Production, payment/refund/payout switches and public APK distribution remain untouched. PR #53 remains Draft/unmerged.
- Current Production KYC/RC Edge Function inventory was checked read-only: active `taskbuddy-kyc-rc-verify` has `verify_jwt=true`, validates the Supabase user token and Partner role, and submits two-wheeler RC verification to APITxT for Admin review. Confirm exact client invocation and physical-device journey before release.
- Detailed KYC evidence and status register: [Partner KYC audit — 2026-12-23](operations/PARTNER_KYC_AUDIT_2026-12-23.md).


## Partner KYC security / activation checkpoint (2026-12-23)

- Candidate-only fixes added for transactional identity/live-photo/KYC-case decision audit, audit resource allowlist alignment, Admin KYC case decisions, and mandatory manual KYC approval when the external provider is OFF, plus verified legal name/DOB/address checks in provider mode.
- Candidate regression SQL is wired into the isolated local Supabase CI workflow.
- Partner KYC SQL regression and Security workflow passed on the prior candidate head. Four Production-applied migration sources have since been restored exactly from the Production migration ledger to the candidate; clean-reset CI verification is pending.
- Production remains unchanged; no migration replay, merge, deployment or KYC-provider activation performed.
- Detailed evidence and status register: [Partner KYC audit — 2026-12-23](operations/PARTNER_KYC_AUDIT_2026-12-23.md).

## Partner KYC security / activation checkpoint (2026-12-23)

- Candidate-only fixes added for transactional identity/live-photo/KYC-case decision audit, audit resource allowlist alignment, Admin KYC case decisions, and mandatory manual KYC approval when the external provider is OFF, plus verified legal name/DOB/address checks in provider mode.
- Candidate regression SQL is wired into the isolated local Supabase CI workflow.
- CI is pending. Four Production-applied migration sources are absent from the candidate migration tree; exact migration parity must be reconciled before any deployment.
- Production remains unchanged; no migration replay, merge, deployment or KYC-provider activation performed.
- Detailed evidence and status register: [Partner KYC audit — 2026-12-23](operations/PARTNER_KYC_AUDIT_2026-12-23.md).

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
