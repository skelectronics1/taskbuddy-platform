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
- [x] Confirm Customer and Partner Android apps plus private Founder/Admin Android app and private Founder/Admin website; no public Customer/Partner websites.
- [ ] Select and validate private/restricted Admin app distribution route; never publicly discoverable.
- [ ] Complete separate Customer, Partner, and private Founder/Admin Android apps.
- [ ] Complete authorized Founder/Admin modules, reports, controls and SAARTHI Business Manager in the private Android app.
- [ ] Add safe environment configuration and secret scanning.
- [ ] Add automated build/test pipeline.

**Exit:** All three Android apps build independently; the private Founder/Admin website is access-controlled and separately verified. CI catches type, lint and test failures.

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
- [ ] Customer App: discovery, booking, tracking, communication, history, billing and support.
- [ ] Partner App: onboarding, verification, availability, eligible requests, active work, earnings and support.
- [ ] Founder/Admin App: verification queues, operations, pricing governance, bookings, support, safety, finance, reports and audit.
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

- Rule 197: Unreconciled — the AI-first Partner training-content direction is a user constraint, but the full revised wording lacks explicit approval provenance.
- Rule 198: Live-location sharing for an active booking is a confirmed feature requirement, but its historical global Rule ID mapping is Unreconciled because legacy sources also assign Rule 198 to Public Partner Search.
- Rule 201: High-level AI-first Partner Recruitment Intelligence direction is confirmed; exact historical wording and detailed filters/thresholds remain unrecovered/deferred. No recruitment module is operational.
- Furniture Assembly/Installation: Future/Inactive as a separate service item; do not merge it into Rule 201.
- Rule 202: Proposed/Pending.
- Utility bill payment: explicitly removed from scope; do not implement unless explicitly re-approved.
- Staff departments: inactive at initial launch unless separately approved.


## Confirmed platform delivery constraint

See [Platform Delivery Decision](product/PLATFORM_DELIVERY_DECISION.md). Customer and Partner are Android apps; Founder/Admin has a private Android app and a private Admin website. No public Customer/Partner websites. All apps and the private Admin website share one backend with role-based access. Android APKs are the current priority; Admin website delivery follows later/manual. Do not mark app delivery complete until Android builds and real-device checks pass, and do not mark the Admin website complete until access-control and signed-out tests pass.


## First implementation sequence (approved direction; no production data changes)
1. Read-only audit of current Customer app, auth hook, migrations, Supabase project and deployment configuration.
2. Choose and document the Android/web technology after checking compatibility with the existing HTML/CSS/JS Customer shell and required native location capabilities.
3. Build app shells and shared authenticated domain layer without enabling new production data collection.
4. Build Customer flows, then Partner flows, then unified private Admin app; complete the private Admin website in the later/manual delivery phase.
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


## Delivery scope correction — 15 December 2026

The older Android-only/no-website statements in this roadmap are superseded. The authoritative delivery scope is Customer Android app, Partner Android app, private Founder/Admin Android app, and private Founder/Admin website. Customer/Partner public websites are excluded. Current sequence is Android APKs first and private Admin website later/manual. This correction does not authorize a live deployment; explicit approval and verified release/access-control evidence remain mandatory.


## Current delivery checkpoint — 16 December 2026
This checkpoint supersedes any older phase-status assumptions above. It records verified state, not a declaration of completion.

### Repository and CI
- PR #26 `rules-alignment-implementation` remains OPEN and UNMERGED. Latest code/QA audit head: `d97bb8b`; subsequent commits on this branch are documentation-only. PR #26 remains OPEN and UNMERGED. No merge, production deployment or APK release was performed.
- On preceding code/QA head `d97bb8b`, Extended Quality Gates passed (read-only live Supabase catalog scan, Edge Function TypeScript checks, imports/assets/feature-map/migration checks); Booking OTP type-check passed; PostgreSQL 17 privilege regression passed in a disposable test database; Security checks passed (Trivy, ClamAV, secret scan, CodeQL and npm audit).
- The Android APK workflow for that head was cancelled. The latest docs-only head has no associated workflow run. Do not claim current APKs or device E2E are ready.
- The local Meta-Scanner Run All previously reported 6 local scanners passed, 5 external and 5 unavailable. This is not full registry coverage.

### Environment and booking readiness
- Staging (branch APK target) has zero active service areas, zero active service categories, zero enabled area controls, zero Partner profiles and zero Partner service/area mappings. Global booking is disabled. It cannot execute a booking E2E until approved staging fixtures exist.
- Production has one active service area (Patna), eight active service categories and Hospital Assistance enabled for that area; global booking is enabled, but Partner profiles and Partner service/area mappings are zero. Customer UI and database booking guards do not require Partner coverage before accepting the request. This conflicts with the approved rule to keep bookings paused until sufficient verified Partner coverage exists.
- No live booking switch was changed. Keep real booking launch paused until the Founder-approved coverage condition is met.

### Core product blockers
- Customer/Partner Auth source correction is committed on PR #26 branch: signup uses verified mobile OTP + user-chosen password; login uses email/mobile + password; Google remains disabled. CI/Auth-session E2E pending. Production and staging function inventories still differ.
- Partner KYC provider is OFF; training completion is not enforced before job acceptance. Verified legal name/DOB/address are not synchronized into locked Partner profile fields; Partner DOB can be changed through direct authenticated UPDATE.
- All eight service-category workflow configs are empty. Service-specific forms, Partner instructions and server-side validation are not complete.
- Rewards/referral/leaderboard, Safety Center, booking-scoped Work Chat, Partner delay/cancel/no-show exception flow, push notifications, AI recruitment and automatic cash-credit-limit increases are not operational.
- SAARTHI is optional and OFF; provider configuration is missing in production and its function is absent from staging.
- Production leaked-password protection is disabled. Booking participant UPDATE guards protect many core fields but leave residual metadata/service-form columns without explicit allowlist protection.

### Release gate
The three Android apps are **not ready for end-to-end booking tests**. First reconcile Auth, secure booking update allowlists, align staging migrations/functions, seed approved staging area/service/Partner fixtures, enforce KYC/training, populate service workflows, then run Customer → Partner → Admin device E2E. Admin website access/parity and production release gates remain separate verification steps.


