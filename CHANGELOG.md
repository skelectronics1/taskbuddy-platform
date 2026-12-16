# TaskBuddy Changelog

## 0.2.18 — Department Admin RBAC preview (2026-12-13)
- Added Super Admin-only Department Admin invitations, access suspension and revocation.
- Added department-specific, read-only RLS permissions and aggregate-only Reports endpoint.
- Added verified-email first setup and User ID/password login for Department Admin accounts.
- Sensitive actions remain Super Admin-only; payment/payout execution and provider-backed KYC remain pending.


All apps use the same release number unless a platform-specific release is recorded below. Each app displays its version on the sign-in/start screen.

## 0.1.0 — Preview foundation

**Release channel:** Preview / internal testing  
**Backend:** Supabase project `pmfsdxdtaeoahibvcqnx`

### Customer Android
- Customer signup and Google authorization UI foundation.
- Supabase Auth client configured for the TaskBuddy project.
- Customer profile persistence foundation.
- Demo mode is explicitly temporary and does not save real bookings or data.

### Partner Android
- Separate Partner app shell and Supabase client configuration.
- SAARTHI UI foundation; Partner authentication and role provisioning are not yet enabled.

### Founder/Admin Android
- Private Founder Google sign-in foundation.
- Founder role bootstrap uses the protected Supabase Edge Function.
- SAARTHI Admin interface foundation.

### Android-only delivery
- Customer, Partner, and private Founder/Admin are Android apps only. Website and Cloudflare deployment surfaces removed.
- Uses the same Supabase project and Founder/Admin identity as the Admin Android app.
- Security headers and protected Founder bootstrap flow included.

### Backend and security
- Supabase Auth, customer profile and SAARTHI schema foundations.
- RLS and private attachment storage policies.
- `bootstrap-founder-admin` and `saarthi-chat` Edge Functions deployed with JWT verification.

### Not included in this preview release
- Live bookings, Partner onboarding and role provisioning.
- Real AI replies until the OpenAI API key/billing is configured.
- SMS OTP delivery, payment gateways, Maps API, push notifications and KYC issuer verification.
- Production release signing and Play Store publication.

## Versioning policy
- **MAJOR**: incompatible or breaking changes.
- **MINOR**: new user-facing features.
- **PATCH**: bug fixes and security corrections.
- Android Play Store releases must increment `versionCode`; debug preview builds keep the current internal code.
- Every release must include date, app, version, changes, fixes and pending limitations here.

## 2026-12-16 — Original Customer/Partner booking experience

- Added the first original synthesized sound-cue engine and local Sound on/off control to Customer and Partner app sources.
- Added build synchronization and TaskBuddy Doctor checks for the new experience modules.
- This increment does not complete native Google Maps, live map rendering, routing/ETA, background location, the full sound library, or 3D assets. Production migration/deployment, merge and release remain unperformed.

## 2026-12-16 — Native Maps implementation foundation

- Added Capacitor 9-compatible native map plugin dependency for Customer and Partner only.
- Added draggable Customer booking destination pin picker and Partner live participant map panel.
- Added environment/secret-based Android Maps manifest configuration and build integration; no API key is stored in repository source.
- Maps require the Owner to configure the GitHub Actions repository secret and complete package/SHA-1 restriction plus Android device QA. Places, reverse geocoding, Directions/ETA, background location, complete 3D and full event sound library remain pending.
- No production migration/deployment, PR merge or APK release.

## 2026-12-16 — Customer and Partner live map UI increment

- Added Customer-side live participant map and Partner-side live participant map panels, plus cleanup/show/hide lifecycle handling.
- Added native map readiness timeout handling, feature-control gating and subtle 3D progress motion with reduced-motion support.
- ETA remains unavailable until verified route data is integrated; no estimate is fabricated.
- Mutual in-app location consent is still present pending the approved terms-based acceptance design. No production changes, merge or release.

## Booking event sound wiring increment (2026-12-16)

- Customer now plays the booking-placed cue only after the booking insert succeeds; matching/assignment, en-route, work-start, completion and recognized paid/advance-paid state transitions are mapped to sound cues when a prior state exists in the active app session.
- Partner maps en-route, work-start and completed status transitions to corresponding cues. The existing 4-second same-message deduplication remains active.
- This is partial event-driven wiring. Payment success still depends on the booking row's verified payment_status transition, and the current sandbox payment UI is not proof of a production gateway/webhook. Assignment events loaded on first app launch do not replay historical cues. All other event-specific sounds and native Android notification channels remain pending.


## 2026-12-16 — Partner incoming-order sound
- Added a distinct, warm major-key Partner new-offer alert phrase with a clearer, higher-presence envelope and one controlled repeat.
- New offer IDs are detected on live offer refresh/Realtime-triggered refresh; first-load and already-visible offers stay silent, preventing historical/repeated alerts.
- The Partner sound toggle remains available and now previews the Partner order tone when sound is enabled.
- Sound remains subject to Android/device media and notification volume; the app does not force system volume. Background/terminated-app push sound remains gated on the separate FCM delivery foundation and device validation.


## 2026-12-16 — CI source/www parity regression diagnosis and correction

- Diagnosed Security checks Doctor failures: the Doctor compared maintained Customer/Partner source against stale `www/` copies because it ran before the static build synchronization step.
- Reordered the Security workflow to build/synchronize Customer, Partner and Admin static bundles before running the read-only Doctor. This is a CI ordering correction, not a deployment.
- Follow-up acceptance: verify the next Security workflow run reports zero Doctor failures; separately inspect and remediate the two new high-severity CodeQL alerts before considering the security gate complete.


## 2026-12-16 — NativeMap v9 readiness correction

- Fixed a native map initialization bug: the adapter had passed an unsupported second callback to `NativeMap.create` and waited on a Promise that could never resolve.
- Shared, Customer and Partner adapters now await the plugin's `NativeMap.create(options)` Promise directly.
- Added a TaskBuddy Doctor regression guard for the v9 API contract and adapter-copy parity. Security Doctor check passed on commit 2f850fb; Android/device/provider acceptance remains pending.
- No production migration/deployment, PR merge or APK distribution.


## 2026-12-16 — Rule 198 location disclosure and privacy controls

- Updated Terms of Service and Privacy Policy drafts to version 2026-12-16 with active-booking-only Customer/assigned Partner location sharing, Android OS permission, stop/withdraw, reassignment cleanup and foreground-only boundaries.
- Customer and Partner booking controls now say Share live location; no separate mutual-consent popup is introduced.
- Added a pending-consent withdrawal action; withdrawal clears both pending consent timestamps. Restart after a participant stop requires fresh consent from both participants.
- Hardened the live-location Edge Function to derive role only from trusted `app_metadata`; TaskBuddy Doctor guards this and the withdrawal contract.
- Added isolated Customer/Partner Staging APK workflow; Production-backend debug APK build is skipped on the Maps feature branch.
- No Staging migration/function deployment has been performed yet; no Production migration/deployment, merge, APK release or distribution.


## 2026-12-16 — Staging live-location backend ready for QA

- Applied booking-scoped live-location migration to Staging only; aligned the local migration filename with the actual recorded Supabase migration version.
- Added a follow-up index for `booking_live_locations.user_id`; the Performance Advisor no longer flags that foreign key.
- Deployed `taskbuddy-booking-live-location` to Staging as ACTIVE v1 with JWT verification enabled.
- Verified both private location tables have RLS enabled, no client policies and no direct anon/authenticated grants. The Security Advisor's no-policy informational finding is intentional.
- Production migration/function deployment remains blocked; isolated Customer/Partner Staging APKs and physical-device E2E QA remain pending.


## 2026-12-16 — Isolated Staging APKs and security checks passed

- Customer Staging APK v0.1.24-staging.1 artifact 16930171036 and Partner Staging APK v0.1.27-staging.1 artifact 16928878182 built successfully with Staging package IDs and Production-URL isolation checks.
- Security run 49646600670 passed CodeQL, Secret Scan, npm audit and TaskBuddy Doctor on the feature branch.
- Staging booking live-location migration and Edge Function are active; real E2E remains pending because Staging has no test users or bookings.
- Production-connected debug APK artifacts are not approved for QA. No merge, Production deployment, or APK release.


## 2026-12-16 — Final Security workflow verification

- Security run 49647021434 passed CodeQL, Gitleaks Secret Scan, npm dependency audit and TaskBuddy Doctor on the latest documented branch head.
- CodeQL source analysis passed; individual alert closure state remains separately unverified.


## 2026-12-16 — Latest Staging APK rebuild completed

- Staging workflow run 49646342710 completed SUCCESS for Customer and Partner after the Doctor migration-path correction.
- Latest artifacts: Customer 16930262595 (v0.1.24-staging.1), Partner 16930681982 (v0.1.27-staging.1).
- Latest Security run 49647407697 passed CodeQL, Secret Scan, npm audit and TaskBuddy Doctor.
- These are isolated Staging QA APKs only; physical-device and two-account booking E2E acceptance remain pending.


## 2026-12-16 — Mutual live-location consent synchronization

- Fixed the first-participant wait path: both Customer and Partner clients now poll the authenticated booking-session status and automatically begin their own foreground location updates when the other participant consents.
- Active clients detect a remote stop/session reset and clear their local tracker; server stop is idempotent and deletes booking location points.
- Added three Node regression tests and wired them into the isolated Staging APK workflow after TaskBuddy Doctor.
- Deployed Edge Function v2 to Staging only with JWT verification enabled; deployed source read-back matches the feature branch. Production remains untouched.
- Updated Terms/Privacy draft wording to match the approved email/password + mobile OTP login flow and disclose Google Maps Platform processing when maps are enabled. Legal review remains required.
- Latest Security and Staging CI for this increment is pending; physical device/two-account E2E, Places, reverse geocoding, Routes/ETA and background tracking remain pending.


## 2026-12-16 — Mutual-consent regression CI passed

- Security run 49702056527 passed CodeQL, Secret Scan, npm audit, TaskBuddy Doctor and all four mutual-consent regression tests (4/4).
- Customer job in isolated Staging run 49702056516 passed Doctor, all four regression tests and Customer APK build. Partner APK job remains in progress.
- Staging Edge Function v3 is ACTIVE with JWT verification and exact source read-back. Production remains untouched.


## 2026-12-16 — Both mutual-consent Staging APK builds passed

- Staging run 49702056516 completed SUCCESS for Customer and Partner. Latest artifacts: Customer 16955611918, Partner 16954744709.
- Both app jobs passed TaskBuddy Doctor with 0 failures/0 warnings and all four mutual-consent regression tests (4/4).
- Security run 49702056527 passed CodeQL, Secret Scan, npm audit and all four tests.
- Physical device/two-account booking E2E and Places/Geocoding/Routes/background tracking remain pending; Production remains untouched.


### Security — 2026-12-16
- Hardened Customer/Partner Staging backend rewriting to validate parsed HTTPS origins before changing Supabase endpoints. This closes CodeQL's incomplete URL substring-sanitization findings; see `TB-SEC-20261216-001` in the Debugging Playbook.
- Security workflow run `49707166692` passed CodeQL, secret scanning, dependency audit, TaskBuddy Doctor, and live-location regression tests. Staging APK build verification remains tracked separately.
