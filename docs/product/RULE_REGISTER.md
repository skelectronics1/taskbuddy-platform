## Partner assigned-booking in-app map — implementation checkpoint (2026-12-19)

- Partner assigned-booking query already retrieves `address_snapshot`; Customer booking creation stores the selected map pin as `address_snapshot.latitude` and `address_snapshot.longitude`. The Partner UI now exposes an in-app map action only when both finite coordinates are present.
- The map uses the existing Capacitor Google Maps plugin, centers on the persisted booking pin, and shows the assigned service location. It does not fabricate a road route, distance, travel time or ETA.
- The optional “Show my location” action requests/uses device location only after a Partner tap, adds a one-time position to the map, and explicitly does not start background tracking or share coordinates with Customer/Admin.
- The existing `maps_provider` Admin feature control is checked before opening the map. Missing coordinates, disabled feature control, missing key, denied permission or map SDK failure retain the textual assigned-address fallback.
- Android build workflow now supports a separate Android-restricted `TASKBUDDY_MAPS_ANDROID_PARTNER` secret; it is injected into the generated Partner manifest and runtime config without committing the key.
- Release gate: add/verify a Google Maps Android key restricted to package `com.taskbuddy.partner` and the Partner signing certificate fingerprint, then rerun CI and verify map rendering on a physical Android device. Until that secret is configured, the Partner map intentionally reports that Maps is unavailable.
- Live road routing/ETA, navigation guidance, and Rule 198 live sharing remain separate unimplemented/disabled capabilities; do not represent the two-pin map as live tracking.

# TaskBuddy Rule Register

**Purpose:** Single index for product-rule approval and implementation status.  
**Status:** Incomplete historical transcription — do not treat missing rows as approved.

## Status definitions

- **Final:** explicitly approved. Implementation may proceed after dependencies and acceptance criteria are documented.
- **Pending:** awaiting a decision. Must not be activated or silently treated as final.
- **Future:** deferred/inactive. Keep out of launch workflows unless explicitly re-approved.

## Known rule records

| Rule | Subject | Status | Recorded decision |
|---:|---|---|---|
| 1 | Customer work details | Final | “Customer अपने काम की पूरी जानकारी, पता, समय और जरूरत बताएगा।” Previously recorded as Final in the project history; archive the original source for full provenance. |
| 2 | Scope increase approval | Final | “काम बढ़ने पर Partner कारण बताएगा और Customer की मंजूरी लेगा।” Previously recorded as Final in the project history; archive the original source for full provenance. |
| 3 | Extra time and price approval | Final | “अतिरिक्त समय और कीमत पहले मंजूर करवानी होगी।” Previously recorded as Final in the project history; archive the original source for full provenance. |
| 11 | AI Partner matching | Final | “AI सही Skill, दूरी और उपलब्धता वाला Partner खोजेगा।” Previously recorded as Final in the project history; archive the original source for full provenance. |
| 17 | AI booking preparation | Final | “AI Customer से जानकारी लेकर Booking तैयार करेगा।” Previously recorded as Final in the project history; archive the original source for full provenance. |
| 16 | Service categories | Final | Approved category set is recorded in MASTER_SPEC.md; category launch activation remains readiness-controlled. |
| 41 | Customer Membership Tiers | Final | Silver, Gold and Platinum membership tiers; exact benefits and eligibility should be recovered from the original approved rule before implementation. |
| 42 | Partner Live Selfie & AI Face Verification | Final | Partner live selfie and AI-assisted face verification; exact liveness, manual-review and retention controls must be recovered before implementation. |
| 43 | Cancellation and Advance Refund | Final | If a booking is cancelled and no reassignment is made, full advance refund is due automatically; exact triggering conditions and refund workflow must be recovered before implementation. |
| 44 | Admin Coupons & Promotions | Final | Admin-managed coupons/promotions; exact eligibility, limits and stacking rules must be recovered before implementation. |
| 45 | Booking Priority by Membership | Final | Booking priority order: Platinum → Gold → Silver → Regular; exact operational limits must be recovered before implementation. |
| 46 | Book Again | Pending | Awaiting owner approval; do not implement or activate. |
| 99 | Service-quality feedback | Existing separate workflow | Do not merge service-quality feedback into technical/app usability feedback. Recover exact original wording/status. |
| 109 | AI Smart Internal Department Coordination | Finalized in prior product discussion; launch activation deferred | Coordinates Operations, Customer Support, Partner Support, Finance, Safety and Technical; assigns owner/deadline/status, tracks handoffs and delays, alerts on pending/delayed tasks; Super Admin has unified view. Distinct from HR/staff management. Staff/departments are not active at launch. |
| 139 | Customer Booking Price Breakdown | Finalized in prior product discussion | Show work price and estimate/effort basis. Recover full approved wording and status metadata. |
| 140 | Customer Booking Search & Filter | Final | Search Booking ID/Partner name; filter by date/category; separate Pending, Completed and Cancelled lists; open past booking details, bill and available photos. |
| 173 | Customer & Partner App Feedback | Final | Technical/app usability feedback only; AI categorizes/groups recurring reports and surfaces affected feature, frequency and impact to Founder; Founder prioritizes; reporter sees status/resolution. Service-quality feedback remains under Rule 99. |
| 195 | Customer-owned vehicle driving service | Final | Customer supplies vehicle; Partner supplies driving service; approved time-based pricing includes hourly, half-day, full-day and approved extended-hour pricing. |
| 196 | Customer & Partner Driver Service Preferences | Final | Customer chooses Two-Wheeler or Four-Wheeler driver; only Partners with a valid, verified matching licence receive the request. |
| 197 | Historical rule not recovered | Pending | Do not implement or activate. Recover exact title and text. |
| 198 | Universal Customer & Partner Live Location Tracking | Final | Owner approved on 2026-12-10: enable mutual live location tracking for Customer and Partner during an active booking across applicable services, with the Founder/Admin alert capability described in the original rule. Stop booking-based mutual tracking when the booking is completed or cancelled. Require clear notice, explicit consent and role-based access. Recover the original full text before implementing details not transcribed here. |
| 199 | Home Shifting | Final | Customer arranges/pays truck/tempo; AI estimate considers workload factors; multiple Partners as needed; unloading, room placement and arrangement; item verification; Customer approval for scope/price changes; fixed payout for approved workload; no hidden fees. |
| 200 | Partner booking notification category prominence | Final | Exact service category must be prominent in Partner booking notification. |
| 201 | Furniture Assembly/Installation | Future | Proposed future category/service; inactive and not launch-enabled. |

## Approved cross-cutting requirements (numbering to be cross-checked)

- **Customer & Partner app-open Location Permission Check — Final (owner approved 2026-12-10; clarified 2026-12-19):** whenever either app is opened, check current location-permission status. On first app/site open, show a TaskBuddy permission explainer. Only after the user taps Allow/Continue may the app request the platform's real location permission. Both Customer and Partner must have this role-appropriate first-open flow. If already granted, do not show another OS prompt. If denied/revoked/permanently denied, explain the state and provide platform Settings guidance plus manual address fallback. Never silently enable location or imply TaskBuddy can grant OS permission itself. Website browser prompts must be invoked directly from the user's gesture. Request no unrelated or disabled capabilities.

## Proposed requirements (not Final; approval/scope still required)

- **Partner Duty-ON Live Location to Admin:** Partner location should be fetched at login and shared with authorized Admin users while Partner Duty is ON; stop Admin live tracking when Duty is OFF. Define explicit Partner notice/consent, visibility, update frequency, retention, battery/network behavior, stale-location handling and emergency access before marking Final. This is separate from Rule 198's Customer–Partner active-booking mutual tracking.

## Other recorded product constraints (rule number to be cross-checked)

- All bank-related work prohibited.
- Utility bill payment: removed from TaskBuddy scope by owner instruction on 2026-12-09. Do not implement or activate unless explicitly re-approved.
- Pickup & Drop launch is Cycle/Two-Wheeler only; no 3/4-wheeler delivery.
- Pet Care is Partner opt-in.
- Customer supplies cleaning materials/tools/consumables.
- Home shifting uses fixed/scope pricing, not universal hourly pricing.
- Driving and Pet Care are hourly/time-based where approved; do not generalize hourly pricing to all categories.
- Hospital assistance is not medical treatment.
- Illegal/bribery, dangerous/restricted goods, unqualified medical work, unlicensed legal/financial work and unauthorized private data/property use are excluded.

## Historical rules 1–201: transcription workflow

The full exact wording of Rules 1–201 is not currently present in this repository. The above is a partial verified register, not a replacement for the historical master record.

Before implementation of any rule whose exact text/status is missing:
1. retrieve the original rule from prior conversation/source record;
2. transcribe exact title, scope, exclusions, dependencies and status;
3. record approval provenance/date where available;
4. resolve contradictions explicitly with the owner;
5. only then mark the rule implementation-ready.

Never infer a missing rule from a neighbouring rule number. Never change Pending/Future to Final without explicit approval.


## Newly confirmed product direction (2026-12-10)

- **Distribution clarification (Owner-approved 2026-12-19):** Customer is delivered as Android app (Play Store/direct APK) and the public Customer Website `https://taskbuddy-customer.pages.dev/`. Both must share one canonical Customer source codebase wherever technically possible, with only thin platform adapters. This narrowly overrides the earlier Android-only restriction for the Customer Website only. Partner remains Android-only; Founder/Admin remains private Android-only. Do not create a public Partner or Admin website. Customer Website publication does not activate bookings, payments, or other launch-gated operations.
- **SAARTHI personal assistants:** each Customer and each Partner has an individual, role-scoped personal assistant. Founder/Admin receives a manager-like Proactive AI Business Manager for authorized A-to-Z operations, reporting, follow-up and improvement guidance.
- **Proactive app-health monitoring:** monitor available Customer/Partner app and backend telemetry to identify observable crashes, workflow failures, latency, location/permission issues, notification failures, API/database/integration errors and regressions as soon as signals are available, preferably before complaints. Every alert must carry evidence, severity, impact, confidence, recommended checks/fix, owner and status. No promise of detecting uninstrumented failures.
- **Proactive suggestions:** AI should identify business and product gaps, risks, capacity needs and improvement opportunities, rank them and explain supporting evidence. Suggestions do not become approved rules or production features automatically.
- **Autonomy and privacy:** only pre-approved reversible low-risk actions may run automatically. High-impact financial, safety, dispute, account, pricing and release decisions require authorized human approval. No covert screen/keystroke surveillance or unrestricted private-message monitoring. New telemetry/data collection requires explicit Owner approval.

## Additional historical rule recovery still required

- Exact wording/status for all remaining rules is not available in the verified register. In particular, Rules 75–79 have only partial thematic recollection (alternatives, attendance, fair distribution and backup); do not invent individual titles or wording.
- Rules 1, 2, 3, 11 and 17 above are recorded from prior discussion, but their original source records should still be archived to complete provenance.
- The historical report that Rules 1–40 were Final is not enough to reconstruct missing individual rule text. Rules not transcribed here remain unverified and must not be inferred.

## Recovered records from earlier conversations (2026-12-11)

These entries were recovered from prior conversation summaries, not from a complete archived verbatim transcript. Preserve the recovered scope only; do not invent missing acceptance criteria. Original transcript provenance should be attached when it becomes available.

| Rule | Subject | Status | Recovered record and implementation boundary |
|---:|---|---|---|
| 171 | Startup Customer & Partner Onboarding Guide | Final (recovered summary; provenance incomplete) | AI guides Customers and Partners step by step through registration/onboarding, booking, tracking, completion and payout journeys. No launch Training Staff are assumed. Implement only after exact screens, eligibility checks and role-specific workflows are verified. |
| 172 | Startup Free Trial & First Booking Offer | Final (recovered summary; provenance incomplete) | Founder controls the first-booking discount amount/percentage, eligible services and offer period. Customer sees the final discounted price before confirmation; AI should identify obvious offer abuse. Do not activate an offer, discount value or eligibility rule until Founder configures and approves the commercial settings. |
| 173 | Customer & Partner App Feedback | Final | Already recorded above. Applies to technical/app usability feedback; service-quality feedback remains Rule 99. |
| 174 | Customer & Partner Help Centre | Pending | Title recovered only. Detailed scope, channels, escalation, support hours, SLA and approval provenance are not recovered. Do not implement as a final workflow yet. |

### Recovery integrity note

- Rules 171 and 172 are recorded as previously reported Final in a prior conversation summary, but their verbatim original wording and approval evidence are not archived in this repository. Treat the recovered summary as a bounded record, not permission to invent missing details.
- Rule 174 remains Pending because only its title was recovered.
- This recovery update does not change any existing Pending or Future status and does not activate services, offers, payment providers, OTP, Partner onboarding or production features.


## Confirmed UI/UX and location implementation direction (2026-12-18)

The Owner confirmed a premium Android experience inspired by the interaction quality and section/booking patterns of Rapido, Zomato and Swiggy, but with TaskBuddy's own branding, modules, wording and service model. This is a product-design direction, not permission to copy third-party assets or business models.

- Customer, Partner and Founder/Admin must have genuinely distinct role-specific design systems, information architecture, screen layout, navigation and language.
- Use modern visual hierarchy, polished cards/sections, smooth transitions, tasteful 3D/depth effects, purposeful animation, responsive layouts and fully functional controls. Maintain readability, accessibility, performance and reduced-motion support.
- Customer home must visibly offer current location, manual area/address selection and clear location status before booking. GPS coordinates do not replace a complete, Customer-confirmed service address.
- Customer and Partner apps check location-permission status when opened without automatically triggering the Android permission prompt. Request permission only when the user initiates a location action. Manual address entry remains available.
- GPS permission alone does not authorize background tracking or sharing. Rule 198's mutual active-booking tracking remains separately consent-based and booking-scoped.
- Implementation status on branch feat/premium-ui-location-experience-20261218: Customer location-first home and visible GPS/manual location controls added; Partner permission-status/GPS check added without transmitting coordinates; role-specific premium styling and animation layers added. Physical-device and full feature acceptance remain pending.
- This note does not create or renumber a product Rule and does not change any existing Final/Pending/Future status.

- Customer booking interaction refinement on the UI branch: show a truthful request summary and require a separate explicit Customer confirmation before creating the booking. Existing server-side service-area, eligibility, daily-limit and role validation remains authoritative.

- Acceptance clarification: Customer bottom-navigation tabs must open their real destinations. Selecting a new GPS point clears a previously entered address so the booking cannot silently pair stale address text with new coordinates.

- Canonical-source acceptance: generated apps/*/www/index.html entry points must match their authoritative apps/*/index.html source exactly. Do not maintain separate role-app feature implementations in generated copies.


- Installed-app viewport refinement (2026-12-18): native/standalone Customer, Partner and Founder/Admin surfaces must use a full-height safe-area-aware app shell, persistent brand/header and fixed bottom navigation, with the active content region scrolling independently. The Customer Centre's Profile, Addresses, Payments, Updates, Support, Feedback, Rules, About and Account remain separate file-like sections. Partner bottom navigation is being converted from anchor scrolling to distinct Home, Jobs, Bookings, Earnings, Profile and Support screens. This is an implementation requirement, not a new business Rule.
- Implementation update: native app-shell CSS and safe-area handling are present in all three canonical role entry points and generated Android web assets. Partner navigation now switches separate content panels and updates browser/native history state. Customer Support contrast has a final explicit light-background/dark-text cascade guard. Latest automated verification is pending; do not mark final acceptance until all CI and physical-device checks pass.
- Deployment remains blocked pending successful APK/browser CI, real-device tests, Google Cloud Maps project/billing/restricted keys and API enablement, Rule 198 booking-scoped mutual live-location implementation, and Cloudflare Pages/Admin Access/CORS configuration. No production deployment or APK distribution has been performed by this branch update.

- CI root-cause correction (2026-12-18): the Customer Support contrast assertion was parsing computed RGB colors with an over-escaped digit regex, producing an empty RGB vector and a false contrast ratio of 1. The UI computed foreground/background values were dark-on-white; the smoke-test parser is corrected to match numeric RGB components. Re-run the full browser/APK workflow before acceptance.


- Google Maps native address selection implementation update (2026-12-18): Customer Android uses the official Capacitor 9 Google Maps plugin with a tap/drag pin picker. The Customer must still enter and confirm the complete service address; selecting a new pin clears stale address text. The restricted Android key is injected from GitHub Actions secret `TASKBUDDY_MAPS_ANDROID_CUSTOMER` into generated Android assets only and is never committed. Missing secret keeps map controls disabled while GPS/manual address entry remains available. This one-time location selection does not enable Rule 198 live tracking, background location or Customer–Partner sharing. Release acceptance requires CI and physical-device verification.


- Video-reference clarification (2026-12-18): the Owner supplied a portrait mobile-app screen recording. Its interaction pattern is the design reference for TaskBuddy's Customer service-discovery home, distinct bottom-tab destinations, profile/account sections, nested screens and Back flow. Only TaskBuddy-approved services/modules and TaskBuddy branding may be used; do not reproduce third-party ride/parcel/travel services, names, logos or artwork.
- Navigation/lifecycle implementation update: Customer tabs now switch separate Home, Bookings, Support and Profile screens and push history state; Partner tabs retain distinct content screens and gain a Back handler; Founder/Admin exposes its module stack to the shared lifecycle bridge. Customer Centre sub-sections unwind to Profile before leaving the Profile screen.
- Shared Android lifecycle bridge records the current safe route and scroll position on background/pagehide, restores them on resume, emits a resume event for live refresh, listens for native Back when the Capacitor App bridge is available, and leaves Android Home/minimize to the operating system. It deliberately does not persist credentials, OTPs or file contents.
- Status: source and generated Android asset changes are committed to the open Draft PR. Browser smoke/Doctor/CI and Android emulator/physical-device checks are pending; do not describe the video implementation as fully accepted or distribute APKs until they pass.


## Customer Website maps implementation record (2026-12-19)

- Owner-approved delivery scope: add interactive map pin selection and address suggestions to the public Customer Website using the separately restricted Website key. This is a location-entry interface, not a new live-tracking permission or authorization.
- Keep the existing Founder-controlled `maps_provider` gate. Do not enable it or change database configuration as part of the UI integration.
- Show the first-open permission explainer and request browser geolocation only after the Customer taps its Allow/Continue action. Keep that request inside the browser's user-gesture call stack. Preserve manual address entry and clear fallback messages.
- No change to Rule 198: active-booking Customer–Partner live tracking remains separately consent-based and is not activated by choosing a map pin.
- Android native map integration remains a separate platform adapter using the Android-restricted key; do not use the Website key inside Android.


## Customer marketplace UI implementation boundary (2026-12-19)

- Customer Website marketplace presentation, service-discovery sections, booking-step UI and navigation are presentation/workflow changes only; they do not activate any service, area, booking or payment gate.
- On app open, check permission status and show the first-open TaskBuddy explainer. Request the real OS/browser location permission only after the Customer/Partner taps Allow/Continue; never prompt again after grant. Request GPS coordinates only when a location-dependent action is selected. Do not request microphone/photos at startup; request them only when their respective features are used.
- Do not request push-notification permission while push notifications remain disabled. Do not add location tracking or share coordinates merely because the Customer selected a map pin or address.

## Customer Maps action-time safeguards (2026-12-19)

- Recheck the existing Founder-controlled `maps_provider` flag at the moment of each GPS/map action, not only when rendering controls. A disabled or unreadable flag must fail closed and retain manual address entry.
- A Places suggestion is not committed until the Customer confirms it. A raw map pin is not a complete service address and must not bypass the required address field.


## Customer map pin reverse-geocoding implementation record (2026-12-19)

- Customer Website map clicks and draggable-pin changes now invoke Google Maps JavaScript Geocoder to resolve the selected coordinates to a formatted address.
- The resolved address is populated into the address field for Customer review before confirmation. If lookup fails or returns no result, the map coordinates remain selectable and the Customer is instructed to enter the complete address manually.
- A request sequence guard prevents a slower response for an older pin position from overwriting the latest selection.
- The implementation is synchronized byte-for-byte between `apps/customer/modules/location/customer-maps-web.js` and `apps/customer/www/modules/location/customer-maps-web.js`; the latter is the generated web/Android asset copy.
- This does not enable the Founder-controlled maps feature gate, request GPS permission, activate bookings, or authorize live tracking. It does not implement route polylines, distance/ETA, native Android geocoding or Rule 198 live tracking.
- Validation remains pending: latest-head CI, real browser/API-key test, feature-gate test and Android device test. Do not mark this integration production-ready until those checks pass.


| UX-01 | First-open permission introduction and search-first location picker | Final (Owner instruction, 2026-12-19) | Show a clear permission explainer at first app/site open; request only feature-required OS/browser permissions after an explicit Allow/Continue action. Website geolocation prompt must be gesture-triggered. Do not request disabled push, Contacts, background location, camera or microphone at startup. Location permission is not live-tracking consent. Customer location picker must show autocomplete search first and reveal the map only after a result selection or explicit “Choose on map instead”. Preserve manual address entry and denial paths. |


## In-app navigation and embedded maps requirement (UX-02, Owner instruction, 2026-12-19)

- All primary TaskBuddy flows, screens, map selection, address search, pin confirmation and booking steps must remain inside the active TaskBuddy Android app or Customer Website. Do not use an external Google Maps URL, Android map Intent, browser tab or third-party map app for a TaskBuddy map action.
- Customer Website map controls open the embedded TaskBuddy map picker in the same page. Android Customer must use a native embedded Maps SDK view with the separately restricted Android API key; never place the Website JavaScript key in Android or use an external Maps app as a fallback.
- If the native map SDK/key is not ready or the Maps feature gate is disabled, keep the user in TaskBuddy and provide manual address entry with a clear unavailable message. Do not silently redirect outside the app.
- Android native Back, browser Back, in-app Back/Home, safe areas and supported edge/system gestures must return through TaskBuddy's own screen stack. OS permission dialogs are the only expected platform-owned prompts in this flow.
- A map selection or one-time GPS lookup does not grant live-tracking consent. Rule 198 remains separately notice/consent and active-booking scoped.
- Acceptance: no map-related external href/intent; Customer Website embedded map opens in-page; Android native embedded map opens inside the app; map unavailable path stays in-app; selected address returns to the correct booking field; 320–430px screen, system Back and browser Back tests.

- Partner implementation: first-open location explainer, current permission check, explicit Allow/Not now actions, native permission request after Allow, resume re-check, and no background/live sharing implied by permission grant. Physical Android acceptance remains pending.

## Cross-role UI/UX architecture standard — owner direction (2026-12-19)

**Status:** Final design direction; implementation and acceptance remain in progress.

- One primary feature per dedicated screen; unrelated features must not be merged into a single page.
- Use file/folder-style grouped rows for profile, settings, KYC, earnings, support and other feature areas. Each row opens its own relevant detail screen.
- Keep Customer, Partner and Founder/Admin navigation and permissions role-specific. Founder-only approvals remain separate from Department Admin access.
- Modern TaskBuddy visual language must be consistent, readable, responsive, motion-conscious and accessible. Every visible control must be functional or explicitly disabled with an explanation.
- Screen presence is not completion: require action-level tests, back-navigation tests, empty/loading/error/success states, responsive/no-clipping checks and physical-device acceptance.
- Do not introduce fake map routes, ETAs, data, decorative buttons, filler cards or unapproved live modules.

### UI navigation implementation record — 2026-12-19
- Customer account areas and Partner profile subsections must be opened from folder-style lists into dedicated screens; unrelated sections are hidden while a detail screen is active.
- Nested Back returns to the immediate folder index first. Role-level navigation and browser history must remain intact.
- Acceptance remains pending until CI/browser interaction checks and physical-device Back/navigation tests pass.

- Partner verification is a dedicated Profile folder/screen, separate from Home. Personal KYC, live photo, essential skills, supporting skill documents and Vehicle RC must remain grouped there; opening another profile folder hides this content.
- The verification screen does not imply that DigiLocker/API integrations or verification actions are live unless the connected provider/backend reports that status.
