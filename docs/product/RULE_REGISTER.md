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

- **Customer & Partner app-open Location Permission Check — Final (owner approved 2026-12-10):** whenever either app is opened, check the device's current location-permission status. If permission is already granted, do not show another OS permission prompt. If permission is denied/revoked, explain why location is needed and guide the user to the relevant Android/app settings or request permission when the platform permits. Never silently enable location or imply the app can grant OS permission itself. Request only permissions needed for the feature being used; do not request unrelated permissions.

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

- **TaskBuddy is Android-app-only:** do not create, host, deploy, or maintain any website or browser dashboard. Build separate Customer, Partner and private Founder/Admin Android apps. The HTML assets bundled inside Capacitor are app resources only, not a standalone website.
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


## Google Maps implementation record (2026-12-16; partial, not release-approved)

- Scope is limited to the Original Customer app (`com.taskbuddy.customer`) and Original Partner app (`com.taskbuddy.partner`). Founder/Admin (`com.taskbuddy.admin`) and all Staging apps/branches are excluded.
- Customer: existing opt-in GPS capture is retained; a Google Maps handoff opens either the captured coordinates or the entered address for visual verification. Existing booking creation stores captured latitude/longitude and source in the booking address snapshot.
- Partner: assigned-booking cards can open Google Maps navigation using saved booking coordinates when present, otherwise the assigned address. Unassigned offers continue to withhold the exact address.
- Change is isolated on `feature/original-apps-google-maps`; review PR: https://github.com/skelectronics1/taskbuddy-platform/pull/40 . No merge, production DB migration, key/secret configuration, APK release or deployment was performed.
- **Partially implemented:** native map panels and a draggable Customer pin are in the feature branch; Rule 198 foreground mutual live-location now uses a private Staging backend and authenticated Edge Function. Both participants' consent is required, and both clients automatically start/stop their foreground loops based on session status. A Google Maps route handoff alone is not live tracking. Native device tile/pin QA, two-account E2E, Places, reverse geocoding, Routes/ETA, background service and production key restrictions remain required. Do not mark Rule 198 implemented based on this partial handoff.
- This is an implementation record, not a new approved business rule or production activation. Preserve Rule 198 Final status and its existing consent/access/lifecycle requirements.


## Google Maps and Rule 198 engineering status (2026-12-16)

- Original Customer and Partner apps only; Staging and Founder/Admin excluded.
- Customer address verification and Partner assigned-job navigation hand off to Google Maps URLs. Captured booking coordinates remain in the booking address snapshot.
- Rule 198 foreground mutual tracking code added on the feature branch: authenticated Edge Function `taskbuddy-booking-live-location`, private session/latest-coordinate tables, mutual per-booking consent, role/assignment checks, 15-second client update/read loop while visible, 5-second write rate limit, 5-minute stale-point cleanup, reassignment consent reset, automatic stop/coordinate deletion on completion/cancellation, and read-only session-status polling so both participants automatically start and detect remote stops.
- Background location service, ongoing notification/battery handling, native in-app Maps SDK, draggable pin, Places search, reverse geocoding, moving map markers, Founder/Admin tracking alerts and expiring shareable active-booking location link remain incomplete. Do not call the whole Maps/live-tracking feature complete or production-ready until these are implemented and tested on real devices.
- Migrations are applied to Staging only; Edge Function v3 is ACTIVE in Staging with `verify_jwt=true`. Production migration/function remain untouched. No release or production activation was performed.


## Booking-to-Completion Experience direction (2026-12-16; approved UX direction, implementation pending)

- Scope: Original Customer (`com.taskbuddy.customer`) and Original Partner (`com.taskbuddy.partner`) apps only. Founder/Admin and Staging are excluded from this Maps/booking UX change.
- End-to-end journey must present clear, synchronized stages: booking details/review → booking placed/confirmation → Partner matching/assignment → Partner acceptance → Partner en route/live tracking → arrival → work started → any Customer-approved scope/time/price change → work completion confirmation → payment/settlement status → invoice/receipt → final success.
- The Customer-selected booking destination/address/map pin is the authoritative service destination. It may be different from the Customer's current physical GPS position. Partner navigation must use the selected booking destination, not silently replace it with the Customer's current GPS coordinates.
- Customer tracking view: show the currently assigned Partner's latest permitted live location, route/progress, last-updated time, estimated arrival time (ETA), and a manual Refresh action. ETA must be labelled estimated, refreshed from fresh route/location data, and shown as unavailable/stale when data is not reliable; never fabricate a live ETA.
- Partner view: show the exact assigned booking destination and navigation route. Partner's ETA to that destination is visible to the Partner; Customer sees Partner's ETA. Customer's current device GPS is not required merely to navigate to a separately selected booking destination.
- Booking placement is the Customer's instruction to perform the service at the selected destination and authorizes use of the address/map pin for fulfilment. It does not grant Android OS location permission or justify collecting the Customer's device GPS when it is not needed. Any live device-location collection must follow applicable platform permission, clear notice, purpose limitation, role-scoped access and Rule 198 safeguards. Do not silently bypass OS permission prompts or platform privacy controls.
- Tracking must be tied to the active booking and currently assigned Partner; reassignment invalidates prior Partner access/coordinates. Stop tracking and remove or expire live coordinates when the booking completes or is cancelled. Do not expose exact booking addresses to unassigned Partner offers.
- Visual direction: polished, fluid, dimensional/3D-inspired map presentation with smoothly interpolated moving markers, route progress, arrival states, skeleton/loading and network-stale states. Maintain legible labels, battery-conscious animation, reduced-motion/accessibility fallback and graceful 2D fallback on unsupported devices.
- Sound/notification direction: create an original TaskBuddy sound identity (do not copy Zomato/Rapido/Swiggy proprietary audio). Use short, distinct, non-intrusive cues for booking placed, Partner assigned/accepted, Partner approaching/arrived, work started, payment success/failure/pending, work completion and final success. Pair every sound with visible/in-app notification and status text; respect Android notification/channel settings, mute/Do Not Disturb, user sound preferences and accessibility. Avoid duplicate sounds for repeated refresh/poll events; critical payment outcomes must never be communicated by sound alone.
- Payment UI must reflect actual payment-provider/backend status only. Distinguish advance paid, balance due, cash collected, payment pending/failed/refunded and settlement/payout; never show success until verified by the backend/provider. Work completion and payment completion are separate states where the approved payment flow requires it.
- This section records approved experience direction, not a claim that these features are implemented. Native Maps SDK, 3D rendering, reliable ETA/routing, Android background tracking, sound assets/event wiring, full payment-state integration, device tests and production activation remain pending until separately verified.



## TaskBuddy original 3D motion and sound identity (2026-12-16; owner-approved creative direction)

- Owner direction: make the end-to-end Customer and Partner app experience 3D-animated from A-to-Z wherever it improves the experience, including booking, confirmation, matching, acceptance, live tracking, arrival, work start, payment, completion and success. Preserve performance, readability, accessibility and responsive layouts; use graceful 2D/static fallbacks on low-end devices or when reduced motion is enabled. Do not add animation that delays or obscures a critical action/status.
- Create a fully original TaskBuddy sound library; do not copy or imitate identifiable proprietary sounds, melodies, logos or sonic signatures from Zomato, Rapido, Swiggy or other brands. Sound character: warm, cute, reassuring, positive, gently energizing and satisfying; clear/present with a comfortably audible mix, but never harsh, shrill, startling, repetitive or fatiguing.
- Create separate short original cues for at least: booking submitted/confirmed; matching started; Partner assigned; Partner accepted; Partner en route; ETA materially updated (throttled); Partner nearby; Partner arrived; work started; Customer approval needed; work paused/resumed where applicable; payment initiated; payment success; payment pending; payment failed; refund initiated/completed; work completion submitted; Customer completion confirmation; invoice ready; final booking success; cancellation; and actionable error/network interruption. Avoid a sound for routine polling/refresh and avoid duplicate/repeated alerts for the same event.
- Sound assets must be generated/composed specifically for TaskBuddy, stored as versioned project assets, normalized and mastered for mobile playback, tested on common Android speakers/headphones, and mapped to event-specific notification channels. Provide user controls for sound on/off and notification preferences; obey Android channel settings, mute/Do Not Disturb and accessibility requirements. Do not force device media volume higher or override system volume. A louder/present mix means intelligible mastering within normal OS/user volume controls, not volume escalation.
- Each important sound must have a matching visual/text/haptic alternative where supported. Payment success/refund/completion states must be confirmed by backend/provider state and must never be inferred from audio playback.
- Acceptance criteria: no clipping/distortion; no sudden high-frequency spikes or startling peaks; consistent perceived loudness across cues; brief durations; no sound overlap storms; event deduplication; localization-safe (no spoken language dependency unless separately approved); reduced-motion and silent-mode operation remain fully functional.
- This is a creative/product direction only. No audio files, 3D assets or event wiring are claimed complete until created, integrated and verified in the apps.

## TaskBuddy original in-app sound cue engine — implementation increment (2026-12-16)

- Customer and Partner app code now includes a small original Web Audio synthesis module with distinct short tonal patterns for recognized successful booking, matching, route/arrival, work-start, payment-success and completion messages.
- Both apps expose an in-app Sound on/off control; preference is stored locally per app installation. Playback waits for a user gesture/browser audio unlock and respects the user's selected setting and operating-system volume. No forced volume changes.
- This is a first functional sound-cue foundation, not the completed sound library requested in the creative direction above. It does not yet include recorded/mastered audio assets, every event-specific cue, Android notification-channel integration, durable cross-device preference sync, haptic mappings, or full event deduplication. Current event mapping is based on success-status message text and must be replaced by authoritative booking/payment event IDs before production.
- No 3D map renderer, native Maps SDK, draggable pin/Places/reverse-geocoding, route/ETA engine, background location service or full payment-state UX is claimed complete.
- Tracking implementation currently still asks each participant to explicitly consent in-app as well as the Android OS permission. The owner's later direction that booking/Partner terms should cover the in-app agreement requires a separately reviewed terms-version/acceptance data design before changing the backend contract; terms do not bypass Android OS permission.
- Status: source implementation added on feature/original-apps-google-maps; build/CI and Android device verification pending. No production migration/deployment/merge/release performed.

## Native Google Maps implementation increment — Customer and Partner (2026-12-16)

- Added the Capacitor-9-compatible `@capgo/capacitor-native-map` v9 adapter to Customer and Partner app dependencies. It provides native Google Maps on Android, Apple MapKit on iOS, and a web fallback when configured; TaskBuddy's current distribution scope remains Android.
- Customer booking intake now has an in-app native map panel with a draggable service-destination pin. The chosen booking pin is stored separately from current-device GPS and remains the authoritative destination for Partner navigation.
- Partner booking cards now have a live-map panel that can render the latest mutually shared Customer/Partner location points as native markers. The initial map camera uses a 45-degree angle where supported.
- Android manifest configuration reads `TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY` from the GitHub Actions environment and never embeds the key in repository source. The repository secret must be configured by the Owner; the Android key must ultimately be restricted to the exact package names and signing SHA-1 fingerprints.
- This is native map and pin/marker integration source, not yet a verified functioning Maps release. Until the build secret is set and a real Android device test succeeds, the UI must report map unavailability and retain manual-address/external-Google-Maps fallback.
- Places autocomplete, reverse geocoding, route Directions/ETA, continuous animated route progress, customer-side live map markers, approved terms-version tracking, background location service, and end-to-end booking/payment completion experience remain incomplete.
- No production database change, migration, Edge Function deployment, merge, APK release or production deployment was performed.

## Customer-side live map and dimensional motion increment (2026-12-16)

- Customer booking tracking now has a native live map panel showing the latest mutually shared Customer/Partner markers. Partner booking tracking has the corresponding panel. Both panels are feature-gated by the existing `maps_provider` control and explicitly hide/show native map resources.
- Added lightweight perspective/3D motion to booking progress and route nodes, with reduced-motion overrides. The native map camera uses a 45-degree angle where the platform supports it.
- Both apps now explicitly state that ETA is displayed only when verified route data exists; no guessed ETA is presented.
- The native map adapter awaits the plugin v9 `NativeMap.create(options)` Promise before placing markers. A prior unsupported second-callback pattern caused a false readiness timeout and was corrected under TB-MAP-20261216-001; TaskBuddy Doctor now guards the one-argument API contract and shared/Customer/Partner adapter parity.
- These remain source-level integration changes pending final Android debug build and real-device validation. The Customer/Partner location session still requires explicit in-app mutual consent in addition to OS permission. The approved terms-based agreement redesign is not implemented yet.
- No Directions/Routes API ETA, Places autocomplete, reverse geocoding, continuous route progress, background location, original recorded audio library, full 3D assets or end-to-end payment/invoice integration is claimed complete.

## Booking event sound wiring increment (2026-12-16)

- Customer now plays the booking-placed cue only after the booking insert succeeds; matching/assignment, en-route, work-start, completion and recognized paid/advance-paid state transitions are mapped to sound cues when a prior state exists in the active app session.
- Partner maps en-route, work-start and completed status transitions to corresponding cues. The existing 4-second same-message deduplication remains active.
- This is partial event-driven wiring. Payment success still depends on the booking row's verified payment_status transition, and the current sandbox payment UI is not proof of a production gateway/webhook. Assignment events loaded on first app launch do not replay historical cues. All other event-specific sounds and native Android notification channels remain pending.


## Partner incoming-order notification sound — Owner-approved design (2026-12-16)

- **Decision:** A newly received Partner booking offer must use a distinct, pleasant, reassuring, calming and clearly audible TaskBuddy tone, with enough presence to be noticed in a busy environment without sounding harsh, startling or alarm-like.
- **Implementation:** Warm major-key melody, prominent but controlled loudness envelope, one deliberate repeat, and separate event mapping from route/work/payment/completion cues.
- **Trigger discipline:** Play only when a new offer ID is first observed after initial offer-list initialization. Do not play for historical offers, routine refreshes, or the same offer repeatedly.
- **User/system controls:** Respect the Partner's Sound on/off preference and Android/device volume. The app must not force or secretly raise system volume.
- **Status:** Foreground/live-app implementation added on feature/original-apps-google-maps; real Android audibility QA and background/terminated-app FCM notification delivery remain incomplete. Do not mark the end-to-end notification feature production-complete until those gates pass.


## Workstream status register — active implementation (2026-12-16)

This register tracks implementation state against approved rules; a passing source check alone does not mean a feature is production-ready. Status values: **DONE** = code + required automated checks + required manual/provider verification complete; **IN PROGRESS** = source work exists but acceptance gates remain; **BLOCKED** = a dependency, security finding or approval prevents safe completion; **PENDING** = not yet implemented.

| ID | Work item | Status | Evidence / remaining acceptance gates |
|---|---|---|---|
| TB-WIP-01 | Customer/Partner native map panels, draggable Customer destination pin and shared-location markers | IN PROGRESS | Staging maps_provider is ON; migrations 20261215205713/20261215205827 applied; Edge Function v3 ACTIVE with verify_jwt=true. Latest isolated Staging run 49702056516 passed both builds: Customer artifact 16955611918 and Partner artifact 16954744709. Mutual-consent status polling, own-consent reset and remote-stop handling added; four Node regression tests passed in both Customer and Partner jobs and Security run 49702056527. Physical-device map/pin/live-marker QA and two-account E2E, Places, reverse geocoding, Routes/ETA and background tracking remain pending. |
| TB-WIP-02 | Partner new-offer foreground sound | IN PROGRESS | Source implementation and live offer-ID trigger exist. Real-device audibility/volume QA remains; background/terminated delivery depends on FCM. |
| TB-WIP-03 | Security workflow source/www synchronization | DONE | Root cause TB-BUILD-20261216-001 corrected. Security run 49647407697 passed CodeQL, Secret Scan, npm audit and TaskBuddy Doctor. Newest run 49701468267 is pending for the mutual-consent changes. |
| TB-WIP-04 | CodeQL high-severity findings on PR #40 | IN PROGRESS | CodeQL job in Security run 49647407697 completed SUCCESS. Individual Code Scanning alert closure state remains NOT VERIFIED; newest CodeQL run 49701468267 is pending. |
| TB-WIP-05 | Rule 198 Terms/Privacy live-location disclosure | IN PROGRESS | Terms and Privacy drafts version 2026-12-16 now disclose active-booking-only sharing, both participants' inline Share live location action, Android OS permission, stop/withdraw, reassignment cleanup and foreground-only operation. No separate popup. Legal review remains required before public launch. |
| TB-WIP-06 | Background/terminated-app Partner order notifications | PENDING | Complete native FCM workflow, notification channel/sound configuration and Android device QA. |
| TB-WIP-07 | Live location background service, Routes/ETA and end-to-end map experience | PENDING | Current tracking is foreground-only. Background service/visible notification/battery behavior, Places/reverse geocoding, verified Routes/ETA and real-device E2E remain pending. No background tracking is active. |

**Current implementation sequence:** finish the already-started PR #40 Maps/live-location/3D/sound increment and its CI/security/device acceptance first. After it is verified, take the next approved rule/work item from the Master Rule Book one at a time, update this register and the corresponding role rulebook/traceability records, and only then move to the next item. Pending/Proposed rules remain non-final and are not silently activated.


## NativeMap v9 readiness regression correction (2026-12-16)

- **Root-cause ID:** TB-MAP-20261216-001.
- **Fix:** Shared, Customer and Partner adapters now await `NativeMap.create(options)` directly; the unsupported second callback was removed.
- **Regression guard:** TaskBuddy Doctor asserts the v9 readiness contract and all three adapter copies remain byte-identical.
- **Evidence:** Security dependency-audit/Doctor job 49641712962 passed; Doctor emitted the NativeMap readiness guard PASS and reported 0 failures on commit 2f850fb. CodeQL and Android APK build were still in progress at update time; device/provider acceptance remains pending.


## Live-location authorization and withdrawal correction (2026-12-16)

- **Root causes:** TB-SEC-20261216-001 (mutable user_metadata role claim) and TB-LOC-20261216-001 (pending consent could not be withdrawn).
- **Fixes:** Edge Function role now comes only from trusted app_metadata; a pending participant can withdraw and clear both consent timestamps; the other participant must re-consent. A participant-stopped session can restart only after both parties start again.
- **Regression evidence:** TaskBuddy Doctor checks app_metadata authorization, withdraw action, shared/Customer/Partner helper parity and both app UI controls. Doctor passed on commit 9bb0e1d. Staging deployment and device acceptance remain pending.


## Staging live-location backend readiness (2026-12-16)

- Staging-only migration `20261215205713_20261216100000_booking_live_location_tracking` applied; follow-up `20261215205827_booking_live_locations_user_idx` applied.
- Staging Edge Function `taskbuddy-booking-live-location` deployed ACTIVE v1 with `verify_jwt=true`.
- Both private location tables have RLS enabled, no client policies and no direct anon/authenticated grants. Service-role access is limited to the authenticated Edge Function.
- Security Advisor's RLS-enabled/no-policy finding is intentional for these two tables. Performance Advisor no longer flags the user foreign key as unindexed; unused-index findings are expected because the Staging location tables have no rows.
- This is Staging only. Production migrations/functions remain undeployed; device/E2E acceptance remains pending.


## Staging APK and backend verification (2026-12-16)

- Isolated Staging APK run 49644778156 completed SUCCESS for Customer and Partner. Artifacts: Customer 16930171036 (0.1.24-staging.1), Partner 16928878182 (0.1.27-staging.1). Both builds passed Production-URL isolation, Staging package ID, `is_prod:false`, signing and native Maps manifest checks.
- Run 49646342710 completed SUCCESS after the TaskBuddy Doctor migration-path correction; use Customer artifact 16930262595 and Partner artifact 16930681982 for device QA.
- Staging migration versions 20261215205713 and 20261215205827 are applied; Edge Function v1 is ACTIVE with JWT verification. Staging has zero auth users and zero bookings, so real booking/location E2E still requires test accounts and a test booking.
- Latest Security run 49647407697 passed all jobs: CodeQL, Secret Scan, npm audit and TaskBuddy Doctor. Code Scanning alert closure state is still NOT VERIFIED separately.
- Production-connected debug artifacts from run 49641693631 must not be installed for QA. Only the isolated Staging APKs are approved for device testing.


## Latest verified Staging APKs and Security run (16 December 2026)

- Staging APK run 49646342710 completed SUCCESS for Customer and Partner. Customer artifact 16930262595 (0.1.24-staging.1); Partner artifact 16930681982 (0.1.27-staging.1). Both passed package ID, Staging Supabase, Production URL isolation, is_prod:false, signing, Maps manifest and Doctor checks.
- Latest Security run 49647407697 completed SUCCESS for CodeQL, Secret Scan, npm audit and TaskBuddy Doctor.
- Use these latest Staging artifacts; earlier artifact IDs 16930171036/16928878182 are superseded.


## Mutual-consent synchronization fix (16 December 2026)

- Root-cause ID TB-LOC-20261216-002: the first participant's app returned after recording pending consent and did not start GPS updates when the second participant later consented; the other client could also retain a stale local controller after remote stop.
- Added authenticated read-only `status` action to the Edge Function; both apps now poll while waiting/active, auto-start on mutual consent, and stop their local loops when a remote stop/reset is detected.
- Made server `stop` idempotent; location points are cleared. Pending cancellation remains supported.
- Added `scripts/test-booking-live-location.mjs` with four regression cases; Security and Staging workflows run it after Doctor. Security run 49702056527 passed 4/4; Customer Staging job in run 49702056516 passed Doctor and 4/4; Partner build is still running.
- Staging Edge Function v3 ACTIVE with JWT verification; source read-back matches branch. Production remains untouched.


Latest verification detail (16 December 2026): Security run 49702056527 completed SUCCESS for CodeQL, Secret Scan and npm audit; Doctor reported 0 failures and 2 environment warnings; mutual-consent Node tests reported 4 passed/0 failed. In Staging run 49702056516, both Customer and Partner jobs completed SUCCESS including Doctor, all four tests, isolation checks and APK builds. Latest artifacts: Customer 16955611918; Partner 16954744709. Do not mark WR-003 DONE until Partner build and physical-device/two-account acceptance pass.


Final CI update (16 December 2026): Staging run 49702056516 completed SUCCESS for both Customer and Partner. Customer artifact 16955611918; Partner artifact 16954744709. Both jobs reported TaskBuddy Doctor 0 failures/0 warnings and all four mutual-consent tests passed (4/4). Security run 49702056527 passed CodeQL, Secret Scan, npm audit and the same four regression tests. Physical device and two-account E2E acceptance remain outstanding.
