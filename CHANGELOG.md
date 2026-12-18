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


## 2026-12-18 — Premium app experience and location-first UI (work in progress)

### Added
- Customer home location card with current GPS capture, manual area/full-address entry, selected-location status and Google Maps handoff.
- Customer GPS capture is no longer hidden behind the maps_provider feature switch; the switch may still govern embedded Maps SDK features.
- Customer, Partner and private Founder/Admin now show a first-launch permission explanation followed by Android's real notification prompt; Customer and Partner then request foreground location permission sequentially. Already-granted permissions are not prompted again, and Admin does not request location.
- Partner has a user-initiated GPS readiness check that does not share or transmit the coordinates.
- Added role-specific visual layers: Customer marketplace surfaces, Partner field-operations styling and Founder/Admin enterprise splash/depth treatment; includes reduced-motion fallbacks.

### Not yet verified / remaining
- Physical Android permission testing (notification prompt, location prompt, deny/retry/settings behavior) and device-specific location behavior.
- Google Maps SDK key restriction, tile rendering, interactive pin picker, Places autocomplete, reverse geocoding and Routes/ETA.
- Rule 198 mutual live-location integration on this branch, complete booking-flow navigation, all role screens and end-to-end UI acceptance.
- CI, APK artifacts, emulator launch and physical-device acceptance for this branch.
- No merge, production deployment, production database change or APK distribution is included.

- Added a real two-stage Customer booking interaction: review service/work/address/location/date/time/skill/instructions, then explicitly confirm before the booking is inserted. Existing server-side checks remain in place.

- Wired Customer Home / Bookings / Support / Profile bottom tabs to their corresponding sections. Selecting a fresh GPS point clears an older address to prevent location/address mismatch.

- Synced generated Android web entry-point copies from the canonical role-app sources and updated TaskBuddy Doctor to validate native, user-initiated location permission rather than incorrectly requiring GPS to be hidden behind the embedded Maps provider switch.
## 2026-12-18 — Role screen polish and responsive UI acceptance

### Added
- Completed a focused visual consistency pass across Customer authentication, booking, booking history, support and profile surfaces.
- Refined Partner onboarding/KYC, job/booking, earnings and support surfaces using the existing dark field-operations design system.
- Refined Founder/Admin module navigation, search, mobile action controls and dense data surfaces for narrow Android screens.
- Synced all three generated Android web entry points from their canonical source files.
- Expanded browser smoke coverage to validate Founder/Admin module/navigation presence, Partner navigation destinations and responsive horizontal-overflow behavior at 320, 360, 390 and 430 CSS-pixel widths.

### Acceptance boundary
- This is a UI consistency and automated responsive-smoke improvement, not final release acceptance.
- Google Maps SDK/pin picker/Places/reverse-geocoding/Routes, Rule 198 mutual tracking, complete authenticated booking E2E and physical-device visual/permission tests remain pending.
- CI/APK matrix results must be checked on the new commit. No merge, production deployment, production database change or APK distribution is included.
## 2026-12-18 — Customer Support contrast correction

- Fixed low-contrast Customer Support headings, labels, history text and form fields observed in the supplied Android screenshot.
- Added narrow-screen support-form sizing and visible focus treatment.
- Added a browser regression assertion for Customer Support foreground/background contrast at WCAG AA text contrast threshold.
- The screenshot exposed a broader acceptance requirement: every screen must be readable and unclipped, not just free of horizontal page overflow.

## 2026-12-18 — Native app-shell viewport and contrast CI repair

- Added a dedicated installed-app/standalone viewport class to Customer, Partner and Founder/Admin: safe-area-aware full-height layout, persistent brand/header and bottom navigation, independent content scrolling, persistent Admin module tools, and reduced-motion handling.
- Customer Support now sets explicit light background colors for the white support card and form controls, avoiding inherited dark-theme colors and supporting deterministic contrast checks.
- Generated Android web entry points synced from the canonical role source files.
- Latest CI exposed a Support contrast test failure because the gradient-only CSS returned transparent computed background-color. Explicit background-color is now set; re-run CI is required to verify.
- This is not final app UX acceptance: file-like screen routing, Partner navigation screen switching, Google Maps, Rule 198 live tracking, device testing, and successful APK build matrix remain outstanding.

- Follow-up: Partner bottom navigation now switches distinct content panels rather than scrolling to anchors; Customer Support has a final cascade guard to keep its form text readable. Native app-shell mode is applied after the Capacitor bridge is available. Generated Android assets remain synced from canonical sources.

- Fixed the WCAG contrast smoke-test RGB parser: an over-escaped digit matcher caused false failures (ratio 1) even when the computed UI colors were dark-on-white. The corrected parser must be verified by the next CI run.

- Deployment scope reaffirmed: Customer and Partner remain Android apps only; their web bundles are packaged APK resources and must not be published as public Pages sites. Only the Founder/Admin website may be deployed, and only behind verified Cloudflare Access default-deny protection.


## 2026-12-18 — Video-referenced mobile navigation and lifecycle

- Inspected the Owner-supplied portrait screen recording and translated its service-discovery, bottom navigation, profile-section and nested Back patterns into TaskBuddy-specific destinations and branding.
- Customer bottom navigation now switches distinct Home, Bookings, Support and Profile screens with history-aware Back navigation. Customer Centre nested sections return to Profile first.
- Added a shared lifecycle bridge for Customer, Partner and Founder/Admin to preserve safe route/scroll state on background/resume, listen for native Android Back when the Capacitor App bridge is present, and trigger foreground refresh without resetting the screen. Android Home/minimize remains an OS action.
- Added the lifecycle module to generated Android assets and repository Doctor checks. Automated and physical-device acceptance is still pending; this is not a release/deployment claim.


## 2026-12-18 — Android CI KVM/emulator reliability correction

- Root cause verified from all three role-job logs: hosted GitHub runner user lacked `/dev/kvm` permission; x86_64 emulator terminated before ADB registration. Gradle APK compilation and browser smoke had succeeded.
- Decoupled debug APK artifact delivery from emulator availability. Native emulator validation is opt-in via `TASKBUDDY_ANDROID_EMULATOR_CI=true` and requires a runner with verified KVM access.
- Default CI continues to run Doctor, browser smoke, Capacitor sync and all three Gradle APK builds, then uploads clearly labelled debug APK artifacts.
- This does not certify native runtime or production readiness; KVM emulator/physical-device acceptance remains a mandatory production release gate.
