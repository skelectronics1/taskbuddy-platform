# TaskBuddy Google Maps Integration Readiness

**Status:** Original Customer and Partner app address handoff is implemented on `feature/original-apps-google-maps`. Native in-app Maps SDK rendering, interactive pin placement/search, and Rule 198 live tracking remain incomplete and are not represented as complete. No API key is stored in this repository.

## What is already decided

- Customer booking address can be selected using a one-time device location or a Google Maps pin.
- The selected coordinates and resolved address must be shown to the Customer for review and remain editable.
- One-time address capture is separate from Rule 198 active-booking mutual live location tracking.
- Live tracking requires device location permission, a secure authenticated backend channel (for example, Supabase Realtime or an equivalent controlled service), authorization, consent, and lifecycle handling. A Maps API key alone does not provide live tracking.
- Location permission is checked when Customer and Partner apps open. Do not repeatedly prompt when already granted; explain and guide when denied/revoked. Manual address entry and unrelated app functions should remain usable where possible.

## Required Google Cloud setup

1. Owner creates or selects a dedicated Google Cloud project for TaskBuddy.
2. Enable billing on that project (Google Maps Platform APIs are generally billing-enabled services; verify current pricing/quotas before activation).
3. Enable only the APIs needed by the selected implementation. Likely candidates are Maps SDK for Android for native Android map rendering and Places API/Geocoding API only if the chosen address search/reverse-geocoding flow requires them. Do not enable APIs speculatively.
4. Create separate API keys for Android and any web-based development/testing surface if one is genuinely required. Never reuse an unrestricted key.
5. Restrict the Android key by the final Android application ID/package name and signing certificate SHA-1 fingerprint (debug and release identities may differ). Restrict the API list to only the APIs that key needs.
6. Keep keys in the appropriate local/build secret configuration. Never commit keys, service-role credentials, or unrestricted secrets to Git. Do not send the key in ChatGPT messages.
7. Set quotas, budget alerts and usage monitoring before enabling production traffic.
8. Test map rendering, pin selection, permission denial, address editing, geocoding failures, network loss and key-restriction failures on real Android devices.

## Implemented on `feature/original-apps-google-maps`

- Customer booking form retains optional GPS capture using Capacitor Geolocation on native Android and browser geolocation on web.
- Customer can open the entered address in Google Maps for visual verification; when GPS coordinates have been captured, exact coordinates are passed to Google Maps instead of the text address.
- Existing booking creation persists captured latitude, longitude and location source in `address_snapshot`.
- Partner assigned-booking cards provide a Google Maps navigation handoff using stored coordinates when present, otherwise the assigned address text. Exact address remains available only in the assigned-booking view, not unassigned offers.
- These handoffs use Google Maps URLs and do not expose an Android API key in the app. The existing `maps_provider` feature control still governs Customer GPS capture.

## Current blockers

- Native Google Maps SDK rendering and the draggable Customer booking-pin panel are now implemented in Customer/Partner branch source. The external Google Maps handoff remains as a fallback. Places autocomplete, reverse geocoding and verified Routes/ETA are not implemented yet; actual native tile rendering still needs real-device verification.
- GitHub Actions now injects a non-empty `TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY` secret into the Customer/Partner build environment, and the generated Android manifest configuration step passes. Google Cloud API enablement, key restrictions, billing/quotas and real-device tile access have not been verified by this CI result.
- The repository documentation says native Android projects have not yet been generated. Therefore the final package/application ID and release signing SHA-1 are not yet available for a secure Android key restriction.
- The Customer map/address UI described in the specification is not evidence that a production Maps SDK integration is complete.
- Rule 198 foreground mutual live-location consent and updates are implemented in the branch through a booking-scoped authenticated Edge Function and private service-role-only tables. Both participants must consent; only the current Customer and assigned Partner can read/update; updates are rate-limited; points older than five minutes are excluded/cleaned; reassignment clears both consents and points; completion/cancellation ends the session and deletes points.
- Current tracking is foreground-only while both apps remain visible/open. It deliberately pauses updates while an app is backgrounded; native background service, persistent notification, and Android battery-optimization handling are not implemented. This is not yet production-ready background tracking.
- The current branch includes native in-app Google Maps panels, a draggable Customer booking pin and live participant marker panels. Places autocomplete, reverse geocoding and Routes/ETA remain incomplete. No Maps API key is embedded in source.
- Founder/Admin is intentionally excluded from this Maps change.
- No Google Cloud project, billing status, API enablement, key, quota, or device test has been verified in this change.

## Implementation sequence

1. Generate and build the approved Customer and Partner native Android projects; record their application IDs and signing fingerprints securely.
2. Confirm the exact map UX and choose the minimum API set (native Maps SDK vs. a web map embedded in a WebView must be an explicit technical decision).
3. Owner creates the restricted key in Google Cloud Console and configures it through protected build secrets.
4. Add a supported Capacitor Google Maps SDK integration for Capacitor 9 with protected key injection; implement draggable pin, Places search and reverse geocoding; test address resolution.
5. Complete foreground tracking UX/device tests and separately implement a compliant Android background location service if background tracking is required; add clear ongoing notification and battery/privacy controls.
6. Implement a privacy-safe, expiring share link only if separately approved, and ensure it stops at booking completion/cancellation.
5. Separately implement Rule 198 mutual live location using authenticated, consent-aware backend updates; stop updates at booking completion/cancellation and enforce role-scoped visibility.
6. Implement the approved app-open permission check in both apps.
7. Complete real-device, security, quota and failure-mode tests before any production release.

## Owner inputs needed to unblock

- Access to the TaskBuddy Google Cloud project (or confirmation that a dedicated project should be created).
- Confirmation that billing can be enabled and budget limits set.
- Once native builds exist: final Customer/Partner application IDs and debug/release SHA-1 fingerprints.

Do not ask the Owner to paste API keys into chat. Configure secrets directly in the approved Google Cloud/build environment.

## Customer/Partner sound cue foundation (2026-12-16)

- `apps/customer/modules/experience/taskbuddy-sound.js` and `apps/partner/modules/experience/taskbuddy-sound.js` provide original synthesized tonal cues and a visible Sound on/off control. The build sync and TaskBuddy Doctor checks include these modules.
- This is not a finished recorded audio library or full booking-event sound system. The current status-message mapping is an initial foundation only; payment and booking sounds must ultimately be driven by authoritative event/state transitions and deduplicated.
- Sound playback starts only after a user gesture unlocks Web Audio. The control persists the local preference and never changes OS volume.
- Native Android sound channels, complete event coverage, haptics, professionally mastered audio assets and device QA remain pending.

## Capacitor 9 native map integration (2026-12-16)

- Customer and Partner use `@capgo/capacitor-native-map` v9, whose compatibility table matches Capacitor 9. The integration is isolated to those two apps.
- The Customer map picker stores the selected booking destination pin independently from the Customer's current GPS. The Partner live-map panel displays the latest shared participant markers and uses a tilted camera where supported.
- Android manifest placeholder is configured by `scripts/configure-android-maps.mjs`; the key is read from the environment variable `TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY`. GitHub Actions reads the repository secret of the same name. Do not commit the key or paste it into chat.
- The repository secret `TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY` is present in the CI environment and the manifest configuration step passes. Before a release, restrict that key to `com.taskbuddy.customer` and `com.taskbuddy.partner` plus the corresponding signing SHA-1 fingerprints; debug and release signing may differ.
- If the secret is absent or Maps fails to initialize, the native map panel reports the failure and manual address/external Google Maps navigation remain available. Build success alone does not verify map tiles or Google billing/API enablement.
- Device QA still required: both package IDs, debug/release signing, map tiles, pin tap/drag, booking destination persistence, partner marker updates, map teardown, GPS-denied path, poor network, battery/performance and privacy checks.
- Places autocomplete, reverse geocoding, Routes API ETA, background location, Customer-side live map, 3D asset animation and complete booking/payment sound/event wiring remain pending.

## Live map UI update (2026-12-16)

- Customer and Partner each have a live map panel for mutually shared location markers; Customer also has the draggable booking destination pin picker.
- Both panels read the existing `maps_provider` feature control. Map initialization now awaits the plugin v9 `NativeMap.create(options)` Promise. The previous unsupported callback pattern caused a false timeout and was fixed under TB-MAP-20261216-001; a Doctor regression guard checks this API contract and adapter parity.
- Route ETA is not yet implemented. Do not display a guessed travel time; wait for an approved Routes API integration and verified route result.


## Partner incoming-order sound update (2026-12-16)

- Partner app now distinguishes a newly delivered booking offer from route/work/payment/completion cues.
- The incoming-order phrase is a warm, reassuring major-key melody with a prominent but non-alarming envelope and one repeat. It is intentionally different from generic progress cues.
- The offer list seeds its seen-ID set on initial load and plays only for newly observed offer IDs on subsequent live refreshes, avoiding historical alerts and routine polling repeats.
- Sound playback requires the Web Audio context to be unlocked by a user gesture and respects the Partner's Sound on/off preference.
- The app cannot override Android media/notification volume. Real-device audibility must be tested at normal and crowded-environment listening levels without unsafe peak loudness.
- This foreground/live-app cue does not replace native FCM notification sound while the app is backgrounded or terminated. The separate notification foundation (draft PR #7) still requires its approved native FCM integration, server event dispatch, credentials, and device tests.


## NativeMap v9 create-readiness correction (2026-12-16)

- The plugin's v9 `NativeMap.create(options)` method accepts one options object and resolves with the ready map instance. The previous adapter passed an unsupported second callback and awaited a Promise that never resolved, causing map initialization to time out and destroy the map.
- The shared, Customer and Partner adapters now await `NativeMap.create(options)` directly. TaskBuddy Doctor verifies this contract and exact adapter parity.
- Security Doctor regression check passed on commit `2f850fbf748a7ff559ef05a3179e2976e630563a`. Android APK build, real map tiles, draggable pin, live markers, key restrictions, Places, reverse geocoding and Routes/ETA remain separate acceptance gates.


## PR #40 isolated Staging device QA (2026-12-16)

- `.github/workflows/maps-pr-staging-android.yml` builds Customer and Partner Staging APKs only, with distinct package IDs `com.taskbuddy.customer.staging` and `com.taskbuddy.partner.staging`, Staging Supabase URL/publishable key, `is_prod: false`, and a hard fail if the Production Supabase URL appears in the generated web or Android assets.
- The Staging build uses the existing stable Android debug signing key and the Google Maps Android API key secret. It does not modify Founder/Admin source.
- The ordinary Production-backend debug APK workflow is skipped on `feature/original-apps-google-maps`; do not install older Production-connected debug artifacts for device QA. Use only artifacts from the isolated Staging workflow.
- Staging `maps_provider` feature control is ON. The live-location migration is applied to Staging as version `20261215205713` (recorded name `20261216100000_booking_live_location_tracking`), and the user-FK index follow-up is version `20261215205827`. Edge Function `taskbuddy-booking-live-location` is ACTIVE v2 with `verify_jwt=true`. It includes read-only session status and idempotent stop; the migration and function are Staging-only; Production remains untouched.
- Latest Staging APK run 49646342710 passed for Customer and Partner. Artifacts: Customer 16930262595 (0.1.24-staging.1), Partner 16930681982 (0.1.27-staging.1). Latest Security run 49647407697 passed CodeQL, Secret Scan, npm audit and Doctor. Use these latest artifacts for device QA. No Production migration, function deployment, merge, or release is part of this process.


### Staging backend verification (2026-12-16)

- Migration history contains `20261215205713_20261216100000_booking_live_location_tracking` and `20261215205827_booking_live_locations_user_idx`.
- Edge Function `taskbuddy-booking-live-location` is ACTIVE v1 with JWT verification enabled.
- Both `booking_location_sessions` and `booking_live_locations` have RLS enabled and no client policies. Direct `anon`/`authenticated` table grants are revoked; service-role access is used only by the authenticated Edge Function. The Security Advisor's RLS-with-no-policy informational finding is intentional.
- Performance Advisor no longer reports the `booking_live_locations.user_id` foreign key as unindexed. Unused-index findings are expected until Staging location rows exist.
- Staging map feature flag is ON. Device/E2E acceptance still requires Customer/Partner Staging APK artifacts and test accounts; no Production migration/function deployment was made.


### Successful Staging artifacts

- Customer: `taskbuddy-customer-staging-v0.1.24.apk` — latest GitHub artifact ID `16955611918`.
- Partner: `taskbuddy-partner-staging-v0.1.27.apk` — latest GitHub artifact ID `16954744709`.
- Both passed the Staging isolation gate; do not substitute the older Production-connected debug APKs.
- Staging database currently has 0 auth users and 0 bookings. Create two Staging test accounts and one assigned booking before testing mutual live-location, arrival/pickup, withdrawal, stop/restart and completion cleanup.


Latest verification: Staging workflow run 49646342710 completed SUCCESS for both roles. Latest Security run 49647407697 completed SUCCESS for CodeQL, Secret Scan, npm audit and TaskBuddy Doctor. Earlier Staging artifact IDs 16930171036 and 16928878182 are superseded.


### Mutual-consent synchronization correction (2026-12-16)

- The first participant no longer has to tap Share again after the second participant consents. Both Customer and Partner clients poll the authenticated `status` action and automatically start their foreground location loops once both consents are present.
- While active, clients also poll for a remote stop/session reset and clear their local controller and displayed points. The server `stop` action is idempotent and clears booking location rows.
- Three Node regression cases cover first-participant auto-start, pending cancellation and remote stop detection. The Staging workflow runs `npm run test:booking-live-location` after TaskBuddy Doctor.
- Edge Function v3 is deployed to Staging only; source read-back matches GitHub exactly. Security run 49702056527 passed CodeQL, Secret Scan, npm audit, Doctor and all four regression tests. Customer Staging job in run 49702056516 passed Doctor, tests and APK build; Partner APK build remains in progress. Physical device and two-account E2E remain required.


Final Staging verification: run 49702056516 completed SUCCESS for both Customer and Partner. Customer artifact 16955611918 and Partner artifact 16954744709. Both jobs passed TaskBuddy Doctor with 0 failures/0 warnings and four regression tests (4/4). Security run 49702056527 also passed CodeQL, Secret Scan, npm audit and all four tests. These are isolated Staging APKs only.
