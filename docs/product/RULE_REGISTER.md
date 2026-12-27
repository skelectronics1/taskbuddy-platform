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


## Confirmed decisions recovered from Founder conversations (2026-12-27)

These entries are owner-confirmed in the project conversation history. They supplement, and do not silently rewrite, older numbered rules. Historical rule numbers are not assigned here because the original numbered source text is incomplete.

| ID | Subject | Status | Confirmed decision / implementation invariant |
|---|---|---|---|
| FIN-01 | Normal service payment split | Final | Customer pays 50% advance and 50% on service completion. |
| FIN-02 | Gift Service payment | Final | Gift Service is paid 100% upfront. |
| FIN-03 | Wallet restrictions | Final | Wallet is optional, service-only, non-withdrawable; customer explicitly chooses it; partial wallet payment is supported; refunds go to wallet. |
| FIN-04 | Partner payout channel | Final | Partner earnings payouts are online only. |
| FIN-05 | Partner cash-credit limit | Final | Cash collection is managed separately from Partner earnings. Initial limit ₹1,500. Cash collected is not deducted from earnings. Eligible Razorpay refill restores available limit and can reactivate a limit-blocked Partner under server rules. |
| FIN-06 | Cash-credit limit adjustment | Final | Automatic limit increases may use work volume, continuity, workflow/status trends, reliability, complaints, dues and refill history; Founder/Admin retains manual increase/decrease control with reason and audit. |
| PAY-01 | Gateway direction | Final | Razorpay is the approved payment-gateway direction. Production activation remains blocked until credentials, webhook signature verification, reconciliation, refund/payout controls and acceptance tests are complete. Existing Cashfree sandbox schema is not approval to use Cashfree in production. |
| GROW-01 | Reward eligibility | Final | Reward points are earned only on eligible completed bookings, not simply on booking spend or booking creation. |
| GROW-02 | Reward expiry | Final | Reward points expire after 15 days. Expiry must be server-enforced and auditable. |
| GROW-03 | Membership qualification | Final | Membership uses a rolling 12-month count of completed bookings. Existing Silver/Gold/Platinum tier names remain; exact thresholds/benefits must use previously approved values and must not be invented. |
| GROW-04 | Reward redemption profit floor | Final | A redemption must preserve at least ₹2 TaskBuddy profit after applicable costs and discounts. |
| GROW-05 | Referral reward | Final | After the referred customer’s first qualifying completed booking, the referral pool is 1% of actual TaskBuddy net profit, split 0.5% to referrer and 0.5% to referred customer. Calculate from actual net profit, never gross booking value. |
| LEAD-01 | Partner leaderboards | Final | Local, City and State partner leaderboards are live rankings. Monetary/reward eligibility is restricted to the State leaderboard’s monthly Top 3. Reward amount/type/timing must come from Founder-approved configuration. |
| OPS-01 | Partner offer response timeout | Final | Offer timeout is 10 seconds by default and Admin-configurable. Explicit rejection and no-response are separate outcomes. |
| PRICE-01 | Fare increases | Final | A booking may have at most five fare increases. Each increase must be justified, auditable and shown for customer approval; no silent price change. |
| OTP-01 | Booking OTP sequencing | Final | First stage OTP is generated after Partner acceptance. Later required stage OTP is generated only after the prior stage is verified. Completion OTP is issued only after first required verification succeeds. No short countdown timer; invalidation follows used/cancelled/completed stage lifecycle. |
| PROMO-01 | Profit-validated offers/campaigns | Final | Founder-configured offers/coupons/campaigns must pass profit validation. Do not auto-activate a loss-making offer. Customer must see eligibility and final payable amount before confirming. |

| BOOK-01 | Booking for another person/location | Final | Customer may book a service for another person and/or a different destination. Keep the selected service destination distinct from device GPS; recipient contact is booking-scoped and exposed to the assigned Partner only after assignment. |

| AUTH-01 | Customer & Partner authentication | Final | Customer and Partner account sign-in uses email + password. Keep password login enabled. Mobile OTP may be used for signup/onboarding phone verification and mobile-number changes; changing a number requires verification of both old and new numbers. Do not convert sign-in to OTP-only. |

### Implementation status boundary

- The decisions above are confirmed business rules, not proof that the corresponding backend workflows are implemented.
- Current production schema inspection found no dedicated coupons/promotions, reward-points ledger, referral ledger or partner leaderboard tables. These features remain implementation-pending until secure schema, server-side calculations, role access, admin controls, client UI and tests are added.
- Existing payment-order schema is Cashfree-oriented sandbox groundwork. It must not be treated as a production Razorpay integration.
- No production data, schema, payment, refund, payout or booking activation was changed while recording this section.

- Partner offer timeout: current branch now explicitly applies the approved 10-second default to newly created offers in `taskbuddy-booking-dispatch`; Partner app shows a live countdown and disables expired actions. Admin-configurable timeout remains PENDING because the current production schema has no timeout setting and must be added through a reviewed migration before it can be exposed safely.

## Owner-confirmed amendments and experience decisions (2026-12-27 — append-only)

The following decisions supplement the records above. Preserve existing topic-local IDs; do not assign invented IDs to decisions whose historical identifier has not been recovered.

### Booking identity and booking-scoped communication

- **CUS-092 — Customer Booking Reference ↔ Internal Booking ID (Final):** The Customer-facing Booking Reference is a separate, immutable, unique public lookup/display identifier. It maps one-to-one to the immutable internal Booking ID. Enforce uniqueness in the database and index the mapping. Example public display format recorded in the conversation: `TB-271226-1615-K7M9` (format example; generation/collision rules must be implemented server-side). The internal ID remains the primary key and the only booking identifier used by backend relations/integrations, including payments, refunds, support tickets, Partner assignment, OTPs, invoices and audit logs. Never expose the internal ID to Customer or Partner.
- **Customer–Partner Chat lifecycle (Final):** Booking completion and cancellation immediately revoke Customer and current Partner access to that booking's Chat and attachments. Partner reassignment revokes Customer and old Partner access to the old session; Customer and newly assigned Partner receive a new session on the same internal Booking ID. The new Partner cannot read old messages or attachments. Old session content remains available only to authorized Admin audit under retention rules. Enforce revocation in backend/database authorization, not only by hiding UI.
- Chat remains booking-scoped; no Global Messages Inbox. Do not allow a participant to reopen a closed/reassigned session.

### Official links, navigation and delivery architecture

- **Global Official Link Policy (Final):** Shareable TaskBuddy links (referral, booking, invoice, location, offers/campaigns, support/complaint and future approved features) use the official TaskBuddy domain. Private links require appropriate authentication, expiry and revocation. App deep links open the relevant screen; otherwise use a secure web fallback.
- **Partner navigation fallback (Final):** TaskBuddy In-App Map remains primary. If in-app navigation fails, offer Google Maps as a navigation fallback; do not replace/remove the in-app map.
- **Delivery architecture — latest approved direction supersedes the older Android-only note above:** Customer Android App and public Customer Website use one canonical Customer source and shared UI/business logic/API clients/configuration; do not build a duplicate independent Customer web app. Partner is Android-only with no public Partner website. Founder/Admin has a private Android app and private Admin website, protected by Cloudflare Access and Supabase role/RLS authorization. All clients use the unified Supabase backend.

### Customer visual and interaction decisions

- **Premium Hybrid 3D (Final):** The overall experience across Customer, Partner and Founder/Admin apps uses the approved 3D-animated direction. This includes app-wide motion/depth treatment, 3D loading/waiting states and branded offline/network-recovery states.
- **Customer Home layout (Final):** Large, map-first layout. Customer Light Mode and Dark Mode are both required. The visual direction is premium.
- **Design-before-code constraint:** Exact palette, detailed screen composition and final visual tokens must be discussed against the design reference before further visual implementation. Do not infer or invent an exact palette from an assistant proposal or an unreviewed branch stylesheet.
- **Event sounds/haptics:** Not confirmed by the available owner decision; keep Pending and do not add as an approved requirement.
- **Rules & Examples guide:** A Customer/Partner guide exists in the PR #56 branch. Treat it as an implementation candidate, not proof of an owner-approved standalone guide or a live backend workflow. Any guide must clearly distinguish CONFIRMED, IMPLEMENTED, VERIFIED and PENDING, and illustrative numbers must never appear as live entitlements.

### Founder Admin Feature Switch behavior

- The selected switch updates its own UI immediately.
- Do not run a background/global refresh of the Feature Switch screen.
- Changing one switch must not refresh or rerender unrelated switches.
- Show only the final action result: SUCCESS or FAILED.
- Persisted backend state and authorization remain authoritative; UI optimism must recover to the server result on failure.

### Implementation and release boundary

- Confirmed decisions above do not mean their features are implemented or runtime-verified.
- PR #56 remains Draft/Open/Unmerged. Its existing theme layer, rules guide, offer timeout and additive growth/Partner-finance migration must be assessed against the approved decisions and tests; do not duplicate existing work.
- The additive migration `20261227140000_taskbuddy_growth_and_partner_finance_ledgers.sql` is not applied to Production. It is schema groundwork, not complete wallet, Razorpay, refund, payout, campaign or reward workflows.
- Production schema inspection on 2026-12-27 found no dedicated booking-linked Customer–Partner Chat tables and no dedicated wallet account/transaction ledger. Existing payment-order records are Cashfree-oriented sandbox groundwork, not a Razorpay production integration.
- No Production migration/RLS change, Edge Function deployment, live payment/refund/payout, feature activation, PR merge, website deployment or APK distribution is authorized by this register update.

### Active-booking mutual live location (Rule 198 — detailed confirmed constraints)

- Tracking is limited to the active Booking and only the Customer plus the currently assigned Partner.
- Both participants must explicitly opt in and grant the required foreground location permission.
- Track only while the app is open/in the foreground; no background tracking.
- Do not return location points older than five minutes.
- Completion or cancellation closes the location session and deletes its points.
- Partner reassignment clears the old Partner's points and resets consent for the new assignment.
- Either participant can stop tracking. Restart requires fresh mutual consent.
- If consent is pending and either participant withdraws, clear both pending-consent timestamps.
- Never invent an ETA; use only verified route data.
- Do not use booking location for unrelated tracking or profiling.
