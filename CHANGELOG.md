# TaskBuddy Changelog

## 0.2.20 — Customer Website marketplace, maps and permissions (2026-12-19, in progress)
- Clarified delivery boundary: public Customer Website plus Customer Android app; Partner remains Android-only; Admin Website remains private.
- Added a Customer-only Website Maps/Places integration using a build-time injected, referrer-restricted Website key; the key value is not stored in source control.
- Added user-initiated map pin selection and address suggestions with manual address fallback; retained the existing Founder-controlled maps feature gate.
- Added a first-open permission explainer. Android native location permission is requested after the user taps Continue; Website browser geolocation is requested only from that explicit gesture, respecting browser security. Disabled push, Contacts, background location, camera and microphone are not requested at startup.
- No Supabase schema/data/policy, Partner/Admin, APK release, payment/booking activation or production deployment changes.
- Reverse-geocoding logic is now synchronized between Customer source and generated Android web assets. CI, browser/API-key acceptance, feature-gate verification, route/ETA integration, native Android map acceptance and deployment approval remain pending.

- Added the premium TaskBuddy Customer marketplace home, location card, booking steps, responsive bottom navigation and app Back/lifecycle handling using Customer-only source files.
- Replaced the prior read-only app-open permission check with the Owner-approved first-open explainer and user-confirmed platform permission request. Push permission remains unrequested while push delivery is disabled.
- Revalidate the maps feature gate at action time, require explicit confirmation of Places results, and keep raw map pins separate from the required complete address.
## 0.2.19 — Customer Website deployment pipeline (2026-12-19)
- Recorded the Owner-approved public Customer Website distribution exception at `https://taskbuddy-customer.pages.dev/`; Partner and Admin remain Android-only/private as previously defined.
- Added a Customer-only Cloudflare Pages workflow proposal using the maintained Customer source-to-web build script. Production deployment is restricted to `main` pushes or an explicitly dispatched workflow on `main`; pull requests run build validation only.
- No booking/payment switches, Supabase schema/data, Edge Functions, Partner website, Admin website or APK distribution are changed by this pipeline.
- Deployment remains pending CI validation and successful Cloudflare Pages execution.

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

- Changed Customer map picker to a search-first flow: autocomplete suggestions appear before the map; map rendering is deferred until a place is selected or the customer explicitly chooses “Choose on map instead”.
- Updated Master Control Blueprint Rule Register and Master Spec with UX-01 and its acceptance boundaries.

- Removed Google Maps external navigation from Customer location controls; map controls now route to the TaskBuddy in-page picker. The Android native embedded map adapter remains a separate required integration and must not be replaced by an external Maps intent.
- Reconciled the app-open permission explainer and OS/browser prompt sequence in the existing Master Control Blueprint; recorded UX-02 in Rule Register and Master Spec for in-app-only maps/navigation.

- Added Partner Android first-open location permission explainer with current-status check, explicit Allow/Not now actions, native permission request, and resume re-check. Device-level permission acceptance remains pending.
- Updated Customer permission copy to explain why startup location permission is requested and changed the action label to “Allow location”.

- Root cause found by TaskBuddy Doctor: the first-open permission change had removed the language-selection gate, causing the existing Customer first-launch language regression check to fail. Restored the language-first gate and added explicit Doctor regression checks for Customer/Partner permission flows and in-app-only map controls.


## 0.2.20 — Isolated Staging real-test candidate (2026-12-19)
- Added a separate Staging candidate branch based on the latest available Customer/Partner/Admin feature source (PR #50 head); no Production branch or deployment was changed.
- Added Staging-only Customer and Partner/Admin APK workflows with separate Android application IDs, Staging Supabase endpoint/publishable key, production URL rejection checks and Staging telemetry flag checks.
- Added build-time Staging transformers for the Customer, Partner and Founder/Admin app assets.
- CI results are pending; APK artifacts are not yet accepted for tester distribution. Physical-device and authenticated two-account booking acceptance remain mandatory.
- Staging booking/dispatch controls are active; only synthetic accounts and controlled tests are permitted. Payments, paid OTP/SMS, payouts, push, Maps provider, live tracking and SAARTHI remain disabled in Staging.
- This candidate does not yet include the fully reconciled PR #46 security + PR #47 UX + PR #50 maps/permissions integration. No merge, Production database mutation, Pages deployment or live-service activation was performed.
