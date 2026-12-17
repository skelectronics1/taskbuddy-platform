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


## 17 December 2026 — append-only SAARTHI, Support and Maps overlays (WR-004)

These cross-cutting implementation records do not invent or renumber global Rule IDs. They preserve Rule 174 as Pending for the full Help Centre/SLA specification and keep Staging implementation separate from Production approval.

### TB-SAARTHI-20261217-002 — role-scoped read-only TaskBuddy context
- Customer persona: may use only the signed-in Customer's own profile, bookings, support tickets/messages, wallet and approved active service/area context.
- Partner persona: may use only the signed-in Partner's own profile, assigned bookings, support tickets/messages, finance ledger, payouts, cash limits/obligations/refills, KYC review status and skill-document status. Customer details are limited to the assigned booking and minimum job need.
- Founder persona: the allowlisted Founder may use company-wide TaskBuddy summaries and topic-relevant support, booking, finance, KYC and system records.
- Internal read access never grants cross-user disclosure. SAARTHI is read-only: no ticket creation/reply/status changes, refunds, payouts, suspensions, approvals, feature changes, or other business mutations. Chat transcript storage is not business-record authority.
- Staging `saarthi-chat` Edge Function v8 is ACTIVE with JWT verification. Context retrieval is partial/curated, not yet a verified A–Z table inventory. All SAARTHI feature switches remain OFF; live Gemini response and role-isolation tests remain NOT VERIFIED. Gemini secret presence has not been independently verified.

### TB-SUPPORT-20261217-001 — support-first handling
- Customer and Partner support are core operational paths. Existing `customer_support` and `partner_support` feature controls are ON in Staging; ticket creation and participant-scoped message RLS are present. Admin Support Desk is connected.
- Admin queue now sorts unresolved tickets first, then urgent/high/normal/low priority, then newest. This is queue ordering only; it does not define a new SLA.
- SAARTHI must acknowledge support issues, use verified own-ticket/booking context, identify urgency, and recommend escalation. It must never claim a ticket was filed, replied to, refunded or resolved without verified records. `saarthi_support_drafts` remains OFF.
- P0/P1/P2/P3 labels are advisory triage guidance only; formal response times, escalation owners and SLA remain Pending under Rule 174.

### TB-MAPS-20261217-001 — Staging Google Maps and mutual live location
- Customer booking address map picker uses Maps JavaScript API + Places Autocomplete (New), map pin selection and existing GPS selection. Partner assigned bookings expose Google Maps navigation. Admin booking records expose Google Maps location links.
- Customer and assigned Partner live-location UI requires both participants' explicit consent. Staging `taskbuddy-booking-live-location` Edge Function v5 enforces JWT, Customer/assigned-Partner authorization and both `maps_provider` + `live_location_tracking` server-side switches. Inactive-booking cleanup occurs on the next status check; background/terminated-app guarantees are NOT VERIFIED.
- Browser key placeholders are present in each app's `maps-config.js` and remain blank. No API key is committed. Maps switches remain OFF; API request, key restrictions, quota/billing, route/ETA and physical-device behavior are NOT VERIFIED. No paid billing was enabled by this work.

### TB-BUILD-20261217-001 — source/www drift regression
- First PR #42 Android CI attempt failed TaskBuddy Doctor because only maintained `www` copies had been edited. Root source and `www` copies are now synchronized; `write-web-version.mjs` copies Maps modules/config; TaskBuddy Doctor now checks these copies. Latest CI is rerunning; APK result remains pending until workflow completion.


### TB-BUILD-20261217-002 — Staging APK environment isolation
- Root cause: the generic Production debug-APK workflow ran for a PR targeting the Staging branch. The Staging-only environment flag was not set in that workflow, so the Customer Capacitor configuration fell back to the Production OTA URL and the HTML contained the Production Supabase URL/publishable key.
- Impact: a debug Customer APK artifact was produced with Production backend references. It was NOT installed, opened, or used; no Production data was accessed. The artifact is explicitly NOT FOR TESTING and must not be distributed.
- Fix: the generic Android debug workflow is restricted to `main`. Dedicated Customer and Partner/Admin Staging workflows now run for PRs targeting `staging/customer-apk-isolation`, check out the PR head, set `TASKBUDDY_STAGING_BUILD=1`, inject the approved Staging URL/publishable key, transform app assets and enforce zero Production URL references before compilation. TaskBuddy Doctor now fails closed when Staging build inputs are missing.
- Release gate: only dedicated Staging artifacts may be tested. Inspect the built APK's Capacitor app ID, OTA URL, Supabase project ref, publishable-key project ref and telemetry flag; require the three `.staging` app IDs, Staging project ref `ikiwbynlobyyquiwwymp`, and zero Production project references. No APK is accepted based on a generic debug build.
