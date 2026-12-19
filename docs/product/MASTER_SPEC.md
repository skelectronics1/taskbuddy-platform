## Partner assigned-booking in-app map — implementation checkpoint (2026-12-19)

- Partner assigned-booking query already retrieves `address_snapshot`; Customer booking creation stores the selected map pin as `address_snapshot.latitude` and `address_snapshot.longitude`. The Partner UI now exposes an in-app map action only when both finite coordinates are present.
- The map uses the existing Capacitor Google Maps plugin, centers on the persisted booking pin, and shows the assigned service location. It does not fabricate a road route, distance, travel time or ETA.
- The optional “Show my location” action requests/uses device location only after a Partner tap, adds a one-time position to the map, and explicitly does not start background tracking or share coordinates with Customer/Admin.
- The existing `maps_provider` Admin feature control is checked before opening the map. Missing coordinates, disabled feature control, missing key, denied permission or map SDK failure retain the textual assigned-address fallback.
- Android build workflow now supports a separate Android-restricted `TASKBUDDY_MAPS_ANDROID_PARTNER` secret; it is injected into the generated Partner manifest and runtime config without committing the key.
- Release gate: add/verify a Google Maps Android key restricted to package `com.taskbuddy.partner` and the Partner signing certificate fingerprint, then rerun CI and verify map rendering on a physical Android device. Until that secret is configured, the Partner map intentionally reports that Maps is unavailable.
- Live road routing/ETA, navigation guidance, and Rule 198 live sharing remain separate unimplemented/disabled capabilities; do not represent the two-pin map as live tracking.

# TaskBuddy — Product Foundation Specification

**Product tagline:** Everyday help. Trusted local partners.  
**Status:** Foundation draft — approved decisions are recorded below; unresolved historical rules must be recovered and verified before implementation.  
**Last updated:** 2026-12-19

## 1. Product direction

TaskBuddy is a local-services platform connecting Customers with eligible, verified Partners. The current delivery structure is: Customer Android App plus the owner-approved public Customer Website; Partner Android App only (no public Partner Website is approved); and private Founder/Admin Android App plus private Admin Website. The Customer Website and Android app share one canonical Customer source wherever technically possible. All clients connect to one unified Supabase backend with strict role-based authorization. Admin website access and Admin app distribution must remain private/restricted and not publicly discoverable. Each app has role-specific navigation and workflows.

## Cross-role screen architecture and modern UI standard (owner direction — 2026-12-19)

- Every primary feature opens its own dedicated, full screen. Do not combine unrelated feature content into one long dashboard or generic settings page.
- Each screen contains only its own relevant information and actions. Group related details into clear file/folder-style rows, sections and detail screens; selecting a row opens its dedicated detail/edit screen.
- Customer destinations remain distinct: Home/service discovery, map/location selection, Bookings and booking detail, Profile and profile subsections, Wallet, Rewards, Referral, Safety Center, Notifications, Help & Support, and Settings. Do not show unavailable or unapproved modules as active.
- Partner destinations remain distinct: Home/availability, job requests, assigned bookings and booking detail, in-app map, earnings, payouts/bank details, KYC/documents, profile, notifications and support. KYC and financial actions remain permission-gated.
- Founder/Admin modules remain distinct by department and task, with Founder-only approvals separated from delegated Department Admin permissions. Never expose private Admin routes publicly.
- Use a consistent, current-generation TaskBuddy design system: clear typography and hierarchy, restrained depth/gradients, purposeful motion, responsive cards, accessible contrast, safe-area-aware layouts, loading/empty/error/success states, and reduced-motion support. Motion must clarify state changes, not decorate every element.
- Every visible control must perform its named action or be clearly disabled with a reason. No decorative/fake buttons, duplicate actions, filler cards, or unrelated content.
- Navigation must preserve role context and support in-app Back, Android system Back, browser history where applicable, and safe return to the originating screen. Avoid unexpected auto-navigation.
- Customer Website and Customer Android must continue sharing canonical Customer UI/workflow source; platform-specific map, permissions and lifecycle behavior stay in thin adapters. Partner remains Android-only; Founder/Admin remains private Android plus private website.
- Acceptance is screen-by-screen and action-by-action across Customer, Partner and Founder/Admin. Source presence alone is not visual/device acceptance; verify responsive layouts, no clipping, transitions, keyboard/back behavior, real data/actions and role access before release.

## 2. Rebuild boundary

- Create a new, independent Supabase project, schema, authentication configuration, storage, Edge Functions, policies and notification infrastructure.
- Do not reuse or connect the previous Apper backend, database, tables, policies, auth, storage or deployment.
- Do not connect TaskBuddy to MAHADEV/DRAGON USDT or VALMO in any way.
- Keep the previous Apper project intact unless the owner explicitly authorizes a separate change.
- Never commit credentials, service-role keys, private keys, access tokens or production secrets.

## 3. User roles and applications

### Customer
Discover available services; manage profile and addresses; create and manage bookings; review price breakdown and scope; track booking progress; communicate through supported channels; access bills, history, support and feedback.

### Partner
Complete onboarding and verification; declare skills and service areas; manage availability; receive only eligible requests; accept/reject according to the approved workflow; perform work; update booking status with required evidence; view earnings, payouts, support and feedback.

### Founder/Admin
Manage platform configuration, categories, areas, Customers, Partners, verification, bookings, disputes, support, pricing governance, payments, payouts, reports, safety and audit records. The Founder/Admin's SAARTHI AI acts as a proactive AI Business Manager: monitors authorized business modules and app/system health; produces A-to-Z reports; detects anomalies, bottlenecks and technical issues before complaints where telemetry permits; identifies gaps and business needs; recommends improvements; prepares and tracks authorized staff tasks; escalates critical issues; and verifies outcomes. High-impact decisions require authorized human approval.

There is no assumption that staff departments are active at launch. Founder is the initial operational authority; staff roles and departments remain governed by their own approval/status.

## 4. Confirmed service categories

The previously recorded category set includes:

- Home Services
- Hospital Assistance
- Government Office Assistance / Official Work
- Document & Form Assistance
- Office & Business Assistance
- Pickup & Drop
- Senior Citizen Assistance
- Other Personal Tasks

Category activation is controlled by launch readiness and the authoritative rule register. A category being listed does not by itself mean it is active in every area.

## 5. Universal restrictions and safety boundaries

- All bank-related work/services are prohibited.
- Illegal activity, bribery, unauthorized access to private data/property, dangerous or restricted goods, medical treatment by unqualified persons, and unlicensed legal/financial work are prohibited.
- Hospital assistance is assistance/support, not diagnosis, medical treatment or representation as a licensed clinician.
- Customer provides cleaning materials, tools and consumables for cleaning tasks unless an approved category-specific rule says otherwise.
- Never expose a Customer's sensitive information to an unrelated Partner or another Customer.
- Escalate safety incidents and suspected unlawful requests; preserve relevant audit evidence.

## 6. Pricing and scope principles

- Do not apply hourly pricing universally.
- Hourly pricing is limited to Driving, Pet Care and genuinely time-based services where approved.
- Home Shifting, Cleaning and workload-based home services use fixed/scope-based pricing rather than an automatic hourly model.
- Show the Customer a clear price breakdown and the basis for the estimate before confirmation.
- Changes to approved scope or price require Customer approval; no silent substitutions or hidden fees.
- Any AI-generated price is an estimate/recommendation under approved pricing rules, not an unchecked authority to charge.

## 7. Confirmed service-specific decisions

### Pickup & Drop
Launch scope is Cycle/Two-Wheeler only. Three- and four-wheeler delivery is not part of the approved launch scope.

### Pet Care
Partner participation is opt-in; only eligible opted-in Partners should receive applicable requests.

### Home Shifting
Customer arranges and pays for the truck/tempo. Estimate/pricing may consider items, weight, floors, lift/stairs, distance, effort, time, difficulty and required Partner count. Multiple Partners may be required. Unloading, room placement and arrangement may be included in the approved scope. Partners verify items; scope/price changes require Customer approval. Payout is based on the approved workload; no hidden fees.

### Driving
Customer-owned vehicle only. The Customer selects a Two-Wheeler or Four-Wheeler driver. Only a Partner with a valid, verified licence for the matching vehicle category may receive that request. The Partner supplies driving service; the Customer supplies the vehicle.

### Partner request notifications
A Partner booking/request notification must prominently show the exact service category.

## 8. Booking history and feedback

- Customer booking search/filter includes Booking ID and Partner name search; date and service-category filters; separate Pending, Completed and Cancelled lists; and access to past booking details, bill and available photos.
- Customer & Partner App Feedback is for technical/usability problems (bugs, errors, broken screens, confusing app behaviour). AI can categorize and group recurring reports and show the Founder affected feature, frequency and impact. Founder prioritizes fixes. Reporter can see status and resolution. Service-quality feedback remains a separate workflow.

## 8.1 Customer & Partner location, tracking and permission requirements

**Owner-approved decisions (2026-12-10):**

- Customer booking address selection supports one-time current-device location or a Google Maps pin selection. The selected coordinates and resolved address are shown for review; the address remains editable.
- **Rule 198 — Final:** during an active booking, Customer and Partner can use mutual live location tracking across applicable services, with the Founder/Admin alert capability defined by the approved rule. Stop booking-based mutual tracking when the booking is completed or cancelled. Require clear notice, explicit consent and role-based access. The original complete Rule 198 wording must be recovered before adding untranscribed alert types or technical behavior.
- **App-open Location Permission Check — Final (clarified 2026-12-19):** whenever the Customer or Partner app is opened, check current device/browser permission status. On first app/site open, show a TaskBuddy permission explainer; only after the user taps Allow/Continue may the app invoke the real Android/browser location permission prompt. If already granted, do not show another OS prompt. If denied/revoked/permanently denied, explain the state and offer Settings guidance plus manual address entry. The app cannot silently grant OS permission. Website geolocation must be called directly from the user's gesture.
- Request only permissions needed by the feature being used. Photos/Camera permission is requested when the Customer invokes an attachment/capture feature; notifications only when the user enables booking alerts. Do not request Contacts or Microphone for the current booking flow.
- A denied location permission must not block unrelated app functions or manual address entry, except where a location-dependent action genuinely requires location.
- A one-time booking-address location capture is distinct from active-booking mutual live tracking.
- Any Google Maps/mobile map API key must be restricted to the selected Android app identifier/signing configuration and only the required APIs for the chosen app implementation. Never commit a server-side or unrestricted credential.

**Implementation status (2026-12-19):** Customer first-open permission explainer and user-confirmed native/browser location permission request are implemented in source; Partner first-open permission explainer and native request path are implemented in source. Android device acceptance and browser permission acceptance remain pending. Customer Website search-first embedded map picker includes Places autocomplete and reverse-geocoding code; its Website key is injected by CI, but live browser/API acceptance is still pending. Customer Android native embedded Maps SDK adapter is not yet integrated; do not open an external Maps app or reuse the Website key. Route polylines, distance/ETA and Rule 198 mutual live tracking are not yet complete. Do not describe these workflows as production-ready until CI, browser, Android physical-device, security and consent tests pass.

## 9. Launch strategy and readiness

Do not expand the service catalogue or activate unapproved ideas while the launch set is being prepared. Prioritize activating, testing and preparing already-finalized launch services. Public launch depends on sufficient verified Partner coverage in selected categories and launch areas.

Partner readiness must include:
- identity and eligibility verification;
- skills and required licences/certifications where relevant;
- vehicle/equipment readiness where relevant;
- availability and service-area coverage;
- backup capacity for operational resilience.

Do not publicly activate a service/area merely because the UI or database supports it.

## 10. AI governance

AI can assist with classification, routing suggestions, summaries, anomaly detection and operational insights. It must not autonomously make high-impact decisions such as final Partner rejection, safety determinations, disputes, refunds, payout holds, account suspension, or policy exceptions. Such actions require a clearly authorized human decision and an auditable record.

## 11. Status discipline

Every product rule and feature must have exactly one explicit status:
- **Final** — approved and may be implemented subject to dependencies and safety review.
- **Pending** — not approved; do not activate or silently implement as final.
- **Future** — intentionally deferred/inactive; do not expose as a live launch feature.

Historical reference: Rule 197 remains Pending; Rule 198 was approved Final by the owner on 2026-12-10; Rule 201 (Furniture Assembly/Installation) is Future/inactive. Utility bill payment was explicitly removed from TaskBuddy scope by owner instruction on 2026-12-09; do not design, implement, market or activate it unless the owner explicitly reverses this decision. The full text and statuses of all other historical rules must be recovered from prior source records before they are represented as verified.

## 12. Acceptance principle

A feature is not complete merely because a screen exists. Completion requires:
1. approved rule and status;
2. documented user flow and edge cases;
3. server-side authorization and validation;
4. database constraints/RLS where applicable;
5. auditability for consequential actions;
6. automated tests and manual Android-device testing;
7. error, loading, empty and offline/poor-network states;
8. privacy and safety review;
9. verified deployment configuration.


## 10.1 SAARTHI AI personal assistant model

- Every Customer and every Partner has an individual, role-scoped personal SAARTHI assistant.
- Founder/Admin has a manager-like SAARTHI Business Manager covering the whole authorized business operation, not unrestricted access for every staff member.
- Admin reporting must cover Customers, Partners, services, bookings, Operations, Finance, Support, Safety, Technology, notifications, app health and AI health as those modules become operational.
- Proactive monitoring must detect observable failures and abnormal patterns as soon as reliable signals arrive, ideally before Customer/Partner complaints. Coverage gaps and uncertainty must be disclosed.
- App-health monitoring includes crash/freeze and navigation signals, authentication, booking flow, assignment, location/permission, notification delivery, API/database/Edge Function health, integration failures, latency, release regressions and AI service health where telemetry exists.
- Each alert/report states evidence, time window, affected role/app/version/module, severity, confidence, impact, likely cause, recommendation, owner and resolution status.
- AI must provide proactive improvement suggestions and a prioritized gap/needs list, not only respond to incidents.
- Do not use covert screen recording, keystroke capture or unrestricted private-message monitoring. Telemetry must be purpose-limited, minimized, redacted, access-controlled and retained under an approved policy.
- AI may carry out only pre-approved reversible low-risk actions. Money movement, refunds, payout holds, safety, disputes, suspension/rejection, policy exceptions, pricing changes and production releases require authorized human approval.
- Do not fabricate reports for modules without authoritative data. Distinguish verified facts, calculated metrics, inferences and recommendations.


## 13. Confirmed platform distribution and private Admin system

- Customer: Android app, Google Play Store and direct APK, plus the Owner-approved public Customer Website at `https://taskbuddy-customer.pages.dev/`. The website and Android APK must use one canonical Customer source codebase wherever technically possible, with thin platform adapters only.
- Partner: Android app, Google Play Store and direct APK; no separate public website.
- Founder/Admin: private Android app only; no website or browser dashboard.
- The private Founder/Admin Android app uses the same TaskBuddy backend, authorization model and authoritative data as the Customer and Partner apps, with Founder-only modules and controls.
- Admin access is restricted to Founder and explicitly authorized staff. Enforce server-side role/resource permissions, secure sessions, audit logs and least privilege. A hidden URL or client-only route guard is not sufficient.
- Admin app must not be publicly discoverable; evaluate a suitable private Play distribution mechanism and controlled APK distribution before release.
- No website or browser-based Admin interface is permitted.
- Customer Website deployment is authorized only for the Customer surface. Do not publish a Partner website or public Admin website. The public Customer Website must keep booking/payment activation subject to existing Founder-controlled launch gates.
- Do not claim Android app delivery until packaged and tested on Android devices.


## Customer Website maps and permission implementation boundary (2026-12-19)

- The public Customer Website uses the separately restricted Website Google Maps key, injected only during the Customer build from GitHub Actions secret `TASKBUDDY_MAPS_WEB_CUSTOMER`. Never commit the key value or print it in build logs.
- Website address suggestions and map pin selection are user-initiated. The first-open explainer appears before permission request; browser geolocation permission is requested only after the Customer taps Allow/Continue on that explainer, using the same user-gesture call stack. Do not bypass browser controls.
- Keep complete manual address entry available when Maps, Places, GPS, permissions or network access are unavailable.
- Selecting a map pin or address is not permission to share live location with a Partner. Booking-time sharing remains subject to approved booking flow, notice and consent; Rule 198 live tracking is separate.
- The Website key is not an Android key. Native Android Maps continues to use its separately restricted Android key and requires its own verified native integration.
- The Maps UI remains subject to the existing Founder-controlled `maps_provider` feature control. This change does not enable that control, activate bookings or change Supabase data/policies.


## Customer marketplace UI and app navigation implementation boundary (2026-12-19)

- Customer home uses an original TaskBuddy marketplace layout: location selector, service-discovery hero, service cards, staged booking form, customer route navigation and bottom navigation. Visual interaction patterns may be inspired by familiar mobility/commerce apps, but TaskBuddy branding and service workflows remain original.
- Location permission status is checked at app-open. On first app/site open, the TaskBuddy explainer is shown and the platform permission prompt is invoked only after explicit Allow/Continue. Already-granted permission is not prompted again. GPS coordinates are captured only when the Customer explicitly selects Use current location. Maps/Places address search does not require device GPS permission.
- The Website Google Maps key is used only by the Customer Website. Android native map controls remain hidden until a separately tested Android adapter is available.
- App lifecycle preserves safe screen/scroll state and handles native Back without persisting passwords, OTPs or file inputs.
- No permission prompt is shown before the first-open explainer and explicit Allow/Continue action. Do not request disabled push notifications, Contacts, background location, camera or microphone at startup; request optional capabilities only when their approved feature is invoked.

## Customer Maps action-time safeguards (2026-12-19)

- Revalidate the Founder-controlled `maps_provider` feature flag immediately before every GPS request and every Website map-picker open; a stale visible control must not bypass a later Admin disable.
- Place suggestions require explicit Customer confirmation before becoming the selected booking address; map-pin-only selection retains the mandatory manual complete-address step. Source/www parity is enforced for the new Maps and lifecycle modules.


## 8.2 First-open permission introduction and location search-first UX (Owner instruction, 2026-12-19)

- On first launch/open of each app, show a clear, role-appropriate permission introduction before asking for any platform permission. Explain purpose, scope and manual/limited-use alternatives.
- For Android, request only the permission actually needed by the active, approved app feature through the native OS prompt after the user taps Allow/Continue in the introduction. Re-check status on resume; never repeat a prompt after grant, and guide denied/permanently-denied users to Settings without blocking unrelated app functions.
- For the Customer Website, browser security requires a user gesture before requesting geolocation. Show the TaskBuddy permission introduction immediately; the customer's Allow/Continue action triggers the browser's actual permission prompt. Do not attempt to bypass browser controls.
- Do not request disabled/unavailable capabilities (including push notifications while push delivery is disabled), Contacts, background location, camera or microphone at startup. Request those only when their separately approved feature is enabled and invoked.
- Location permission is not consent to share live coordinates with a Partner. Booking-scoped tracking remains governed by Rule 198 and its explicit consent requirement.
- Customer location discovery is search-first: show a prominent place/address search and autocomplete suggestions before the map. Render the map only after the customer selects a suggested place or explicitly chooses “Choose on map instead”. A selected result centers the map and pin; reverse geocoding and manual address correction remain available.
- Acceptance: first-open prompt on fresh install/site data; already-granted path without duplicate prompt; denied/permanently denied path; manual address fallback; website gesture-based browser prompt; search suggestions before map; map only on explicit action/selection; screen-reader labels; 320–430px layout; Android Back and browser Back behavior.


## 8.3 In-app maps and navigation boundary (UX-02, Owner instruction, 2026-12-19)

- A map opened from TaskBuddy must render inside the Customer Website or TaskBuddy Android app. Do not redirect to Google Maps, open an external map Intent, browser tab or third-party map app.
- Customer Website uses its referrer-restricted JavaScript key only inside the website map picker. Customer Android requires a native embedded Maps SDK view and the separately restricted Android key. Never reuse the Website key in Android.
- If map service is unavailable or disabled by the Founder-controlled `maps_provider` gate, stay in TaskBuddy and provide manual address entry; do not launch an external app.
- All TaskBuddy screens, map search, suggestions, selected-place preview, pin adjustment, address confirmation and booking navigation remain within the same app/site. Back/Home/system-back and browser-back return to the correct prior TaskBuddy screen.
- One-time address location capture is not consent for Rule 198 mutual live tracking. Rule 198 remains active-booking scoped with clear notice, explicit consent and role-based access.
- Acceptance includes no map external links/intents, in-page Website map, native embedded Android map, map failure fallback, source/www parity, 320–430px responsiveness and Android/browser Back behavior.

- Partner Android first-open permission flow: display a privacy explainer, check current location permission, request native OS access only after explicit Allow, do not repeat after grant, re-check on resume, and permit Not now with unrelated app functions available. Permission grant does not authorize background tracking or Customer/Admin sharing; Rule 198 consent and the separate Duty-ON proposal boundary remain unchanged.


## 14. Customer / Partner / Founder UI experience baseline (2026-12-18)

The Owner confirmed that TaskBuddy must deliver a polished, modern mobile-app experience using the interaction quality and visual hierarchy commonly seen in leading mobility and delivery apps (reference examples: Rapido, Zomato and Swiggy), while retaining TaskBuddy's own branding, service model, content and business rules. This is design inspiration only; do not copy another company's brand assets, wording, proprietary screens or business model.

### Shared quality bar
- Design for Android phones first: responsive layouts, readable type, safe-area awareness, thumb-friendly controls, clear hierarchy and no clipped/overlapping content.
- Use purposeful transitions, animated state changes, layered depth, subtle 3D perspective, polished cards, section groupings, drawers/sheets where useful, and clear loading/success/error/empty states.
- Motion must remain performant and support Android reduced-motion preferences. Do not use animation to disguise loading, missing data or failed actions.
- Every visible control must perform its stated action and report truthful success/failure. Do not introduce demo-only or fake-success interactions.
- Preserve authentication, business rules, data contracts, booking validation, permissions, accessibility and role-based access while improving presentation.
- Customer and Partner remain Android apps; no public Customer or Partner website is introduced. Founder/Admin remains a private Android app; do not create a public Admin website.
- Keep shared business logic, validation, API clients, contracts and reusable modules canonical across app targets where applicable. Use thin platform-specific adapters only where required.

### Role-specific visual identities
- Customer: welcoming marketplace, clean light surfaces, TaskBuddy Navy/Blue/Gold identity, location-first discovery, prominent service search/categories, useful nearby/availability sections, booking progress and simple persistent bottom navigation.
- Partner: professional field-operations workspace, dark Navy/Blue with Gold accents, clear availability and activation state, prominent new job offers, job details, booking-stage/OTP actions, navigation, earnings and support.
- Founder/Admin: private enterprise control center, deep Navy/Gold identity, dense but readable operational modules, KPI/data surfaces, grouped navigation, clear approvals and audit outcomes.
- Each role must have distinct information architecture, copy, visual treatment and navigation; changing only the logo or accent color is insufficient.

### Customer location-first experience
- Customer home must visibly expose service-location selection before booking: one-time current GPS capture, manual area/full-address entry, clear selected-location status and a map handoff where available.
- A GPS point is not a postal address. Never fabricate a street/house address from coordinates. Require the complete service address and Customer confirmation before booking.
- Check current location permission status on app open without automatically prompting the OS. Request permission only when the Customer taps a location action. Manual address entry and unrelated app functions remain available if permission is denied.
- A captured GPS point is used only for the explicitly selected service/booking context. Do not start background tracking or disclose it to a Partner merely because permission was granted.
- Partner app checks permission status on app open without prompting. GPS capture must be user-initiated; it is not a substitute for Rule 198 mutual active-booking tracking and must not silently share location with Admin or Customer.
- Rule 198 tracking requires its own approved notice, explicit mutual consent, booking-scoped authorization, lifecycle stop on completion/cancellation, security and device testing.

### Implementation and acceptance status — 2026-12-18
- Implemented in the current UI branch: Customer home location card with GPS action, manual address entry and map handoff; GPS capture no longer depends on the Admin-controlled maps-provider feature switch. Complete address remains required for booking.
- Implemented in the current UI branch: Customer and Partner app-open permission-status checks without an automatic OS prompt; Partner GPS check is user initiated and does not transmit coordinates.
- Implemented in the current UI branch: initial role-specific premium visual treatment, animated Customer/Partner screen entry, depth/card styling, Customer bottom-navigation treatment and Founder/Admin splash/depth treatment.
- Added in the current branch: Customer Android native Google Maps tap/drag pin picker using the official Capacitor 9 plugin. The selected point flows into the existing booking address snapshot; selecting a new point clears the previous address and the Customer must enter/confirm the complete postal address. Browser builds do not receive the Android key.
- No Google Maps API key, unrestricted key or billing setup may be committed to source. The Customer Android key is expected in the GitHub Actions secret `TASKBUDDY_MAPS_ANDROID_CUSTOMER`, restricted to the Customer package + approved signing fingerprints and Maps SDK for Android only. Keep quotas/budget controls and physical-device verification as release gates.
- Do not describe the UI or location work as complete/release-ready until the shared regression workflow, APK builds, physical-device checks and feature-level acceptance pass.

- Customer booking now includes an explicit pre-insert review/confirmation step: service, work details, full address, optional GPS point, date/time, skill and instructions are displayed; the booking row is created only after the Customer presses Confirm & submit. Server-side area, service, capacity and role validation still runs on final submission.

- Customer bottom navigation actions must be wired to real Home, Bookings, Support and Profile destinations; a visible tab without a working action is not acceptable.
- When a new GPS point is selected, clear any previously entered service address and require the Customer to enter/confirm the matching complete address. Never silently combine a stale address with new coordinates.

- Canonical-source rule: maintain one authoritative Customer/Partner/Founder source. The corresponding apps/*/www/index.html files are generated packaging mirrors only, not separate feature implementations; regenerate them from the canonical source and verify byte-for-byte consistency in CI.


## 14.1 Role-screen polish and responsive smoke coverage (2026-12-18)

- A second visual consistency pass has been added for Customer authentication, booking, booking history, support and profile surfaces; Partner onboarding/KYC, job/booking, earnings and support surfaces; and Founder/Admin navigation, search, mobile controls and data surfaces.
- The generated Android web entry points are synced from the canonical role source after these changes.
- Browser smoke coverage now checks role navigation destinations/module presence and horizontal overflow at 320, 360, 390 and 430 CSS-pixel viewport widths.
- These changes do not establish final UI acceptance. Real Android device checks, authenticated end-to-end flows, external Maps configuration/features, Rule 198 integration, and the complete APK CI matrix remain separate acceptance gates.


## Customer readability acceptance rule (2026-12-18)

All app screens must maintain clear foreground/background contrast, readable labels/placeholders/typed text, complete visible button labels, and no unintended clipping or horizontal overflow at narrow Android widths. Light cards within dark-themed surfaces must explicitly set their own dark text and light form-control palette rather than inherit global dark-theme colors. Customer Support contrast regression is covered by browser smoke assertions; extend equivalent visual/contrast checks to every role and screen before final UI acceptance.


## 14.2 Installed-app shell and file-style navigation acceptance (2026-12-18)

- Customer, Partner and private Founder/Admin must behave as installed apps, not as long browser pages: the brand/header and primary navigation remain persistent, the active content surface scrolls independently, safe-area insets are respected, and page-level horizontal overflow is prevented.
- Android/standalone mode now receives a dedicated app-shell viewport class: fixed bottom navigation, fixed app viewport, independently scrollable content panel/workspace, persistent admin module tools, and reduced-motion support.
- Customer Centre must expose Profile, Addresses, Payments, Updates, Support, Feedback, Rules, About and Account as separate file-like screens; Customer primary navigation remains Home, Bookings, Support and Profile.
- Partner primary navigation must open distinct Home, Jobs, Bookings, Earnings, Profile and Support screens. Navigation must not merely scroll a single long document to an anchor.
- Founder/Admin remains a private enterprise workspace with folder/module navigation, persistent module search and Back/Home controls.
- This app-shell CSS change is implemented in canonical Customer/Partner/Founder sources and synced Android web entry points. Screen-by-screen routing for all Partner and Customer modules remains a separate implementation and acceptance item; do not mark complete until browser smoke and Android device testing confirm it.
- No browser address bar/chrome is part of the native Capacitor APK. The WebView content itself must still use native app navigation patterns and must not expose a website-like long-scroll experience.


## 14.3 Video-referenced Android interaction and lifecycle acceptance (2026-12-18)

The Owner supplied a 62-second portrait mobile-app screen recording as the interaction reference. Apply its app-like navigation patterns to TaskBuddy's own approved modules; do not copy third-party branding, names, artwork, pricing, or unrelated ride/parcel/travel business flows.

- Customer home is a service-discovery screen with prominent search, location context, service-category cards, discovery sections and a clear booking path.
- Customer primary navigation opens distinct Home, Bookings, Support and Profile destinations. These are real screen states, not anchor-scroll shortcuts. Customer Centre retains its separate Profile, Addresses, Payments, Updates, Support, Feedback, Rules, About and Account sections.
- Partner primary navigation opens distinct Home, Jobs, Bookings, Earnings, Profile and Support destinations. Founder/Admin retains secure module navigation, search, Back and Overview/Home.
- Native Android system Back must unwind the in-app screen stack; the app's own Back controls must behave consistently. At the root screen, exit behaviour must be explicit and must not discard active form state without warning.
- Android Home/minimize is an OS action and must not be intercepted. On ordinary background/resume, retain the current screen, scroll position and in-memory form state; resume the relevant live-data refresh without navigating backwards or resetting the screen.
- Recent Apps return must resume the same screen when Android retains the process. If Android kills the process, restore the last safe route/scroll state only; never persist passwords, OTPs, payment secrets or uploaded file contents for convenience.
- Use smooth, restrained screen transitions, thumb-friendly bottom navigation, safe-area and keyboard handling, responsive widths, readable contrast, reduced-motion support and no horizontal overflow.
- The shared lifecycle bridge is implemented in a canonical shared module and copied into each generated Android web root. Native Back/foreground-resume behaviour still requires emulator and physical-device verification before release acceptance.


## 14.4 Android build pipeline reliability and native acceptance (2026-12-18)

- Android APK compilation, artifact naming and artifact upload must be independent of optional emulator availability. A hosted runner without KVM must not prevent a successfully compiled APK from being delivered as a clearly labelled debug/test artifact.
- Default Android CI runs repository Doctor, role-specific browser smoke, Capacitor asset/plugin sync and Gradle APK compilation for Customer, Partner and Founder/Admin, then uploads each APK artifact.
- Native emulator install/launch/UI snapshot validation is opt-in through repository variable `TASKBUDDY_ANDROID_EMULATOR_CI=true` and may be enabled only on a runner where `/dev/kvm` exists and the runner user has permission to access it.
- A skipped emulator stage is NOT a successful native runtime test. Production/Play Store release remains blocked until native install/launch, crash, navigation, permissions, keyboard/safe-area and physical-device acceptance are evidenced on a KVM-capable emulator or real Android devices.
- Verified failure cause on 2026-12-18: GitHub-hosted runner did not grant KVM access; x86_64 emulator exited with “x86_64 emulation currently requires hardware acceleration”, so ADB could not find emulator-5554. APK Gradle compilation and browser smoke had passed.

## 8.2 Customer Home location-first UX (implementation checkpoint 2026-12-19)

- Customer Home presents service-location search before service discovery: the Customer can type a pickup/service address and explicitly set it, open the in-app map search, or request one-time current location.
- Show the selected address/location and permission status clearly. Manual address entry remains available if Maps provider/key or location permission is unavailable.
- Customer Website Places search and native Android map picker are platform-specific adapters under one canonical Customer dashboard composition. Map interaction remains inside TaskBuddy; do not open an external Maps app/browser.
- Location permission is never silently requested by the dashboard module. Use the existing first-open explainer and explicit user gesture flow. No background location or automatic live sharing is introduced.
- A selected map point is not proof of Partner availability, nearest-Partner matching, route, ETA or live tracking. Dispatch remains server-authoritative; Rule 198 consent and booking-scoped tracking requirements remain separate.
- Acceptance: test real restricted Maps keys, provider disabled/missing-key fallback, autocomplete, map pin/reverse geocoding, GPS granted/denied, manual address, Android and Website parity, narrow screens and reduced motion. Do not call the UI complete before these checks pass.

### Screen navigation implementation notes — 2026-12-19
- Customer Account Centre starts with a folder-style section index; each selected section is a separate screen with an explicit return to the index.
- Partner Profile starts with a folder-style index; personal/work details, account identity, password/security and app preferences are separate nested screens. Back navigation returns to the profile index before leaving the Profile tab.
- Keep this as the minimum navigation pattern for additional feature areas; do not represent this initial implementation as completion of every app screen.

- Partner Profile folder index includes a dedicated Verification & Skills screen containing Personal KYC, live KYC photo, essential skill declaration, supporting skill documents and Vehicle RC. These are not Home dashboard cards. Preserve existing element IDs and backend contracts when moving their presentation.
- Provider availability, KYC state and document review status must be data-driven; a screen or button must not imply a verification has succeeded when the provider/backend has not confirmed it.
