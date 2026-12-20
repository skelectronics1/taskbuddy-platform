## 0.2.21 — Partner assigned-booking map foundation (2026-12-19)
- Added a booking-scoped in-app Google Map action for Partner when the booking snapshot contains validated latitude/longitude.
- Added explicit one-time “Show my location”; no background tracking or Customer/Admin sharing is started.
- Added separate Partner Android Maps key injection support through `TASKBUDDY_MAPS_ANDROID_PARTNER`; key remains outside source control.
- No road route, ETA, background location, live sharing, payment, booking activation, Supabase mutation or deployment was enabled.
- Physical-device map verification and Partner-restricted key configuration remain release gates.

# TaskBuddy Changelog

## 0.2.20 — Customer Website marketplace, maps and permissions (2026-12-19, in progress)
- Clarified delivery boundary: public Customer Website plus Customer Android app; Partner remains Android-only; Admin Website remains private.
- Added a Customer-only Website Maps/Places integration using a build-time injected, referrer-restricted Website key; the key value is not stored in source control.
- Added user-initiated map pin selection and address suggestions with manual address fallback; retained the existing Founder-controlled maps feature gate.
- Added a first-open permission explainer. Android native location permission is requested after the user taps Continue; Website browser geolocation is requested only from that explicit gesture, respecting browser security. Disabled push, Contacts, background location, camera and microphone are not requested at startup.
- No Supabase schema/data/policy, Partner/Admin, APK release, payment/booking activation or production deployment changes.
- Reverse-geocoding logic is synchronized between Customer source and generated Android web assets. Automated CI passes; real Google Maps/Places API acceptance, feature-gate verification, route/ETA integration, native Android map acceptance and deployment approval remain pending.

- Added the premium TaskBuddy Customer marketplace home, location card, booking steps, responsive bottom navigation and app Back/lifecycle handling using Customer-only source files.
- Replaced the prior read-only app-open permission check with the Owner-approved first-open explainer and user-confirmed platform permission request. Push permission remains unrequested while push delivery is disabled.
- Revalidate the maps feature gate at action time, require explicit confirmation of Places results, and keep raw map pins separate from the required complete address.
## 0.2.19 — Customer Website deployment pipeline (2026-12-19)
- Recorded the Owner-approved public Customer Website distribution exception at `https://taskbuddy-customer.pages.dev/`; Partner and Admin remain Android-only/private as previously defined.
- Added a Customer-only Cloudflare Pages workflow proposal using the maintained Customer source-to-web build script. Production deployment is restricted to `main` pushes or an explicitly dispatched workflow on `main`; pull requests run build validation only.
- No booking/payment switches, Supabase schema/data, Edge Functions, Partner website, Admin website or APK distribution are changed by this pipeline.
- Cloudflare Pages execution, private Admin Access verification and deployment approval remain pending; no Pages deployment was performed.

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
- Google Maps/Places live API acceptance, route/ETA, Rule 198 mutual tracking, authenticated booking E2E and physical-device visual/permission tests remain pending.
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
- Added the lifecycle module to generated Android assets and repository Doctor checks. Automated CI passed; physical-device acceptance remains pending. This is not a release/deployment claim.


## 2026-12-18 — Android CI KVM/emulator reliability correction

- Root cause verified from all three role-job logs: hosted GitHub runner user lacked `/dev/kvm` permission; x86_64 emulator terminated before ADB registration. Gradle APK compilation and browser smoke had succeeded.
- Decoupled debug APK artifact delivery from emulator availability. Native emulator validation is opt-in via `TASKBUDDY_ANDROID_EMULATOR_CI=true` and requires a runner with verified KVM access.
- Default CI continues to run Doctor, browser smoke, Capacitor sync and all three Gradle APK builds, then uploads clearly labelled debug APK artifacts.
- This does not certify native runtime or production readiness; KVM emulator/physical-device acceptance remains a mandatory production release gate.

- Changed Customer map picker to a search-first flow: autocomplete suggestions appear before the map; map rendering is deferred until a place is selected or the customer explicitly chooses “Choose on map instead”.
- Updated Master Control Blueprint Rule Register and Master Spec with UX-01 and its acceptance boundaries.

- Removed Google Maps external navigation from Customer location controls; map controls now route to the TaskBuddy in-page picker. The Android native embedded map adapter remains a separate required integration and must not be replaced by an external Maps intent.
- Reconciled the app-open permission explainer and OS/browser prompt sequence in the existing Master Control Blueprint; recorded UX-02 in Rule Register and Master Spec for in-app-only maps/navigation.

- Added Partner Android first-open location permission explainer with current-status check, explicit Allow/Not now actions, native permission request, and resume re-check. Device-level permission acceptance remains pending.
- Updated Customer permission copy to explain why startup location permission is requested and changed the action label to “Allow location”.

- Root cause found by TaskBuddy Doctor: the first-open permission change had removed the language-selection gate, causing the existing Customer first-launch language regression check to fail. Restored the language-first gate and added explicit Doctor regression checks for Customer/Partner permission flows and in-app-only map controls.


## 2026-12-19 — Original integration regression fix

- During PR #53 integration, TaskBuddy Doctor detected a duplicate `const isNativeCustomerApp` declaration in the Customer module script. Root cause: the native-platform flag already existed in the inherited PR #47 source and was declared again while porting the PR #50 Website map adapter.
- Fixed by keeping one declaration shared by the native Android and Website platform branches; synchronized `apps/customer/www/index.html` with the canonical source.
- TaskBuddy Doctor passed Customer/Partner generated-entry parity, shared module parity, in-app-only map checks, Website map module sync/build inclusion and explicit Customer/Partner permission-flow checks. Final CI summary is recorded below.
- Added the Customer Website Maps adapter to Doctor static JavaScript syntax checks. Corrected Cloudflare delivery documentation to reflect public Customer Website + Android, Partner Android only, and private Founder/Admin Website + Android; existing Customer Pages Git integration remains preserved.
- Customer startup permission action now requests OS/browser location permission directly from the explicit Allow button without depending on an authenticated Supabase feature-flag read; it does not persist or share the returned coordinates. Actual GPS selection remains separately controlled by the Admin maps-provider flag.


## 2026-12-19 — Customer browser smoke contract correction

- The first Customer browser smoke after the in-app map conversion failed because the legacy test still expected an external Google Maps `href`; the UI correctly exposed a TaskBuddy button with no external URL, so the test dereferenced a null attribute.
- Updated the smoke test to assert an in-app button/no `href`, include the Website map search controls, and stub only the Admin `maps_provider` feature-control response while keeping Auth/OTP/payment/database calls offline.
- GPS smoke now asserts the selected coordinates in TaskBuddy's location hint, not a map URL. Customer browser smoke passed on the corrected Original candidate.


## 2026-12-19 — Partner permission overlay browser-smoke correction

- Partner browser smoke initially timed out because the new first-open permission dialog and startup splash correctly intercepted the GPS button click; the smoke harness had not handled the new dialog.
- Updated the offline test to remove the transient splash, wait for the first-open Partner permission dialog, and exercise its explicit “Not now” action before continuing the GPS UI smoke. The test now also asserts the Allow/Not now/status controls exist.
- This is a test-harness correction; production permission behavior is unchanged. Partner browser smoke passed on the corrected Original candidate.


## 2026-12-19 — Android emulator APK path hardening

- Ported the verified PR #48 workflow correction into the Original candidate: the optional emulator-install step now resolves the APK through `$GITHUB_WORKSPACE` instead of a relative path.
- Root cause was a runner working-directory hand-off that could make the relative APK path fail even after Gradle successfully built the APK. The emulator step remains disabled unless a runner with verified KVM access is explicitly configured; the absolute-path fix is ready for that runner.


## 2026-12-19 — Original TaskBuddy integration candidate CI completion

- Candidate: PR #53, branch `integration/original-release-candidate-20261219`, tested code head `8e7c9f35181e5b874c388e91fbf114928bd29ff3`. PR remains Draft/unmerged.
- TaskBuddy Doctor: Customer PASS, Partner PASS, Founder/Admin PASS. Mobile browser smoke: Customer PASS, Partner PASS, Founder/Admin PASS.
- Android debug APKs: Customer v0.1.26 PASS, Partner v0.1.29 PASS, Founder/Admin v0.2.27 PASS; all three artifacts uploaded. Emulator install/launch was skipped because `TASKBUDDY_ANDROID_EMULATOR_CI` is not enabled on a runner with verified KVM. Physical-device acceptance remains pending.
- Security: repository secret scan PASS, npm dependency audit PASS, CodeQL PASS. Booking: Edge Function type-check PASS; isolated local Supabase migration reset, Booking OTP SQL regression, Customer Gender schema regression and read-only security catalog audit PASS.
- All three app configs use original package IDs and Production Supabase project ref `pmfsdxdtaeoahibvcqnx`; no Staging app IDs or Staging project refs are included.
- No Production Supabase mutation, Cloudflare Pages deployment, payment/SMS/payout activation or public booking activation was performed. Customer Pages Git integration was preserved.
- Remaining gates: physical-device testing; authenticated production E2E; real Google Maps/Places browser/device acceptance and Pages key availability; private Admin Cloudflare Access/CORS verification; live SMS/payment/refund/payout and Rule 198 tracking validation.


## 2026-12-19 — Customer, Partner and Admin UI/animation source audit

- Added `docs/operations/UI_UX_ANIMATION_AUDIT_2026-12-19.md` to the Original candidate. The audit records source-verified screen/navigation/motion findings, map gaps, priorities and a role-by-role acceptance matrix.
- Key finding: Customer has a location panel and full-screen map-picker entry point, but its current home composition is service-discovery-first rather than map-first. Partner has location and route-progress UI, but decorative route nodes are not evidence of live map/route/ETA. Existing motion is primarily lightweight CSS depth/transitions, not complete 3D acceptance.
- External reference video frames were not inspectable in this audit session; no frame-by-frame comparison or visual acceptance is claimed. Physical-device, live-key, authenticated E2E and animation-performance checks remain open.


## 2026-12-19 — Customer map-first home UI implementation

- Reworked the shared Customer dashboard mount module so the existing service-location controls become the first, search-led home surface: pickup/service address search, Set action, in-app map search, current-location action, selected-location summary and permission status.
- Removed the duplicate service hero blocks from the Customer home composition and clarified the service discovery heading. Existing location controls/listeners, manual-address fallback, Website Places dialog and native Android map picker are reused; no new location permission is requested automatically and no fake map/route is drawn.
- Customer root and `www/index.html` remain byte-identical; both use the same dashboard module. The change is in the canonical shared Customer source.
- Android debug build workflow run 50485413068 was triggered for commit `028cda9ac51d0ff530651d45f3b008b1db7a7cb4`; result pending at the time of this entry. Website/device visual acceptance and live Maps key tests remain pending.


### CI parity correction — 2026-12-19

- First Customer Doctor run identified a missing synchronized copy of `modules/dashboard/customer-dashboard.js` under `apps/customer/www/`; the canonical module passed JavaScript syntax validation, while module source/www parity correctly failed.
- Synchronized the `www` copy byte-for-byte in commit `358942b7f9bd517245efd04fb1de90cd41504c36`. New three-app CI run 50485516519 was queued against that fix; final result is pending. No test pass is claimed until that run completes.


### Customer map-first UI verification checkpoint — 2026-12-19

- TaskBuddy Doctor PASS on the synchronized candidate: Customer source/www dashboard module parity is restored.
- Customer mobile browser smoke PASS on the synchronized candidate, including required map/location controls, manual address selection, mocked one-time GPS selection, booking address handoff, in-app map button contract, navigation tabs and support contrast checks.
- The smoke run intentionally blocks external Supabase calls and does not validate a live Google Maps key/provider, authenticated booking, native map rendering, physical-device animation performance or real location permission behavior.
- Customer Android APK generation is still running in the associated all-app workflow at documentation time; no APK build pass is claimed in this entry.

## 2026-12-19 — Dedicated-screen UX direction
- Recorded the owner-approved rule that each feature opens its own dedicated screen, with related profile/settings/KYC/earnings/support content grouped as file/folder-style rows and separate detail screens.
- Added role-specific screen architecture, functional-control, navigation/back behavior, responsive motion and screen-by-screen acceptance criteria to the Master Spec and Rule Register.
- Synchronized the Partner maintained web entry with its Android source after TaskBuddy Doctor identified the stale copy; CI rerun is required.

## 2026-12-19 — Customer account and Partner profile screens
- Customer Account Centre now presents a folder-style index and opens account details, addresses, payments, updates, support, feedback, rules, about and security in separate screens.
- Partner Profile now separates personal/work details, account identity, password/security and app preferences into nested screens with folder-level Back behavior.
- Synchronized canonical modules/entrypoints with their maintained web bundle copies. CI/browser/physical-device acceptance is pending.

## 2026-12-19 — Partner verification screen separation
- Moved Partner Personal KYC, live KYC photo, essential skill declaration, skill document upload/review and Vehicle RC into a dedicated Verification & Skills folder screen inside Partner Profile.
- Added browser smoke assertions for opening the folder and returning to the Profile folder index.
- Preserved existing form/control IDs and synchronized `apps/partner/index.html` with `apps/partner/www/index.html`. Latest commit requires a fresh CI run; no Production deploy or merge.

## 2026-12-19 — Partner verification smoke assertion correction
- Corrected the Partner browser smoke test to validate Verification & Skills DOM placement without incorrectly requiring eligibility-gated Skills/RC content to be visible before its data loads.
- Awaiting fresh Partner browser smoke and APK CI result.


## 0.2.22 — Customer signup PII storage remediation (2026-12-20)
- Removed plain-text browser storage of pending Customer name, date of birth, gender and email; these values now remain in page memory only.
- Clear legacy signup PII keys from local storage on app initialization.
- Kept Customer Website and Customer Android web assets synchronized; CodeQL/security and APK validation are pending on PR #53.
