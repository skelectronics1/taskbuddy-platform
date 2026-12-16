# TaskBuddy Rule Register

**Purpose:** Single index for product-rule approval and implementation status.  
**Status:** The 14 December 2026 baseline PDF has been transcribed into `docs/product/MASTER_RULE_TRACEABILITY.md` (268 section-local clauses). The separate legacy historical Rules 1–201 sequence remains partially recovered; missing wording and numbering/status collisions are explicitly recorded there. Do not treat unverified records as approved.

## Status definitions

- **Final:** explicitly approved. Implementation may proceed after dependencies and acceptance criteria are documented.
- **Pending:** awaiting a decision. Must not be activated or silently treated as final.
- **Future:** deferred/inactive. Keep out of launch workflows unless explicitly re-approved.

## Known rule records

| Rule | Subject | Status | Recorded decision |
|---:|---|---|---|
| 1 | Customer work details | Final | Customer अपने काम की पूरी जानकारी, पता, समय और जरूरत बताएगा। Exact original source should be archived for provenance. |
| 2 | Scope increase approval | Final | काम बढ़ने पर Partner कारण बताएगा और Customer की मंजूरी लेगा। |
| 3 | Extra time and price approval | Final | अतिरिक्त समय और कीमत पहले मंजूर करवानी होगी। |
| 11 | AI Partner matching | Final | AI सही Skill, दूरी और उपलब्धता वाला Partner खोजेगा; core matching must remain AI-independent. |
| 16 | Service categories | Final | Approved category set is recorded in MASTER_SPEC.md; category launch activation remains readiness-controlled. |
| 17 | AI booking preparation | Final | AI Customer से जानकारी लेकर Booking तैयार करेगा। |
| 41 | Customer Membership Tiers | Final (thresholds Pending) | Silver, Gold and Platinum membership tiers; exact thresholds/benefits must remain unset until approved. |
| 42 | Partner Live Selfie & AI Face Verification | Final (provider activation Pending) | Partner live selfie and AI-assisted face verification; liveness, manual review and retention controls require exact source recovery. Default feature remains OFF. |
| 43 | Cancellation and Advance Refund | Final (trigger details need reconciliation) | If booking is cancelled and no reassignment is made, full advance refund is due automatically; reconcile exact triggers with baseline no-Partner-found/refund Pending decisions. |
| 44 | Admin Coupons & Promotions | Final (commercial settings Pending) | Admin-managed coupons/promotions; exact eligibility, limits, budgets and stacking rules require Founder-approved configuration. |
| 45 | Booking Priority by Membership | Final (implementation unverified) | Priority order Platinum → Gold → Silver → Regular; reconcile with fairness rules and approved matching algorithm before activation. |
| 46 | Customer Booking History & Book Again | Status conflict: Final in 5 Dec summary; Pending in 11 Dec register | Reuse prior work/instructions/address; editable date/time; current market rate; final approval; old price not auto-applied. Do not activate as Final until provenance/status conflict is reconciled. |
| 47 | Customer Family Account | Final (summary recovered) | Family members may be added and bookings managed by main Customer with consent/privacy; exact original wording should be recovered. |
| 48 | Emergency & Family Booking Notifications | Final (summary recovered) | Main Customer receives booking lifecycle and SOS notifications for family bookings; reconcile with current Safety Center design. |
| 57 | All-in-One Customer Dashboard | Final (summary recovered) | Dashboard covers booking/tracking/payment/refund/family/membership/offers/Partner/safety/support/history/notifications/settings; implementation not verified. |
| 99 | Service-quality feedback | Separate existing workflow; original status incomplete | Do not merge service-quality feedback into technical/app usability feedback. Rule 173 is technical/app usability only. |
| 101 | AI Smart Automatic Marketing & Customer Acquisition | Final (summary recovered) | AI suggests/analyses Customer and Partner campaigns, local ads, budgets and results; paid spend requires Founder approval. |
| 102 | AI Smart Data Backup & Disaster Recovery | Final (summary recovered) | Scheduled encrypted backups, access controls, restore/recovery tests and alerts; actual restore evidence still required. |
| 103 | AI Smart Cybersecurity & Hacker Protection | Final (summary recovered) | Continuous security monitoring, fake-login/device/attack protection, Admin/Super Admin 2FA, alerts, audits and vulnerability testing; actual implementation evidence required. |
| 104 | Cybersecurity-related proposal | Proposed / unapproved | No user approval/final record recovered; do not implement as an approved rule. |
| 105 | AI Smart Customer & Partner Growth Management | Final (summary recovered) | Customer reactivation, offers, Partner growth, area/opportunity analysis, churn and growth strategy; campaign spend requires Founder approval. |
| 106 | AI Smart Multi-City Operations & Central Control | Final (summary recovered; launch activation deferred) | Multi-city dashboards/records/categories/pricing/operations; does not authorize staff-led launch; Founder-led launch scope remains. |
| 107 | AI Smart Franchise & Branch Management | Final (future activation deferred) | Branch/franchise management concept; no franchise/branch activation authorized for current launch. |
| 108 | AI Smart Central Employee & Staff Management | Final (launch activation deferred) | Staff IDs/departments/attendance/pay/leave/performance/access; no launch staff or departments assumed. |
| 109 | AI Smart Internal Department Coordination | Final (launch activation deferred) | Coordinates Operations, Customer Support, Partner Support, Finance, Safety and Technical with owner/deadline/status/handoffs/alerts; Founder unified view. |
| 110 | AI Smart Company Legal & Compliance Management | Status conflict: Proposed vs Final | Preserve subject only; original approval evidence/complete wording not reconciled. Do not implement as Final. |
| 111 | Historical finalized rule; title/text not recovered | Finalization reported 5 Dec 2026 10:25:12Z; wording missing | Do not invent content; recover original transcript. |
| 112 | Corporate-level proposal | Rejected / Paused | Do not treat as Final or implement. |
| 139 | Customer Booking Price Breakdown | Final (summary only) | Show work price and estimate/effort basis; full approved wording and calculation details need recovery. |
| 140 | Customer Booking Search & Filter | Final | Search Booking ID/Partner name; filter by date/category; separate Pending/Completed/Cancelled lists; open booking details, bill and available photos. |
| 143 | Duplicate Booking Protection / Training Language Switching | Conflicting duplicate numbering | Preserve both candidate records; duplicate booking protection was described as Final, while a later training-language record uses the same number. Do not merge or renumber. |
| 144 | Recurring/Repeat Schedule Booking / Training Chapter Restart | Conflicting duplicate numbering | Preserve both candidate records; do not merge or renumber until original chronology is recovered. |
| 145 | Training Quiz Language Switching | Confirmed (summary recovered) | Language change updates quiz language and preserves approved training rules; exact full text and E2E still required. |
| 171 | Startup Customer & Partner Onboarding Guide | Final (summary recovered; provenance incomplete) | AI guides Customers and Partners through registration/onboarding, booking, tracking, completion and payout. Exact screens/eligibility must be recovered. |
| 172 | Startup Free Trial & First Booking Offer | Final (summary recovered; commercial activation deferred) | Founder controls discount amount/percentage, eligible services and period; show final price; AI flags abuse. Do not activate until Founder configures and approves settings. |
| 173 | Customer & Partner App Feedback | Final | Technical/app usability feedback only; AI groups recurring reports and surfaces affected feature/frequency/impact to Founder; reporter sees status/resolution. Service-quality feedback remains Rule 99. |
| 174 | Customer & Partner Help Centre | Pending | Title only recovered; detailed scope, channels, SLA, support hours and approval provenance not recovered. |
| 186 | Partner Training Question Generation | Final / Confirmed clarification (14 Dec 2026) | No Easy/Medium/Hard tiers; only genuine, necessary work-related questions tied to exact chapter, applicable service and approved rules; realistic scenarios only when necessary. |
| 195 | Customer-owned vehicle driving service | Final | Customer supplies vehicle; Partner supplies driving service; approved time-based pricing includes hourly, half-day, full-day and approved extended-hour pricing. |
| 196 | Customer & Partner Driver Service Preferences | Final | Customer chooses Two-Wheeler or Four-Wheeler driver; only Partners with a valid, verified matching licence receive the request. |
| 197 | Historical Rule 197 (title/text unrecovered; AI-first training-content direction confirmed) | Unreconciled (direction confirmed; exact wording/ID mapping unrecovered) | AI-first training-content direction is a user constraint; complete detailed wording and original Rule 197 mapping remain unreconciled. Do not promote unapproved scripts, voice-over, avatars or production details to Final. |
| 198 | Historical ID conflict — Live Booking Location Sharing vs Public Partner Search | Unreconciled ID mapping (feature requirements separately recorded) | Active-booking Customer–Partner live location sharing is a confirmed feature requirement; a legacy Section P record also uses Rule 198 for Public Partner Search. Preserve both candidates until original source reconciliation; do not renumber. Separate Partner Duty-ON Admin tracking remains Proposed. |
| 199 | Home Shifting | Final | Customer arranges/pays truck/tempo; AI assesses workload; multi-Partner as needed; item verification/unloading/room placement; Customer approves scope/price changes; fixed workload payout; no hidden fees; no bike requirement. |
| 200 | Partner booking notification category prominence | Final | Exact service category must be prominent in Partner booking notification. |
| 201 | Partner Recruitment Rule 201 | Confirmed with clarification (14 Dec 2026; exact wording not recovered) | Preserve confirmed status; do not infer detailed recruitment filters/thresholds. User asked to defer granular Partner recruitment filters until high-level review. |
| 202 | Later proposed rule | Proposed / Pending | Not Final; do not implement or activate. |

## Approved cross-cutting requirements (numbering to be cross-checked)

- **Customer & Partner app-open Location Permission Check — Final (owner approved 2026-12-10):** whenever either app is opened, check the device's current location-permission status. If permission is already granted, do not show another OS permission prompt. If permission is denied/revoked, explain why location is needed and guide the user to the relevant Android/app settings or request permission when the platform permits. Never silently enable location or imply the app can grant OS permission itself. Request only permissions needed for the feature being used; do not request unrelated permissions.

## Proposed requirements (not Final; approval/scope still required)

- **Partner Duty-ON Live Location to Admin:** Partner location should be fetched at login and shared with authorized Admin users while Partner Duty is ON; stop Admin live tracking when Duty is OFF. Define explicit Partner notice/consent, visibility, update frequency, retention, battery/network behavior, stale-location handling and emergency access before marking Final. This is separate from Rule 198's Customer–Partner active-booking mutual tracking.

## Other recorded product constraints (rule number to be cross-checked)

- All bank-related work prohibited.
- Utility bill payment: removed from TaskBuddy scope by owner instruction on 2026-12-09. Do not implement or activate unless explicitly re-approved.
- Pickup & Drop initially accepts Cycle or Two-Wheeler; Three-/Four-Wheelers are excluded. Cycle does not require RC; Two-Wheeler requires verified RC. Home Shifting has no bike-ownership requirement.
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

- **Platform delivery scope (authoritative baseline + later owner direction):** Customer Android app, Partner Android app, private Founder/Admin Android app, and private Founder/Admin website. Do not create public Customer or Partner websites. Current delivery priority is all Android apps/APKs first; the private Admin website is a later/manual delivery phase. Keep the Admin website private and access-controlled. Do not claim deployment without explicit approval and verified deployment evidence.
- **SAARTHI personal assistants:** each Customer and each Partner has an individual, role-scoped personal assistant. Founder/Admin receives a manager-like Proactive AI Business Manager for authorized A-to-Z operations, reporting, follow-up and improvement guidance.
- **Proactive app-health monitoring:** monitor available Customer/Partner app and backend telemetry to identify observable crashes, workflow failures, latency, location/permission issues, notification failures, API/database/integration errors and regressions as soon as signals are available, preferably before complaints. Every alert must carry evidence, severity, impact, confidence, recommended checks/fix, owner and status. No promise of detecting uninstrumented failures.
- **Proactive suggestions:** AI should identify business and product gaps, risks, capacity needs and improvement opportunities, rank them and explain supporting evidence. Suggestions do not become approved rules or production features automatically.
- **Autonomy and privacy:** only pre-approved reversible low-risk actions may run automatically. High-impact financial, safety, dispute, account, pricing and release decisions require authorized human approval. No covert screen/keystroke surveillance or unrestricted private-message monitoring. New telemetry/data collection requires explicit Owner approval.

## Additional historical rule recovery still required

- Exact wording/status for all remaining rules is not available in the verified register. Missing ranges include Rules 1–40 (reported Final but individual wording unavailable), 49–56, 58–98 (except partial 75–79 themes), 100, 113–138, 141–142, 146–170, 175–185 and 187–194. Do not invent individual titles or wording.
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


## Platform scope reconciliation — 15 December 2026

The authoritative 14 December 2026 baseline PDF (page 12) and the owner's later/current delivery direction establish four deliverables: Customer Android app, Partner Android app, private Founder/Admin Android app, and private Founder/Admin website. Customer/Partner public websites are excluded. The older 10 December 2026 Android-only wording in this file is superseded and must not be used to remove or omit the private Admin website. Current sequencing remains Android APKs first; Admin website later/manual. This is a delivery-scope correction only; it does not authorize deployment or public exposure.


## Historical Rule Recovery — evidence-bounded update (15 December 2026)

The complete 14 December 2026 baseline is indexed separately in `MASTER_RULE_TRACEABILITY.md`. It contains 268 section-local clauses and is not the same numbering sequence as historical Rules 1–201.

Recovered legacy records are recorded in that traceability file, including Rules 41–48, 57, 99, 101–112, 139–145, 171–174, 186 and 195–202 where evidence exists. This is not a complete transcription of Rules 1–201.

**Unrecovered legacy ranges:** individual wording/status for Rules 1–40 (although previously reported as Final), 49–56, 58–98 (except limited fragments for 75–79), 100, 113–138, 141–142, 146–170, 175–194 and other unspecified numbers is not available in the recovered source records. Do not infer titles or wording.

**Conflicts requiring source reconciliation:** Rule 46 (Final vs Pending), Rule 110 (Proposed vs Final), Rule 143 (Duplicate Booking Protection vs Training Language Switching), Rule 144 (Recurring Booking vs Training Chapter Restart). Rule 112 was rejected/paused and is not Final. Rule 197 AI-first training content: AI-first direction is a user constraint, but the full revised wording lacks explicit approval provenance and remains Unreconciled. Rule 201 is a confirmed Partner Recruitment clarification with exact wording still missing; Furniture Assembly/Installation is separately Future/Inactive. Rule 202 remains Proposed/Pending.

The historical register must preserve these conflicts and missing ranges. Do not renumber, merge duplicate topics or silently promote status.


## Rule-by-rule audit progress — 15 December 2026

- **Baseline transcription:** 268/268 section-local clauses from the 14 December PDF are transcribed with source page and stable IDs in `MASTER_RULE_TRACEABILITY.md`.
- **Detailed per-rule implementation audits cover all 13 baseline sections (268 clauses):** Customer Profile (17), Rewards (19), Payments (15), Notifications/Support (12), Cancellation/Chat (17), Matching (24), OTP/Safety/Ratings (22), Partner Incentives (15), Admin/Growth (25), Training (39), Conduct (19), Pending Decisions (29) and Governance (15).
- Detailed rule outcomes, live database evidence, implementation status and acceptance tests are in `docs/product/MASTER_RULE_TRACEABILITY.md`; later user-approved changes and technical decisions remain in `docs/MASTER_RULE_REGISTER_AMENDMENTS.md`.
- **Not Ready-to-Test:** Several approved features are not implemented or have unresolved E2E/backend dependencies. Historical Rules 1–201 are not fully recoverable; conflicts and missing ranges are explicitly listed. Do not claim full completion until each rule has implementation and acceptance evidence.
