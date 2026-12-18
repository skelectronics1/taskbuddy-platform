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
