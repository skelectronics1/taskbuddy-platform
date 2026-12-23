# TaskBuddy — Product Foundation Specification

**Product tagline:** Everyday help. Trusted local partners.  
**Status:** Foundation draft — approved decisions are recorded below; unresolved historical rules must be recovered and verified before implementation.  
**Last updated:** 2026-12-10

## 1. Product direction

TaskBuddy is a local-services platform connecting Customers with eligible, verified Partners. The confirmed platform delivery structure is defined in [Platform Delivery Decision](PLATFORM_DELIVERY_DECISION.md): Customer Android App, Partner Android App, and private Founder/Admin Android App. No website, browser dashboard, or web deployment is part of the product. All three apps connect to one unified Supabase backend with strict role-based authorization. Admin app distribution must remain private/restricted and not publicly discoverable. Each app has role-specific navigation and workflows. Do not treat the app's bundled WebView assets as a standalone website.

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
- **App-open Location Permission Check — Final:** whenever the Customer or Partner app is opened, check the current device/browser location-permission status. If already granted, do not show another OS permission prompt. If denied or revoked, explain the purpose and guide the user to grant permission through the platform's supported prompt or app/site settings. The app cannot silently grant OS permission.
- Request only permissions needed by the feature being used. Photos/Camera permission is requested when the Customer invokes an attachment/capture feature; notifications only when the user enables booking alerts. Do not request Contacts or Microphone for the current booking flow.
- A denied location permission must not block unrelated app functions or manual address entry, except where a location-dependent action genuinely requires location.
- A one-time booking-address location capture is distinct from active-booking mutual live tracking.
- Any Google Maps/mobile map API key must be restricted to the selected Android app identifier/signing configuration and only the required APIs for the chosen app implementation. Never commit a server-side or unrestricted credential.

**Implementation status:** Customer permission introduction and booking-form GPS/map-picker controls are present. Customer and Partner app shells now perform a best-effort app-open geolocation permission-status check through the platform Permissions API where supported; they explain denied/not-yet-granted states and preserve manual address entry without prompting at app launch. Devices/WebViews without that API receive a clear fallback. Native-device permission behavior still requires physical Android testing. Rule 198 foreground mutual live tracking is implemented on the feature branch and its Staging backend is active: both booking participants must tap the inline Share control and grant Android location permission; the first participant now waits for the other and automatically begins when mutual consent is complete. Status polling also detects a remote stop/reset. Staging has no test users or bookings yet, so two-account device acceptance remains pending. Background tracking is not active. Native map tiles/pin, Places, reverse geocoding and verified Routes/ETA still require device/provider acceptance. Do not describe the overall Maps/live-location experience as production-ready.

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

- Customer: Android app, Google Play Store and direct APK; no separate public website.
- Partner: Android app, Google Play Store and direct APK; no separate public website.
- Founder/Admin: private Android app only; no website or browser dashboard.
- The private Founder/Admin Android app uses the same TaskBuddy backend, authorization model and authoritative data as the Customer and Partner apps, with Founder-only modules and controls.
- Admin access is restricted to Founder and explicitly authorized staff. Enforce server-side role/resource permissions, secure sessions, audit logs and least privilege. A hidden URL or client-only route guard is not sufficient.
- Admin app must not be publicly discoverable; evaluate a suitable private Play distribution mechanism and controlled APK distribution before release.
- No website or browser-based Admin interface is permitted.
- Existing Customer PWA/web shell is a legacy starting point only. Preserve it during migration until replacement is verified; do not claim Android app delivery until packaged and tested on Android devices.

## 14. Customer/Partner native maps and booking-to-completion experience — implementation status

- Customer booking destination is a user-selected address/map pin and is authoritative for fulfilment and Partner navigation. Current Customer GPS must never silently replace a separately selected destination.
- Customer and Partner apps now contain a Capacitor 9-compatible native map integration foundation. Customer can select/drag a booking pin; Partner can open a map panel for latest shared participant location markers. The Android key is injected from a GitHub Actions secret, not source code.
- Live participant location remains foreground-only, booking-scoped and subject to OS permission and current in-app mutual consent. No covert background tracking. Terms acceptance cannot replace Android OS permission.
- GitHub Actions confirms the non-empty Maps secret is injected into the Customer/Partner build environment and the native manifest-configuration step passes. Actual Google Maps tile rendering, Places/reverse geocoding and Routes/ETA still require provider and real-device verification; package/SHA-1 key restrictions remain release gates. Background service, full 3D assets, full event-driven sound library and complete payment/receipt flow remain implementation gaps.
- Production migration/deployment, PR merge, APK release and production deployment require separate explicit approval.

## 14.1 Customer/Partner map UI and motion implementation increment

- Customer booking tracking and Partner booking tracking now each have a native live map panel for latest shared participant markers. Customer destination selection remains a separate draggable booking pin.
- Map panels respect the existing `maps_provider` feature control. The native adapter now awaits the Capacitor plugin's `NativeMap.create(options)` readiness Promise and retains lifecycle cleanup/fallback handling. A prior unsupported second-callback pattern that caused a 12-second timeout was corrected on PR #40.
- Subtle dimensional progress/route motion is added with reduced-motion support. Native map tilt is set to 45 degrees where supported.
- ETA is intentionally not fabricated: it remains unavailable until verified routing/ETA data is integrated. Places, reverse geocoding, Directions/ETA, terms-based tracking acceptance, background tracking, complete sound library and end-to-end payment flow remain outstanding.

## Booking event sound wiring increment (2026-12-16)

- Customer now plays the booking-placed cue only after the booking insert succeeds; matching/assignment, en-route, work-start, completion and recognized paid/advance-paid state transitions are mapped to sound cues when a prior state exists in the active app session.
- Partner maps en-route, work-start and completed status transitions to corresponding cues. The existing 4-second same-message deduplication remains active.
- This is partial event-driven wiring. Payment success still depends on the booking row's verified payment_status transition, and the current sandbox payment UI is not proof of a production gateway/webhook. Assignment events loaded on first app launch do not replay historical cues. All other event-specific sounds and native Android notification channels remain pending.


## Partner incoming booking alert sound

A newly delivered Partner booking offer uses a dedicated TaskBuddy sound: warm, pleasant, reassuring and calming, but prominent enough to be noticed in a busy environment. It must not be harsh, startling or alarm-like. The sound is distinct from route, work-start, payment and completion cues; it plays once with a controlled repeat only for a newly observed offer ID after the initial list load. Historical offers and routine refreshes remain silent. The Partner sound preference and Android/device volume are respected; TaskBuddy must never force system volume. Foreground sound implementation is present on the Customer/Partner development branch. Background or terminated-app notification sound requires the separate native FCM delivery workflow and real-device verification.


## Implementation control — one work item at a time (2026-12-16)

- The current active task is to complete the in-progress Customer/Partner Maps, booking live-location, dimensional motion and Partner incoming-order sound workstream on PR #40 before starting unrelated feature work.
- Completion is gated by the existing Master Rule Book and this Master Control Blueprint: approved rule/status, source implementation, backend authorization/data safeguards where applicable, source-to-Android bundle parity, automated CI/security checks, real Android/provider verification, documented limitations and regression coverage.
- Track every item in `docs/product/RULE_REGISTER.md` (TB-WIP IDs), update this Master Spec, the relevant role-specific rulebook and the existing traceability/source/version records as the work advances. Do not create disconnected checklists or standalone notes.
- Do not mark a work item DONE merely because an APK builds or a screen exists. Use IN PROGRESS, BLOCKED or PENDING until every applicable acceptance gate is verified.
- After the current workstream is closed, implement the next approved rule in sequence, one at a time. Pending/Proposed decisions remain inactive until the Owner approves them.
- Existing release controls remain unchanged: no production migrations/Edge Function deployments, PR merge, APK publication/release or production deployment without the separately required explicit approval.


## NativeMap v9 readiness correction (2026-12-16)

- Root cause TB-MAP-20261216-001: the previous adapter supplied an unsupported second callback to `NativeMap.create` and awaited a callback Promise that never resolved. The v9 method accepts one options object and resolves with the ready map.
- Shared, Customer and Partner adapters now use `await NativeMap.create(options)`. TaskBuddy Doctor includes a regression guard for this API contract and adapter parity.
- Security dependency-audit/Doctor passed on commit `2f850fbf748a7ff559ef05a3179e2976e630563a`; the Doctor guard reported PASS and zero failures. Full CodeQL/Android workflow and device acceptance remain separate gates.


## Rule 198 live-location disclosure and withdrawal update (2026-12-16)

- Terms of Service and Privacy Policy drafts are versioned 2026-12-16 and describe active-booking-only Customer/assigned Partner sharing, Android OS permission, stop/withdraw behavior, reassignment cleanup, and the current foreground-only boundary.
- Customer and Partner booking cards use the inline **Share live location** action; no separate mutual-consent popup is introduced. Both participants must start sharing. A pending request can be withdrawn; withdrawal clears both pending consent timestamps so a fresh mutual start is required.
- The Edge Function now authorizes role only from trusted `app_metadata`; Doctor checks the authorization/withdrawal contract and helper parity.
- Legal review remains required before public launch. No background service, FCM location transport, or Production deployment is implied by this documentation.


## Staging-only Rule 198 backend verification (2026-12-16)

- Migration `20261215205713_20261216100000_booking_live_location_tracking` and index follow-up `20261215205827_booking_live_locations_user_idx` are applied to Staging only.
- Edge Function `taskbuddy-booking-live-location` is ACTIVE v1 in Staging with JWT verification enabled.
- The two location tables have RLS enabled, no client policies and no direct `anon`/`authenticated` table grants. Service-role access is restricted to the authenticated Edge Function. The Security Advisor's no-policy finding is intentional; the user-FK performance warning was fixed by the follow-up index.
- Staging `maps_provider` is ON. Staging currently has zero auth users and zero bookings, so real two-account booking E2E cannot yet be run. Create Staging test accounts/bookings before validating live participant tracking.
- No Production migration or Edge Function deployment has occurred. Terms/Privacy version 2026-12-16 remain drafts requiring legal review before public launch.


## Mutual-consent synchronization regression correction (2026-12-16)

- Root cause TB-LOC-20261216-002: the first participant's app returned after recording pending consent, so only the second participant started GPS updates; there was no read-only session-status action to wake the first client or detect a remote stop.
- Edge Function now exposes an authenticated read-only `status` action. Customer and Partner controllers poll while waiting and while active, automatically start their own 15-second foreground location loop when both consent, and clear their local controller when the session is stopped/reset.
- The `stop` action is idempotent and clears location points. Pending request cancellation remains supported.
- Added four Node regression tests and wired them into Security and isolated Staging workflows after TaskBuddy Doctor. Security run 49702056527 passed all four tests; Customer Staging job in run 49702056516 passed Doctor, all four tests and APK build. Both Customer and Partner Staging APK jobs completed SUCCESS in run 49702056516; artifacts 16955611918 and 16954744709. Both Doctor checks reported 0 failures/0 warnings and all four regression tests passed.
- Staging Edge Function version 3 is ACTIVE with JWT verification enabled; deployed source read-back matches the branch. Production remains untouched.
