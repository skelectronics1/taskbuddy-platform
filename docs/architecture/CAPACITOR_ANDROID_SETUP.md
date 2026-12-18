# TaskBuddy Android packaging foundation

## Structure
- `apps/customer`: existing Customer HTML retained; Capacitor Android configuration added.
- `apps/partner`: separate Partner app shell and Capacitor configuration.
- `apps/founder`: private Admin Android app shell and Capacitor configuration.
- Founder/Admin is a private Android app only; no separate website or browser dashboard.

## Toolchain
Capacitor 9 is the initial pinned major line. Current official setup requires Node.js 24+, Android Studio 2026.1.4+, and Android SDK API 26+ for Capacitor 9. Install the workspace dependencies, then run the matching `android:add:*` script to generate each native Android project. Run the matching `android:sync:*` script after web asset changes.

## Important limitations
- Native Android projects are generated on demand in GitHub Actions and are not committed to the repository. Customer, Partner and Founder/Admin unsigned debug APK builds have passed CI. These are test builds only: no release signing keys, AAB, Play listing or production release has been configured.
- CI debug builds do not replace physical-device acceptance testing; camera, microphone, location permission prompts, OAuth redirects and file upload must still be tested on real Android devices.
- The package IDs are initial identifiers and must be confirmed before the first public release; changing them after publication would create a different app identity.
- Admin app distribution must remain private/restricted. Do not use a public consumer listing.
- Customer/Partner backend functionality, Partner onboarding, Admin authorization and SAARTHI AI integrations are not implemented by these shells.
- Preserve the existing Customer app behavior; test the existing signup/login and demo paths before any UI migration.

## Local build prerequisites
1. Node.js 24 or newer.
2. Android Studio 2026.1.4 or newer and Android SDK API 26+.
3. Install from repository root with `npm install`.
4. Generate each Android project with `npm run android:add:customer`, `npm run android:add:partner`, and `npm run android:add:founder`.
5. Build and test each on a physical Android device before signing or release.

Official references: https://capacitorjs.com/docs/getting-started, https://capacitorjs.com/docs/android, https://capacitorjs.com/docs/getting-started/environment-setup.


## Installed-app viewport contract (2026-12-18)

- Native/standalone mode uses a full-height app viewport (100dvh) with safe-area top/bottom insets.
- Brand/header remains persistent. The main panel/workspace is the independently scrollable region; bottom navigation is fixed above the Android gesture/navigation area.
- Avoid document-level scroll in installed mode. Keep focus targets visible above the fixed navigation when the keyboard opens.
- Customer and Partner primary navigation must switch distinct content screens, not only call scrollIntoView() on a long page. Founder/Admin modules use their existing folder/module navigation with persistent search and Back/Home actions.
- Verify login and dashboard states, keyboard open/close, Android system Back, rotation/resizing, 320–430 CSS-pixel widths, screen reader labels, reduced motion, and no clipped text/buttons on physical devices.
- Do not ship the app-shell CSS alone as proof of native UX completion; navigation state, deep links, Android Back behavior and physical-device checks are release gates.


## Native Google Maps plugin and key handling (Customer Android)

- Customer Android includes `@capacitor/google-maps` 9.0.1, aligned with Capacitor 9.
- The Android Maps SDK key is read from GitHub Actions secret `TASKBUDDY_MAPS_ANDROID_CUSTOMER` during the generated Android build. CI injects it into the generated `AndroidManifest.xml` and generated `apps/customer/www/index.html`; it must never be committed in canonical source or a checked-in native project.
- Restrict this key in Google Cloud to `com.taskbuddy.customer`, the approved CI debug signing SHA-1 for debug builds, the release/Play App Signing SHA-1 for release builds, and only the Maps SDK for Android API.
- The key is a public-in-app Android credential, not a server key. Never reuse it for browser JavaScript, Geocoding, Routes or backend calls.
- The native map picker is available only when the Android build has the key. Browser builds and APK builds without the key retain GPS/manual address entry. Customer `capacitor.config.ts` sets `android.backgroundColor` to transparent; the picker screen also makes the document transparent and hides other app content while the native map view is active.
- Keep canonical `apps/customer/index.html` and generated `apps/customer/www/index.html` byte-identical before CI-only key injection; CI injects only into the generated build artifact after the canonical mirror step.


## Native Back and background/resume lifecycle (2026-12-18)

- All role packages include Capacitor App support. The shared `packages/app-lifecycle/app-lifecycle.js` runtime attaches to native `backButton` and `appStateChange` events when the App bridge is available; browser history remains the fallback for web smoke tests.
- Customer, Partner and Founder/Admin provide role-specific current-screen, restore-screen and Back handlers. Native Back must unwind nested routes before applying the root-screen exit policy.
- Do not intercept the Android Home gesture/button. The OS backgrounds the app; the bridge snapshots safe route/scroll state and restores it when the app returns.
- Ordinary minimize/resume should preserve the live WebView and in-memory form state. A process restart may restore safe navigation state only. Never persist passwords, OTPs, payment credentials or uploaded file contents.
- The generated web asset step copies the shared lifecycle runtime into each role's Android web root. Run TaskBuddy Doctor to verify canonical/shared mirrors and browser smoke to verify route/back behavior.
- Physical-device release checks must verify system Back, Android Home, Recent Apps, app resume, interrupted network, keyboard open/close, form state and scroll restoration. A browser test alone is not proof of native lifecycle acceptance.
