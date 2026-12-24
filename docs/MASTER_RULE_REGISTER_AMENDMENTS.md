# TaskBuddy Master Rule Register — Approved Amendments & Reconciliation Log

**Register baseline:** `TaskBuddy_Master_Rule_Register_Complete.pdf`  
**Baseline date:** 14 December 2026  
**Amendment log version:** 1.0  
**Purpose:** Append-only record of later confirmed decisions and implementation reconciliation. This document supplements the baseline; it does not silently rewrite historical rules.

## Status vocabulary

- **Confirmed amendment:** The user explicitly approved a later decision that changes or clarifies baseline wording.
- **Implemented in branch:** Code or migration exists on `rules-alignment-implementation`; not necessarily deployed.
- **Database applied:** Migration has been applied to the live Supabase project.
- **Verification pending:** Requires end-to-end or regression testing.
- **Pending decision:** Must not be guessed or implemented as policy.

## A. Customer Profile, Signup, Address & Booking History

| Baseline reference | Baseline requirement | Confirmed amendment / reconciliation | Implementation status |
|---|---|---|---|
| Registration & Account Creation Rule 1 | Signup requires verified mobile OTP, name, DOB and password before permanent account creation. | **No confirmed passwordless amendment.** Preserve the baseline: no permanent Customer account until mobile OTP, name, DOB and user-entered password are complete. The branch OTP-only implementation is Unreconciled, not approved. | Branch currently omits the user-entered password and generates an internal credential; this does not satisfy the baseline. Auth correction and E2E pending. |
| Registration & Account Creation Rule 2 | Email + Password and Mobile OTP login/signup; no Google sign-in. | **No confirmed OTP-only amendment.** Preserve Email + Password plus mobile OTP; Google sign-in remains disabled. Branch OTP-only login is Unreconciled and must not be treated as approved. | Branch UI/function is OTP-only and legacy password routes were removed; non-compliant until corrected and tested. |
| Registration & Account Creation Rule 3 | Email verification may remain pending while Dashboard access is granted; deep-link should show success. | Retain non-blocking email verification. Email verification status and change-email flow are provided; deep-link success behavior still needs testing. | Profile code in branch; integration test pending. |
| Registration & Account Creation Rule 4 | Customer KYC is not mandatory. | No change. | Existing rule retained. |
| Customer Profile & Settings Rule 1 (baseline page 1, overall section numbering) | Gender required at signup/profile. | Retain required gender values: male, female, other, prefer not to say. | Customer UI + nullable legacy-compatible DB column applied. New signup requires gender. |
| Customer Profile & Settings Rule 2 | New email must be verified; old verified email remains primary until then. | No policy change. | Email-change UI added; Supabase Auth confirmation behavior pending test. |
| Customer Profile & Settings Rule 3 | Mobile number change requires OTP; old verified number remains primary until new number is verified. | No policy change. | Not yet confirmed implemented; audit and implement separately. |

## B. Partner Signup, Login, Eligibility & Verification

| Baseline reference | Baseline requirement | Confirmed amendment / reconciliation | Implementation status |
|---|---|---|---|
| Partner Eligibility Rule 1 | Pickup & Drop requires a bike/two-wheeler. | Clarified: cycle or two-wheeler accepted for this service; a two-wheeler requires verified RC. | Booking acceptance DB check applied; dispatch/UI regression pending. |
| Partner Eligibility Rule 2 | Home Shifting does not require bike ownership. | Explicitly preserve this exception; do not inherit Pickup & Drop vehicle restriction. | DB acceptance check does not impose bike requirement. |
| Partner Eligibility Rule 3 | Other services have their own requirements; do not impose universal bike rule. | Partner selects active services and service areas. Eligibility is service-specific. Pet Care requires explicit opt-in. Driving requires verified, valid Driving Licence; matching the Customer-owned vehicle remains dependent on future service-specific Customer vehicle data. | Selected service/area, Pet opt-in, and Driving Licence acceptance checks applied; full E2E pending. |
| Partner Eligibility Rule 4 | KYC/documents were pending; do not invent requirements. | **Confirmed later clarification:** Aadhaar is used only for address verification through OTP/face authentication. Do not require PAN or Driving Licence globally for every Partner. RC/DL/document checks apply only where the selected service requires them. | Activation guard aligned in live DB; provider/address verification E2E pending. |
| Partner Signup/Login | User-approved preference: Email + Password plus mobile OTP; no Google sign-in. | No confirmed passwordless amendment. Preserve Email + Password plus mobile OTP. Branch OTP-only login is Unreconciled and not approved. | Partner app currently uses OTP-only and removed password routes; non-compliant until corrected and tested. |

## C. Partner Training, Assessment & Certificate Amendments

References below attach to **Partner Eligibility, A–Z Training Video, Practical Demos & Quiz**, baseline page 8–9.

| Baseline reference | Confirmed amendment / clarification | Implementation status |
|---|---|---|
| Training Gate & Delivery Rule 9 | Training videos and quizzes are produced/published only after final rules and user approval. Actual videos will be supplied/uploaded later; do not fabricate training content. | No training video content has been created. |
| Training Chapters Rules 21–32 | Retain the 12 approved chapters and their existing scope. | Training system not implemented yet. |
| Training video playback (new sub-rule under Training Gate & Delivery) | Only Pause and Play/Resume controls. No Skip, Seek, Fast-forward, rewind or playback-speed control that lets a Partner bypass content. | Not implemented yet. |
| Training progress (amendment to Training Gate & Delivery Rule 8) | Save chapter-wise progress and completion. | Not implemented yet. |
| Quiz Rule 33; Critical Coverage Rule 34; Pass/Retake Rule 35; Work Activation Rule 36; Admin Visibility Rule 37; Admin Training Management Rule 38 | Chapter-wise assessment; all required answers must be correct (100%); unlimited retakes. No Easy/Medium/Hard tiers. Questions must be genuine, necessary and directly tied to that chapter, applicable service and approved rules. Realistic scenario questions only when needed. | Not implemented yet. |
| Question quality (new sub-rule under Quiz/Pass) | Independently validate question accuracy, ambiguity, answer correctness and multiple-correct-option issues. Tag each question with Rule ID, Chapter and Service. | Not implemented yet. |
| Quiz, Pass & Work Activation Rule 36 | After Quiz Pass, and only then, the Start Work/Work Activation button unlocks and the Partner may receive/accept bookings. | Not implemented yet. The baseline does not state a separate post-pass Admin approval gate in Rule 36. |
| Certificate (new sub-rule under Training/Certificate) | No routine certificate expiry. QR verification must reflect current operational status (e.g. suspended/deactivated), while historical certificate records remain preserved. Public QR exposes only privacy-safe qualification/status, not full address, mobile or KYC. | Not implemented yet. |

**Numbering verification note (14 December 2026):** Baseline PDF pages 8–9 contain Partner Training Rules 1–38 in this section. Rule 36 is the Work Activation gate; Rule 37 is Admin visibility; Rule 38 is Admin management of training versions/quizzes and says critical-change recertification policy is pending. There is no Rule 39 in this section. A separate post-pass Admin approval gate is not stated in these baseline rules and must not be treated as approved.

## D. Partner Conduct & Repeated Rejection

References: **Partner Conduct, Common Mistakes, Suspension & Deactivation**, baseline page 10.

| Baseline reference | Confirmed amendment / clarification | Implementation status |
|---|---|---|
| Repeated Rejection Escalation Rules 10–15 | Repeated booking-offer rejection may lead to temporary suspension to protect fair opportunity for other eligible Partners. Legitimate declines (busy/unavailable, wrong service eligibility, unsafe conditions) are excluded. No-response is recorded separately from explicit rejection. | Existing matching/offer enforcement requires further audit; no new thresholds or durations invented. |
| Escalation after temporary suspension | Progressive escalation beyond the confirmed temporary suspension remains subject to the baseline's pending policy details and must not be guessed. | Pending exact thresholds, durations, evidence and appeal rules. |

## E. Service Workflow Architecture — Technical Amendment

**Architecture & Launch Rule 21** requires a central Supabase backend and prohibits unnecessary database/RLS recreation. A versioned service-workflow configuration foundation has been added:

- Each service category can hold a JSON workflow configuration and workflow version.
- New bookings snapshot the active configuration/version at creation.
- Snapshot fields are protected against later edits, preserving the workflow that applied when the booking was created.
- Updating a service workflow increments its version.
- This is only an extensible technical foundation. It does **not** decide the detailed workflow of any deferred service and does not activate new services.

**Implementation:** migrations applied to the live Supabase project and migration files are in the implementation branch. Regression tests pending.

## F. OTP Backend Correction Found During Reconciliation

The first OTP-only implementation added `customer_login` and `partner_login` as allowed challenge purposes, but the database function `create_taskbuddy_phone_otp_challenge` still accepted only signup purposes. This mismatch could block login OTP challenge creation.

**Correction:** migration `allow_app_bound_login_otp_challenges` updates the function to accept the four valid purposes while enforcing strict app/purpose binding:
- customer app: customer_signup or customer_login
- partner app: partner_signup or partner_login

The function remains server-role-only (service_role EXECUTE; anon/authenticated denied). Live migration applied. Transactional validation was run without retaining test challenge rows. Full SMS-provider and session E2E tests remain pending.

**Additional auth reconciliation correction:** The Partner UI had legacy Forgot Password/Reset Password routes and a Password & Security password-change panel. The panel called `verify_password_change`, but the Edge Function did not implement a distinct password-change purpose; the action could otherwise fall through into the signup branch after OTP verification. The UI routes and handlers have now been removed from both source and www copies, and the Edge Function allowlist now rejects `verify_password_change` as unsupported before any challenge processing. This is a fail-closed correction; do not treat password change as an available Partner feature. This removal did not approve OTP-only login. The approved Email + Password + Mobile OTP baseline remains in force; Customer and Partner OTP-only login is non-compliant and must be corrected before release. Full SMS-provider and session E2E tests remain pending.

## H. Reconciliation Status — Remaining Baseline Sections

The following status reflects the prior application audit. These are not claims that the features are complete.

| Baseline section / reference | Rule alignment | Current implementation status |
|---|---|---|
| Customer Profile Rule 3 — Mobile number change | OTP verification and old-number-primary behavior remain required. | Not yet verified or implemented in this batch. |
| Customer Settings Rules 4–9 | Settings sections, privacy and account controls must match the baseline. | Needs screen-by-screen audit; do not claim complete. |
| Address & Booking Location Rules 10–13 | GPS/map pin, address search/save and accurate selected location. | Needs full booking flow verification. |
| Booking History Rules 14–17; History & Retention Rules 10–12 | Long-term booking, receipt and support access; no automatic 90-day deletion. | Needs retention and UI verification. |
| Payment Policy Rules 1–5; Wallet Rules 6–10; Receipt Rules 11–15 | 50% advance/balance, Gift 100% advance, separate Platform Fee/GST, service-only non-withdrawable wallet, split payment, cash records and receipts. | Cashfree remains sandbox/disabled; cash collection, wallet, refund, receipt and payout workflows are not production-ready. |
| Notifications Rules 1–4; Help & Support Rules 5–9 | Essential notifications, consent for promotional messaging, Saarthi-to-ticket escalation and booking/payment-linked support. | Push/in-app foundation exists; full notification matrix and Customer support reply flow need verification. |
| Cancellation Rules 1–6; Late Arrival Rules 7–11 | Stage-aware cancellation, reasons/evidence, delay and reassignment with no silent reassignment. | Important lifecycle paths remain incomplete; exact fees/grace thresholds remain pending. |
| Work Chat & Privacy Rules 12–17 | Booking-linked chat, safety warning, sensitive-data prohibition, report user; phone masking remains pending. | Customer–Partner chat is not yet complete/available. |
| Matching Rules 1–24 | AI-independent matching, fair distribution, one-at-a-time offers, 10-second response, transparent quick card, approved fare increase and no-match handling. | Existing offer/dispatch foundation exists; backend acceptance eligibility was hardened. Fairness balancing, complete rejection enforcement, timeout and fare-increase regression remain. |
| OTP Lifecycle Rules 1–7 | Service-appropriate Arrival OTP and separate Completion OTP, single-use lifecycle, no arbitrary short expiry. | Existing OTP lifecycle migrations exist; end-to-end tests and exceptional resend/recovery review remain. |
| Safety Center Rules 8–12 | SOS, trusted contacts, live share link and private evidence/audit. | SOS/live location sharing are not implemented/production-ready. |
| Ratings Rules 13–22 | Two-way post-completion ratings, privacy-safe aggregate reputation and no matching advantage from experience level. | Not fully implemented/verified. |
| Partner Incentives Rules 1–6; Leaderboard Rules 7–10 | Incentive funding only from TaskBuddy net profit; never Partner payout or Customer GST/tax funds. State monthly cash awards only for Top 3 as recorded in the baseline; leaderboard never changes matching priority. | Policy is documented; reward calculation, budget safeguards, leaderboard and payout implementation remain incomplete. |
| Customer Rewards Rules 1–19 | Point expiry, eligible booking logic, net-profit funding, referral split and campaign controls. | Rewards/referral/membership are not production-ready; all pending values remain unset. |
| Admin Controls Rules 1–10; Growth Rules 11–20 | Founder approval for material policy/financial actions, audit trail, private role access, area/service launch readiness and configurable capacity. | Department RBAC foundation exists; full permission matrix, founder approval coverage and operational audit remain to be verified. |
| Architecture & Launch Rules 21–25 | Central backend, separate apps, Founder-led launch, no paid activation without approval, safe refresh and staged rollback. | Workflow configuration foundation added; deployment/regression controls need final verification. |

## I. Booking, Matching, Cancellation & Customer/Partner Synchronization Audit

Baseline references: Cancellation, Late Arrival, Reassignment & Work Chat (page 4); Matching Algorithm, Fair Distribution & Fare Increase (pages 4–5). This is a code/database audit, not approval of new policy.

| Baseline reference | Required behavior | Verified current state / gap |
|---|---|---|
| Matching Rules 1–3 | Deterministic backend workflow; Saarthi AI optional; Admin-configurable controls, outcome logs, safe retry/fallback and escalation. | Dispatch uses deterministic Edge Function logic and feature/area/service controls. Partner acceptance is guarded in the database and records accepted events. Retry/fallback and full outcome/audit coverage are incomplete. |
| Matching Rule 4 | Current Partner location/distance, availability, service/skills/verification and active workload. | Dispatch checks selected service/area, verified onboarding, availability, approved specialist skill document and applicable Pet Care, Pickup & Drop, RC and Driving Licence requirements. No Partner live-location table/coordinates or workload-ranking input exists in the current public schema; distance and active workload are not used. |
| Matching Rules 5–8 | Fair distribution without opaque popularity ranking; one suitable Partner at a time; track offers, accepted/completed jobs, earnings, recent workload and availability; no equal-daily-earnings guarantee. | No popularity ranking is used, but dispatch sends offers to all eligible Partners at once. There is no implemented fairness-balancing order using recent workload/earnings. |
| Matching Rule 6; Response Timeout Rule 12 | One active offer at a time; default response timeout 10 seconds (Admin configurable); distinguish no-response from explicit rejection. | Confirmed mismatch: taskbuddy-booking-dispatch upserts an offer for every eligible Partner. The Partner offers endpoint can return up to 20 pending offers. Database booking_partner_offers.expires_at currently defaults to 3 minutes, not 10 seconds. Status constraint has expired but no distinct no_response status, and no timeout processor was verified (the live database has no cron.job scheduler table). Acceptance trigger withdraws competing pending offers only after one Partner accepts; that does not make the original offer sequence one-at-a-time. |
| Rejection Rules 9–11 | Progressive enforcement; valid declines excluded; capture quick rejection reason without delaying response. | Partner UI currently records only offer_status='rejected'; no rejection reason is sent or stored. No verified progressive suspension implementation was found in this pass. Exact thresholds/durations remain pending and must not be invented. |
| Quick Offer Card Rules 13–16 | Main card shows task/scope, pickup/destination or service summary, applicable distance, estimated duration and Partner net earning; details expand without pausing timer; safety-critical conditions visible; one-tap accept/reject; no Customer photos in initial offer. | Current card shows booking number, service name, task description, date/time, service area, estimated_total and expiry. It does not provide a structured pickup/destination summary, distance, duration or Partner net earning. No Customer photos are included in the current offer response. Timer/expanded-details behavior is not implemented as specified. |
| Fare Increase & No-match Rules 17–21 | Explicitly approved ₹10/₹20/₹30/₹50/custom increments, revised payable and Partner net shown, maximum 5 increases, then Cancel/Try Again Later; no silent cancellation or failure charge; retry avoids previously rejecting Partners. | No fare-increase/retry-cycle fields or workflow were found in the current booking schema/UI audit. Not implemented. No-match advance-refund handling remains pending in the baseline. |
| Matching Rule 22 | After acceptance, Customer sees Partner name/photo/rating/completed count/live location/ETA/call/chat. | Customer booking view currently shows status and OTP flow; it displays a placeholder that live map/route/Partner marker await Maps setup. Full assigned Partner summary, live location, ETA, call and chat are not implemented. |
| Matching Rules 23–24; Work Chat Rules 12–17 | Confirmed work details and approved changes synchronized in booking-linked chat with audit; safe chat/report features. | Customer–Partner booking chat and work-detail synchronization are not complete. Phone masking remains explicitly Proposed/Pending; do not mark it confirmed. |
| Cancellation Rules 1–6 | Customer can cancel before official work start with mandatory quick reason; after start Customer contacts Support. Partner can initiate cancellation after start with mandatory reason at every stage. Record initiator, reason, stage, time, notes/evidence; fee/exception policy remains pending. | Customer UI currently sends a generic cancellation string instead of a selected quick-action reason. Database participant guard allows Customer cancellation only in requested/matching/assigned states, consistent with pre-start restriction, but Partner status guard currently does not allow Partner-initiated cancellation. No complete cancellation record/evidence workflow was verified. Exact fees, grace periods and exemptions remain pending. |
| Late Arrival & Reassignment Rules 7–11 | Customer-visible ETA, revised ETA, customer choice on reassignment, no silent reassignment, full old/new Partner and payment audit. | No verified delay/ETA/reassignment workflow found in this pass. Thresholds and auto-vs-customer confirmation remain pending; do not invent them. |

Implementation decision for this audit: Do not patch dispatch by merely limiting the initial SQL insert to one Partner. A complete sequential-offer correction must atomically select the next eligible Partner after rejection/timeout, record no-response separately, apply the approved 10-second configurable timeout, prevent duplicate concurrent offers, and preserve acceptance row-locking. The current schema also lacks Partner location and workload inputs required by Rule 4/7. These dependencies must be designed and regression-tested together; no live matching schema or dispatch behavior was changed during this audit.

## J. Payments, Wallet, Refund & Receipt Audit

Baseline references: Payments, Wallet, Refunds & Receipts, Rules 1–15 (pages 2–3). This is an implementation audit; all payment gateways remain subject to Founder approval.

| Baseline reference | Required behavior | Verified current state / gap |
|---|---|---|
| Payment Rule 1 | Standard booking: 50% advance and remaining 50% only after work completion. Gift Service: 100% advance. | Booking rows default advance_percent to 50. Cashfree Edge Function identifies Gift services and calculates 100% upfront. A code mismatch was found: after the advance was paid, the remaining balance could be requested before work completion. Branch correction now blocks balance orders until booking_status is completed and hides the balance button until completion. E2E test pending. |
| Payment Rule 2 | UPI, debit/credit card, net banking, wallet and cash with complete cash records; gateway may remain OFF until Founder approval; PhonePe is the preferred future option. | Cashfree is hard-coded to Sandbox. Live feature controls show cashfree_payments=false and razorpay_payments=false. No PhonePe production integration or complete cash-collection workflow was found. No gateway was activated. |
| Payment Rules 3–4 | Admin-configurable independent ON/OFF for normal 50% advance and Gift 100% advance; alternate payment timing when OFF remains Pending. | Per-booking advance_percent exists, but a verified Admin policy control for independently enabling/disabling the normal and Gift advance rules was not found. Alternate workflow remains pending; do not infer it. |
| Payment Rule 5 | Separate Platform Fee/GST; show Partner net earnings; no scope/time/price/Partner change without Customer approval. | Booking schema stores estimated_subtotal, platform_fee, gst_amount and estimated_total separately. Customer quote approval is gated and audited. Complete fee calculation, Partner net earnings visibility and change approval workflow require further audit. |
| Wallet Rules 6–10 | Customer top-up and refund credits; wallet is separate from points, service-only/non-withdrawable, explicit checkout choice, split payment and refund credit to wallet. | No wallet balance/transaction tables or complete wallet UI/workflow exist in the current public schema. Not implemented. |
| Receipt Rules 11–15 | Complete payment history; per-transaction and consolidated PDF receipts; all fee/tax/discount/wallet/external/refund components; Admin controls and audit. | Payment order records exist for Cashfree Sandbox, but no live orders currently exist. No complete receipt/PDF or refund ledger/workflow was found. Finance ledger is a generic accounting foundation, not proof of completed customer receipts/refunds. |

**Payment correction details:** The Cashfree order function now rejects a booking-balance order until the booking reaches completed status. Customer UI now offers the remaining-balance action only after completion and labels a still-unpaid advance as an advance, not as a balance. The gateway remains OFF; this is branch-only code and requires sandbox regression testing before any release.

### Confirmed financial and launch constraints retained

- Standard booking payment remains 50% advance and 50% after completion; Gift Service remains 100% advance.
- Platform Fee and GST remain separate line items.
- Partner sees net earnings; cash is allowed only with complete transaction records.
- Wallet balance is service-only and non-withdrawable; no wallet implementation is considered complete yet.
- Customer approval is required before any scope, time, price or Partner change.
- Partner incentives must be funded only from TaskBuddy's own net profit, never Partner earnings/payout or Customer GST/tax funds.
- No paid campaign/gateway activation without explicit Founder approval.
- Do not activate a service/area without sufficient verified Partner coverage and launch readiness.

## G. Register Governance & Open Items

1. This log supplements the baseline PDF; it does not silently renumber or overwrite its rules.
2. Where the baseline uses section-local numbering, references must include section name + rule number.
3. No detailed service workflows are to be finalized in this reconciliation phase.
4. Rule 202 remains proposed/pending unless separately approved.
5. Do not merge the implementation PR or deploy Apps/Edge Functions without completed regression checks and explicit deployment approval.
6. The next reconciliation pass must continue through Booking, Matching, Payments, Wallet, Refunds, Rewards, Safety, Support, Admin/RBAC, Audit and Launch controls.
7. Any pending threshold, fee, timing, penalty, eligibility document or financial parameter must remain pending until explicitly decided.


## K. Customer Rewards, Referral, Membership & Partner Incentives Audit

**Baseline references:** Customer Rewards, Membership, Referral & Campaigns, Rules 1–19 (pages 1–2); Partner Rewards, Leaderboards & Customer Growth Benefits (page 6); Admin Controls / Financial Loss Prevention (page 7). This is a code/database audit only. It does not approve activation or fill pending parameters.

| Baseline reference | Required behavior / confirmed constraint | Verified current state / gap |
|---|---|---|
| Customer Rewards Rules 1–2 | Points only for new eligible, successfully completed bookings; no spend-proportional points. Each point expires exactly 15 days after its own credit timestamp. | No reward-points, points-ledger, reward-credit, or expiry table exists in the live public schema. Booking schema has no points/reward fields. No Customer rewards/points UI or credit/expiry processing was found in the inspected Customer app source. Not implemented. |
| Customer Rewards Rule 3 | Available points auto-redeem on the next eligible service booking, subject to profit safeguards, redemption cap and conversion rules. Conversion value, cap and settlement stage remain Pending. | No points balance, conversion, redemption, cap, or checkout settlement implementation found. Pending values must remain unset; do not invent them. |
| Customer Rewards Rule 4 | Reverse/adjust related points and rewards on refund or cancellation. | No points/reward transaction ledger or reversal workflow exists in the inspected schema/code. Refund workflow is separately incomplete (Section J). |
| Customer Rewards Rule 5 | Membership tier qualification uses successfully completed bookings in the previous rolling 12 months, not spend or lifetime bookings. Tiers: Silver, Gold, Platinum. Exact thresholds/benefits Pending. | No membership-tier table, rolling-12-month qualification job/query, tier history, or Customer membership UI found. No threshold or benefit is to be inferred. |
| Customer Rewards Rules 6–8 | Customer reward funding only from TaskBuddy net margin/net profit after applicable costs, taxes and charges; never Partner payout or Customer GST/tax. ₹2 is the minimum profit safety floor, not a target. Saarthi may calculate/recommend but is not a core dependency; material financial/policy changes require Founder approval. | No reward calculation/funding implementation exists. Generic taskbuddy_finance_ledger is present but is not a reward-specific ledger and does not prove reward funding controls. Founder approval foundation exists, but no reward-specific workflow was verified. |
| Customer Rewards Rule 9 | Admin controls points per booking, expiry, conversion, redemption cap, tier thresholds, campaigns, schedules, eligibility, pause/resume and future-effective settings; every change audited. | taskbuddy_feature_controls and taskbuddy_feature_control_audit are generic foundations, but the live feature-controls table returned no seeded rows. No reward-specific settings or reward configuration UI was found. No reward-specific audit events were found in this audit. |
| Referral Rules 10–14 | One-time, two-sided reward only after the referred new Customer completes their first qualifying booking. Pool = actual net profit from that booking × 1%; 0.5% referrer and 0.5% new Customer. Deduct applicable costs/taxes/charges first; never use Partner payout or GST/tax funds. Investigate self-referral/duplicates/fraud; suspicious rewards may be held for Admin review, not permanent closure on suspicion alone. Admin may manage campaigns/conditions; changing the base 1% split requires Founder approval and financial safeguards. | No referral code/link attribution, referral relationship table, qualifying-first-booking trigger, 1% split ledger, hold/review workflow, referral settings, or referral UI found. The confirmed 1% split is a policy constraint, not an implemented payout. |
| Customer Benefits & Campaign Rules 15–19 | Possible benefits include membership extra points/limited bonuses, Admin-budgeted coupons/offers, badges and Platinum Priority Support; exact benefits Pending. Customer State-wise monthly leaderboard includes only genuine successfully completed eligible bookings; ranking/reward/winner count/start date Pending. Campaigns/leaderboard may remain OFF at launch. Admin campaigns require independent ON/OFF, pause/resume, schedule, budget, eligibility, reporting and audit. Track CAC, conversion, repeat bookings and net profit. | No customer leaderboard, campaign, coupon, badge, membership benefit or campaign reporting implementation found in the live schema or inspected Customer/Founder app source. No launch enablement or reward values are configured. |
| Partner Incentives Rules 1–6 | Partner incentive budget only from TaskBuddy own net profit, never Partner earnings/payout or Customer GST/tax. Possible performance bonuses, special rewards, badges and monthly recognition; thresholds/types/caps Pending. Local Area/City/State leaderboards; monetary company rewards only State monthly Top 3; no Local/City cash reward and no All-India monetary reward. Founder/Admin may set rank 1–3 reward type/amount and pause/reduce for sustainable profit. Leaderboard rank must never affect booking matching priority. | No Partner incentive, reward eligibility, reward-payment, leaderboard, rank calculation or Partner reward UI found. Matching code has no reward/leaderboard priority input in the inspected implementation. No monetary rewards are configured or paid by this implementation. |
| Partner Leaderboard Rules 7–10 | Score considers Customer ratings, completed bookings, punctuality and work completion. Weights/normalization/minimum sample/tie-break/cutoff/anti-gaming Pending. Only an investigated/verified complaint may affect performance; unverified complaint is not an automatic penalty. Admin drill-down includes profile/rank/metrics/history/eligibility/payment/audit; Admin can view Local Area, City, State and All-India leaderboards. | No score model, ranking snapshots/history, complaint-to-score investigation state, reward eligibility/payment drill-down or leaderboard Admin screens found. Scoring parameters remain Pending and must not be invented. |
| Customer/Partner explanation Rules (page 6) | Apps must explain eligibility, period, metrics, rewards, holds/disqualifications, timing and examples in Hindi/English; Pending values must show To Be Announced. | No Customer or Partner Rewards/Leaderboard “How it works” screen was found. Because the underlying feature is not implemented, no fabricated thresholds/reward values were added. |

### Live schema and app evidence

- Public base-table inventory contains no dedicated rewards, points, referral, membership, campaign, leaderboard, incentive, coupon or wallet table.
- The only matching name from the broad membership search was taskbuddy_admin_memberships, which is department-admin membership/RBAC, not Customer membership tiers.
- taskbuddy_feature_controls and taskbuddy_feature_control_audit exist as generic feature-control/audit foundations. The live feature-control table is populated with general app, operations, payment, notification and Saarthi keys; no reward-specific control keys were present.
- taskbuddy_finance_ledger exists as a generic accounting ledger. It is not a points/referral/incentive ledger and cannot alone enforce the required funding segregation or demonstrate rewards paid.
- bookings has no points/reward/referral attribution or membership fields.
- Inspected Customer and Partner app source contained no functional rewards/referral/membership/leaderboard UI. Founder app source contained no reward/campaign/leaderboard controls. Repository tree contained no reward/referral/membership/leaderboard-specific module or migration path.

### Reconciliation outcome

**Confirmed policy retained:** customer rewards funded only from TaskBuddy net margin/net profit; Partner incentives only from TaskBuddy own net profit; neither may consume Partner payout or Customer GST/tax funds. ₹2 is a minimum profit safety floor, not a target. Referral split remains 1% of actual net profit from the referred Customer's first qualifying completed booking, split 0.5% / 0.5%. Partner cash rewards remain limited to State monthly Top 3; leaderboard rank never changes matching priority. Suspicious referral rewards may be held for Admin review; suspicion alone is not grounds for permanent account closure.

**Pending—not approved for implementation:** points-per-booking amount; redemption conversion; redemption cap; settlement stage; tier thresholds/benefits; coupon/bonus amounts and eligibility; customer leaderboard scoring/reward/winner count/start date; campaign budgets and dates; Partner incentive thresholds/types/caps/payment timing; Partner leaderboard weights, normalization, minimum sample, tie-break, cutoff and anti-gaming controls. No value has been invented or activated.

**Implementation decision:** Do not add reward tables, triggers, points credits, referral payouts, campaign settings, or leaderboard scoring in this reconciliation pass. First complete the remaining baseline review and then obtain explicit approval of the pending financial/eligibility parameters. Generic feature-control and finance-ledger tables must not be treated as proof that these features are implemented.


## L. Safety Center, SOS, Live Location & Two-way Ratings Audit

**Baseline references:** OTP Lifecycle, Safety Center, Ratings & Public Profile, Rules 1–22 (pages 5–6). This is an implementation audit only; it does not approve emergency-response claims or pending experience-level thresholds.

| Baseline reference | Required behavior / confirmed constraint | Verified current state / gap |
|---|---|---|
| Safety Center Rule 8 | Customer Safety Center provides SOS action and emergency contacts. Contact count and verification method remain Pending. | No Customer SOS action, Safety Center screen, emergency-contact table or emergency-contact verification flow found in the inspected Customer app source or live public schema. |
| Safety Center Rule 9 | SOS alerts Customer emergency contacts and TaskBuddy Emergency Support/Admin together, with Booking ID and available live location. Do not claim Police/Ambulance dispatch without real integration and approval. | No SOS event table, emergency alert workflow, emergency-contact notification fan-out or emergency dispatch integration found. Generic notifications and Saarthi operational alerts exist, but they are not an SOS workflow. No police/ambulance dispatch claim is made. |
| Safety Center Rule 10 | Shareable live booking/location link; location updates during active booking; auto-stop at completion; old link must no longer expose live location. | No live-location coordinate table, tracking session, share-token/link table, public tracking endpoint or automatic stop/revocation workflow found. Customer booking screen has a placeholder that live map/route/Partner marker await Maps setup; Partner assigned-booking screen explicitly says live location tracking is unavailable. |
| Safety Center Rules 11–12 | Immediate safety complaint submission with photo/video/voice attachments; severity-prioritized routing to Admin/Emergency Support; private/restricted evidence; no public links; all evidence access/actions audited. | Generic support tickets/messages and Saarthi alerts exist. No dedicated safety complaint intake, attachment/evidence storage workflow, severity routing, restricted evidence access model or safety-evidence audit workflow was found. The generic alert evidence JSON field is not a complete private evidence-management system. |
| Two-way Ratings Rules 13–14 | After successful completion, Customer and Partner each receive a 1–5 star rating/review opportunity; written comment optional; quick popup. | No ratings/reviews table, post-completion rating prompt, rating submission endpoint or duplicate-submission control found in the live schema or inspected Customer/Partner source. |
| Ratings Rules 15–16 | Customer-to-Partner and Partner-to-Customer suggested feedback tags as listed in the baseline. | No tag catalog, tag submission or tag aggregation implementation found. |
| Ratings Rule 17 | Individual reviewer attribution and per-booking rating remain private; public profiles show only aggregate average stars, total review count and tag counts. | No rating aggregate fields or public aggregate profile display found. Existing profile data does not establish a rating system. |
| Ratings Rule 18 | Valid submissions update aggregates/tag counts; duplicate/invalid submissions are prevented. | No rating validation, one-rating-per-side-per-booking constraint, aggregate calculation or anti-duplicate mechanism found. |
| Profile Reputation Rules 19–20 | Profiles may show aggregate ratings, review counts, feedback tags, verified skills, experience/completed bookings and reputation level; never expose mobile/identity verified badges, sensitive ID documents, full ID numbers, OTP or private verification details publicly. | Partner profile currently stores basic display name/city/state and operational fields. No rating/reputation aggregate is present. Privacy rule remains mandatory for any future public profile. |
| Profile Reputation Rules 21–22 | Partner experience levels: Beginner, Experienced, Professional, Expert; based on completed bookings and quality signals. Thresholds, weights, minimum sample and downgrade rules Pending. Small samples/outlier ratings must not cause sudden downgrade. Experience level must not affect matching priority. | No experience-level calculation or downgrade model found. Exact thresholds remain Pending. Existing dispatch must not use a future reputation level as matching priority. |

### Live schema and app evidence

- The live public schema contains no dedicated SOS, emergency-contact, safety-complaint, incident, live-location, tracking-session, share-token, rating, review, feedback-tag or reputation table/column set.
- Existing support_tickets and support_ticket_messages provide a generic support foundation, not a dedicated emergency/SOS or evidence-handling workflow.
- Existing taskbuddy_notifications and notification preferences provide generic notification infrastructure, not proof of SOS alert fan-out.
- Existing saarthi_alerts is an Admin operational-alert foundation with category/severity/evidence metadata; it does not provide Customer SOS, emergency-contact delivery, secure evidence attachments or live-location sharing.
- Customer booking UI still has live-map/location-tracking placeholders. Partner assigned-booking UI explicitly states that live location tracking is unavailable.
- Inspected Customer app source has no SOS, emergency-contact, safety complaint, rating or review flow. Partner app has static safety reminders, but no SOS/report or rating flow. Founder app has no dedicated Safety Center, emergency evidence or Ratings administration module.

### Reconciliation outcome

**Confirmed constraints retained:** No unsupported Police/Ambulance dispatch claims. Emergency evidence, if later implemented, must be private, restricted and access-audited. Individual reviewer identity and per-booking ratings must not be public. Public profiles must never expose sensitive KYC/OTP data. Unverified complaints must not automatically penalize a Partner; only an investigated/verified complaint may affect leaderboard performance (see Section K and baseline page 6).

**Pending—not approved for implementation:** Emergency-contact count and verification method; SOS escalation staffing/response procedure; live-location provider and retention details; attachment size/type/retention controls; severity thresholds and escalation timing; rating submission window and edit policy; reputation thresholds, weights, minimum sample and downgrade rules.

**Implementation decision:** Do not add emergency-contact, SOS, location-sharing, evidence, ratings or reputation tables/workflows in this reconciliation pass. These require an approved safety/privacy design and end-to-end tests. Do not expose a non-functional SOS button or imply emergency response is operational.


## M. Notifications, Help Centre & Support Workflow Audit

**Baseline references:** Notifications Rules 1–4; Help & Support Rules 5–9; Customer History & Retention Rules 10–12 (page 3). Saarthi escalation is also checked against the Saarthi and Admin approval foundations.

| Baseline reference | Required behavior / confirmed constraint | Verified current state / gap |
|---|---|---|
| Notification Rules 1–2 | Essential Customer notifications are mandatory and cannot be individually disabled. Cover booking lifecycle, payment, refund, rewards, referral, safety and account updates. | Generic in-app notification tables and own-notification read/update policies exist. Feature controls show in-app notifications ON. However, the complete mandatory event matrix and delivery triggers were not verified; reward/referral/safety events are not implemented as their feature modules are absent. |
| Notification Rule 3 | In-app Notification Center and App Push where supported are launch channels. SMS, WhatsApp and Email are future-ready channels. | In-app notification control is ON. Push notifications are OFF; SMS, WhatsApp and Email controls are OFF. Full notification center screen and event coverage still require verification. |
| Notification Rule 4 | Promotional/non-essential messaging must respect Customer consent. | Notification preference table exists with user-owned RLS, but campaign/promotional consent flow and enforcement were not verified. |
| Help & Support Rule 5 | Customer receives Saarthi AI Support; if AI cannot resolve an issue, a Support Ticket is automatically created/escalated to Admin. | Customer Saarthi widget calls the saarhti-chat Edge Function only. The inspected chat function does not create a support ticket; it directs disputes, safety incidents, refunds, payouts, KYC decisions, suspensions, exceptions, price and policy changes to Founder/Admin approval rather than executing them. Saarthi AI and Customer Assistant feature controls are OFF. Manual Customer ticket submission exists, but automatic AI-to-ticket escalation is not implemented. |
| Help & Support Rule 6 | Help Centre quick categories: Booking, Payment, Refund, Partner, Safety and General Support. | Customer support form only collects free-text subject/description and optional related Booking. No category picker or quick-category Help Centre was found. |
| Help & Support Rule 7 | Customer can view recent Payments and select a Payment to raise a query/complaint. | Customer support form has no payment selector or payment-linked ticket flow. Not implemented. |
| Help & Support Rule 8 | Customer can view recent Bookings and select a Booking to raise a query/complaint. | Customer form has an optional related-booking selector, so basic booking association exists. Full category-specific booking help and complaint context are not implemented. |
| Help & Support Rule 9 | Internal Booking ID remains Admin-only and links Support/Payment/Refund/Audit records. | Support tickets store booking_id, and Customer UI does not display the internal UUID in the form. Admin support view includes the booking reference field. Complete payment/refund/audit linkage remains incomplete as recorded in Section J. |
| Customer History Rules 10–12 | Upcoming/Ongoing/Completed/Cancelled history; long-term records, details, receipts and support access; no automatic disappearance after 90 days; comply with legal retention/deletion rules. | Customer app provides booking and support history panels. Customer support history query is limited to the latest 30 tickets; Partner history is limited to latest 20. This is a display limit, not evidence of database deletion, but it does not satisfy an unrestricted long-term support-history experience. Retention/deletion policy and pagination remain unverified. |

### Live support, RLS and feature-control evidence

- Live support_tickets, support_ticket_messages and saarthi_alerts row counts were all zero at audit time. The tables exist but no real ticket/message/alert records were present to validate end-to-end delivery.
- support_tickets and support_ticket_messages have RLS enabled. Ticket owners can read their own tickets; Admin-role users or users with support.read can read tickets. Ticket creation is constrained by requester identity/role and enabled app/support feature controls.
- support_ticket_messages allows ticket participants and authorized support admins to read messages. Partner UI supports ticket replies and displays message threads. Customer UI currently submits tickets and lists ticket summaries but does not display message threads or provide a reply action.
- Founder Admin has a Support Tickets module to view tickets, change status/priority and send replies; these actions attempt to write Admin audit entries. The module also has separate App Feedback and SAARTHI Alerts sections.
- The current RLS policies for ticket status/priority updates and Admin replies use the broad app-role value 'admin'; they do not visibly require a separate support-specific write permission in the policy predicate. Confirm exact Department Admin role mapping and module authorization during the Founder/Admin RBAC audit before treating this as a security defect or changing permissions.
- Customer and Partner support feature controls are ON. Saarthi AI, Saarthi Customer Assistant, Saarthi Partner Assistant, Saarthi Admin Manager and Saarthi Support Drafts are OFF. Generic notification controls show in-app ON and push/SMS/WhatsApp/email OFF.
- Customer support tickets can optionally reference a booking. Partner support tickets currently do not include a related-booking selector. No payment selector, support attachment upload, support response SLA or customer-visible reply thread was found in the inspected flows.

### Reconciliation outcome

**Existing foundation:** Manual Customer/Partner support ticket creation, ticket history, Partner reply threads, Founder Admin ticket status/priority management and Admin replies are present. Generic notification and Admin alert foundations exist.

**Incomplete / Pending:** Automatic Saarthi-to-ticket escalation; Customer Help Centre categories; Payment-linked support; Customer ticket conversation/reply UI; Partner booking-linked support; attachments; response-time/SLA policy; full notification event matrix; promotional consent enforcement; history pagination and retention/deletion rules.

**Security review required:** Validate whether all Department Admin users with the app role 'admin' should be able to update ticket status/priority and send Admin replies, or whether support-specific write permissions are required. Do not alter RLS policies until the Founder/Admin permission matrix is reconciled.

**Implementation decision:** No new support features, notification channels or RLS policy changes are applied in this pass. Keep Saarthi and external notification channels OFF until separately approved and tested.


## N. Founder/Admin Access, Department RBAC, Approvals, Audit & Growth Controls Audit

**Baseline references:** Admin Controls, Financial Loss Prevention, Admin Roles & Modules and Growth & Area Operations, Rules 1–15 (page 7); Master Register Governance and Implementation Guardrails (page 11). This is an access-control and implementation audit. No production permission, account or policy was changed.

| Baseline reference | Required behavior / confirmed constraint | Verified current state / gap |
|---|---|---|
| Financial Loss Prevention Rules 1–4 | Rewards/campaigns/offers/bonuses/incentives must be blocked if they cause loss or breach Founder-approved margin/budget safeguards. Validate costs, taxes, payment fees, Partner payout, reward spend, budget and contribution/profit before activation. Explain projected loss and safe alternatives; audit validation, blocks, approvals, overrides and changes. Material financial/policy changes require Founder approval. | Generic business profile, expenses, finance ledger, Founder approval and audit foundations exist. There is no integrated pre-activation contribution-margin validator for rewards/campaigns (Section K). Finance P&L currently estimates platform-fee credits minus paid operating expenses before tax; it is not a complete booking-level unit-economics validator. No loss-projection explanation/alternative workflow was found. |
| Admin Roles Rule 5 | Private Admin App and Admin Website share backend/modules/reports/controls; only Founder and authorized Department Admins may access. | One Founder app codebase and shared Supabase backend are used for private Admin workspace; role checks distinguish Super Admin and Department Admin. No separate public Admin surface was found. End-to-end APK/website parity remains part of release testing. |
| Admin Roles Rule 6 | Admin login by User ID/password; Google sign-in disabled in normal Admin login. Separate Login, Forgot User ID and Forgot Password screens; password minimum 12 characters. | Admin UI has User ID/password login and separate recovery screens. Normal Admin login calls founder-admin-auth and does not show Google sign-in. Password setup/change enforces at least 12 characters; current-password verification is required for in-session password change. Initial Founder bootstrap is separately allowlist-gated. |
| Admin Roles Rule 7 | Sensitive money, refund, suspension, KYC and policy matters require Founder approval under role permissions. | Department Admins are assigned read-only permissions by department. Edge Function gates department membership management, service/area activation, expense create/update, account suspension/reactivation and Founder approval decisions to Super Admin role. KYC final decisions are Super Admin-only. This is the Founder gate; the generic approval queue itself records a decision and explicitly does not execute payments/refunds/suspensions/policy changes. Refund workflow remains incomplete (Section J). |
| Admin Roles Rule 8 | Admin modules include Partner Management, Customer Management, Referral, Financial & Rewards, Leaderboards, Growth, Audit & Reports. | Current navigation includes Customer/Partner/Booking data, Support, KYC, Finance/P&L, service/area controls, diagnostics, OTA, approvals, security audit and reports. Referral, Rewards, Leaderboards and dedicated Growth modules are absent, consistent with the incomplete underlying features in Section K. |
| Admin Roles Rule 9 | Every feature needs controls, budgets, eligibility, actions, audit, history and Founder approval rules. Ordinary Admin must not erase/modify audit history. | Department permission mapping is read-only. taskbuddy_admin_has_permission grants Super Admin access or requires an active Department Admin plus the exact permission. Admin audit and feature-control audit have RLS; authenticated users have no UPDATE/DELETE privileges on admin_audit_log, and no authenticated UPDATE/DELETE grants on feature-control audit. Feature-switch changes use admin_set_taskbuddy_feature_control, which checks Super Admin role, requires an action note, row-locks the setting, and updates the setting plus audit row atomically. |
| Admin Roles Rule 10 | Every Admin action has a clear success/audit popup; errors are clear. Staged updates, limited cohorts and rollback logs are required. | Admin UI generally reports results in the module status line rather than a dedicated success/audit popup. Multiple direct update flows perform the data update and then attempt audit separately; some catch/log audit failure but still report the action as successful. Examples include support ticket status/replies, feedback status, SAARTHI alert status, diagnostics status and Partner suspension. Service/area control Edge Function can also return success with audit_recorded=false. These flows do not consistently fail closed or commit the action and audit atomically. Feature-control RPC is the positive atomic example. OTA controls exist, but full cohort/rollback behavior needs a separate release audit. |
| Growth Rules 11–15 | Sustainable low-investment expansion from local area to city/state/national; intelligence evaluates demand, unmet bookings, verified Partner supply, coverage, capacity/workload, repeat usage, quality, campaign cost and contribution/profit. Recommendations are not launches; Founder approval and full decision/outcome audit required. New area needs adequate Partner coverage, services, support, operations and financial viability. | Launch-readiness endpoint calculates service/area mappings and verified Partner coverage; Founder can activate/deactivate services and areas. It checks for at least one verified Partner mapped to the service and area and a positive daily booking limit. It does not yet evaluate demand, unmet bookings, capacity/workload, repeat usage, quality, campaign cost or contribution/profit; no area recommendation/dismissal/approval/outcome lifecycle was found. No service area is currently active and the live service-area table has zero rows. The minimum adequate Partner count beyond the existing one-Partner guard remains Pending and must not be invented. |

### Live RBAC, audit and privilege evidence

- Live counts: taskbuddy_admin_memberships = 0; taskbuddy_admin_bootstrap_allowlist = 0; taskbuddy_founder_approvals = 0; admin_audit_log = 5. No Department Admin accounts or Founder approval requests are currently recorded in these tables. The bootstrap allowlist being empty is consistent with an already-bootstrapped Founder and is not, by itself, evidence of a broken bootstrap.
- taskbuddy_admin_memberships is RLS-enabled and its management policy requires taskbuddy_app_role() = 'admin'. Department Admin invitations/status changes are handled by a server-side Edge Function and are Super Admin-only.
- Department permission mapping grants read permissions only: Customer Care (customers.read, support.read), Partner Operations (partners.read), Booking Operations (bookings.read), KYC (kyc.read), Services & Areas (services.read), Finance (finance.read), Reports (reports.read), Technical Operations (diagnostics.read), Security & Audit (security.read). The Admin UI labels Department Admin views read-only. Server-side sensitive actions independently check the Super Admin role.
- taskbuddy_founder_approvals has no direct authenticated table DML grants; the server-side management Edge Function handles list/create/decide and restricts those actions to Super Admin. Approval decision records do not execute the underlying business action.
- admin_audit_log is RLS-enabled; authenticated users have SELECT/INSERT only and no UPDATE/DELETE privileges. No table trigger was found on admin_audit_log. Service-role maintenance privileges remain privileged backend access.
- The feature-control RPC is authenticated-only (anon EXECUTE denied) and performs setting update plus audit insert in one database transaction.

### High-priority privilege-hardening finding — not yet changed

A live effective-privilege check found that **anon and authenticated roles both currently have TRUNCATE, REFERENCES, TRIGGER and MAINTAIN on 21 public base tables**. `authenticated` also has MAINTAIN on `customer_profiles` (without the other three extras); this makes 22 affected tables for authenticated and 21 for anon. All 49 current public base tables are owned by `postgres`, and the explicit extra grants were made by `postgres`. The 21-table set is: `booking_area_controls`, `booking_area_service_controls`, `booking_control_settings`, `booking_partner_offers`, `partner_basic_skill_declarations`, `partner_compliance_documents`, `partner_kyc_access_audit`, `partner_kyc_submissions`, `partner_live_photos`, `partner_skill_documents`, `support_ticket_messages`, `taskbuddy_admin_memberships`, `taskbuddy_feature_control_audit`, `taskbuddy_feature_controls`, `taskbuddy_finance_ledger`, `taskbuddy_founder_approvals`, `taskbuddy_notification_devices`, `taskbuddy_notification_preferences`, `taskbuddy_notifications`, `taskbuddy_payment_orders`, and `taskbuddy_user_preferences`. RLS policies do not restrict the PostgreSQL TRUNCATE privilege. The public REST interface does not provide a general-purpose TRUNCATE operation, so this audit does not claim that an unauthenticated HTTP request has already deleted data; however, these SQL privileges are broader than required and create avoidable exposure if any SQL-capable path or privileged function is misused.

**Required security correction to prepare and validate:** revoke unnecessary TRUNCATE, TRIGGER, MAINTAIN and REFERENCES privileges from anon/authenticated across the affected public tables; preserve only the minimum SELECT/INSERT/UPDATE/DELETE privileges required by each app and its RLS policy; verify effective privileges with has_table_privilege after migration. Do not apply this migration to the live project until the user explicitly approves the security change and regression checks confirm that app flows still work.

### Reconciliation outcome

**Confirmed and implemented foundations:** private Admin login and role separation; Department Admin read-only permission mapping; Super Admin-only sensitive operations; private bootstrap allowlist; Founder approval record workflow; RLS on sensitive Admin tables; immutable-to-authenticated audit history; atomic feature-control change/audit RPC.

**Incomplete / Pending:** missing Referral/Rewards/Leaderboard/Growth modules; integrated financial-loss validation; dedicated action success/audit popups; consistent atomic audit logging for all privileged actions; complete OTA cohort/rollback validation; demand-based area expansion recommendations; numeric Partner coverage threshold for area/service launch.

**Approval required before changes:** the broad anon/authenticated TRUNCATE/TRIGGER privilege revocation is a security hardening change to the live database. No such permission change, migration application, PR merge or deployment was performed in this audit.


## O. Launch Readiness, App Scope, Architecture & Release Governance Audit

**Baseline references:** Pending Decisions and Implementation Governance Rules 27–29 (pages 10–11); Project Scope & Technical Guardrails (page 11); Growth & Area Operations Rules 11–15 (page 7). This is a launch and architecture reconciliation, not approval to activate services or deploy.

| Baseline reference | Required behavior / confirmed constraint | Verified current state / gap |
|---|---|---|
| Project Scope Rule 6 | Four prioritized deliverables: Customer Android App, Partner Android App, Private Admin Android App and Private Admin Website. Customer/Partner public websites are not in the current launch scope. User priority is Apps/APKs; Website later. | Repository README and Cloudflare web-delivery plan previously described public Customer/Partner websites, conflicting with the Master Rule Register. Both documents have now been corrected on the branch to app-first scope and defer Customer/Partner public websites; their www/ directories remain Android packaging assets. Live customer_website and partner_website feature switches are still ON and were not changed in this documentation-only correction. Verify actual Cloudflare project state and obtain explicit approval before changing live switches or publishing. |
| Architecture / shared backend principles | Customer, Partner and Admin experiences remain separate; one approved TaskBuddy Supabase backend; authoritative business logic server-side; RLS and role-scoped access; secrets never exposed to browser; Saarthi optional and high-impact actions Founder-controlled. | Repository architecture describes one TaskBuddy Supabase backend, separate app roots and server-authoritative booking/matching/OTP. Saarthi high-impact actions are not autonomous. Customer/Partner root and www copies are synchronized for the current branch. Full device/browser and role-isolation testing remains pending. |
| Service/Area launch readiness | Launch only selected services together when verified Partner coverage is sufficient across service categories and launch areas; Founder controls launch areas/services and daily booking limits. Furniture Assembly/Installation remains Future/inactive; Utility Bill and Materials Purchase excluded. | Live database has 8 service categories but zero service-area rows and no active launch area. No service is currently available in an active area. Founder launch-readiness function exists. However, its activation guard currently requires only one verified Partner mapped to the service and area plus a positive daily limit. This does not establish the user-required sufficient multi-Partner/category/area coverage. Exact numerical thresholds remain Pending; do not invent them or activate any area/service. |
| Service exclusions and future scope | Do not activate Furniture Assembly/Installation, Utility Bill or Materials Purchase; services outside confirmed launch scope remain inactive/future. | Current Admin service control blocks activation for Furniture Assembly, Utility Bill and Materials Purchase. Furniture/Utility exclusions also appear in Founder service catalogue guidance. Utility Bill remains excluded. No service-area records currently exist. |
| Website/app feature switches | Apps/APKs are launch priority; websites later. Private Admin website must remain private. | Live feature controls show customer_website and partner_website enabled. README and Cloudflare delivery documentation have been corrected in the branch to defer public Customer/Partner websites. The Admin site is named Founder Private and Admin app access is role-gated. Live website switches remain unchanged pending Owner approval and verification of actual Pages project state. No production deployment was performed in this audit. |
| Release governance Rules 27–29 | Pending items remain unapproved. Full approved Register and unresolved dependencies must be reconciled before implementation/deployment. Any approved-rule change must be versioned with reason, impact, approver and audit trail. | PR #26 remains Draft/Open on rules-alignment-implementation. Main branch is unchanged. Branch changes have not been merged. No Edge Function/app production deployment or new live migration was performed during this audit. Existing previously applied live migrations remain limited to the changes already recorded in earlier amendment sections. |
| CI and release validation | Security/build checks, APK builds, auth, RLS, booking lifecycle, role isolation and rollback tests must pass before release. | At the latest check-run snapshot for commit bd11513712fa1381949f006d8c57cfb78eaf63b8, CodeQL and npm audit were in progress, Customer APK was queued, and Founder Pages preview was building. These are not completed checks. PR remains Draft; no merge/deploy. Recheck final results before release. |

### Reconciliation outcome

**Confirmed launch constraints retained:** Customer Android App, Partner Android App, Private Admin Android App and Private Admin Website are the prioritized product scope. Customer/Partner public websites remain out of launch scope until the user changes that decision. Launch services/areas remain Founder-controlled and must not activate before sufficient verified Partner coverage. Utility Bill and Materials Purchase remain excluded; Furniture Assembly/Installation remains future/inactive. No paid campaign, payment gateway or production release without Founder approval.

**Pending—not approved:** Numerical Partner coverage threshold by service/area; service-area booking capacity targets; exact launch-readiness metrics; website release timing; full Android APK device regression; Admin website access verification; rollback and staged cohort evidence.

**Implementation decision:** Do not activate service areas, change public website flags, publish Customer/Partner public websites, merge PR #26 or deploy production from this branch during this audit. First reconcile README and web-hosting configuration to the approved app-first scope, approve launch coverage thresholds, and complete regression/security validation.


## P. Approved Branch-only Table Privilege Hardening Preparation

**Approval:** Owner explicitly approved preparation of a branch-only security migration and regression tests. Approval does not authorize applying the migration to the live Supabase project, merging the PR or deploying.

### Prepared branch files

- Migration: `supabase/migrations/20261214180000_revoke_extra_public_table_privileges.sql`
- Regression assertions: `supabase/tests/public_table_privilege_hardening.test.sql`
- Isolated PostgreSQL fixture: `supabase/tests/fixtures/public_table_privilege_hardening_fixture.sql`
- CI workflow: `.github/workflows/public-table-privilege-hardening.yml`

### Migration behavior

- Revokes only `TRUNCATE`, `REFERENCES`, `TRIGGER` and `MAINTAIN` from `anon` and `authenticated` on current public base tables.
- Fails closed unless executed as `postgres` and all current public base tables are owned by `postgres`.
- Removes those same four privileges from future public table defaults created by the `postgres` migration role.
- Does not revoke or rewrite `SELECT`, `INSERT`, `UPDATE`, `DELETE`; does not change RLS, policies, triggers or application data.
- Does not modify `service_role` privileges.
- Does not attempt to alter `supabase_admin` default privileges. Supabase documents those defaults as controlled by its internal role; current TaskBuddy public base tables are all `postgres`-owned and the migration guard stops if ownership differs.

### Regression coverage

The SQL test checks that no public base table retains the four extra privileges for either browser role, verifies the `postgres` default ACL, creates a disposable probe table to confirm future-table defaults, checks representative existing Customer/Partner/Booking/Support/Payment CRUD grants, checks a service-role booking grant, and verifies representative RLS remains enabled. The probe table is dropped at the end.

The CI workflow runs the migration and SQL assertions against an isolated PostgreSQL 17 service container only. It does not connect to TaskBuddy production.

### Validation status and limits

- Migration, SQL test, fixture and workflow are committed to `rules-alignment-implementation` only.
- No Supabase production migration was applied; no live privilege was changed.
- The container available for this task has no Supabase CLI, Docker or psql client. Therefore the migration filename follows the repository's timestamp convention but was not generated by `supabase migration new` in this environment.
- **PostgreSQL 17 CI validation passed:** GitHub Actions run [49296659348](https://github.com/skelectronics1/taskbuddy-platform/actions/runs/49296659348) completed successfully. The isolated fixture setup, migration application, privilege regression assertions and representative application-grant/RLS checks all passed. This validates the migration against the disposable PostgreSQL 17 fixture only; it is not a live Supabase migration or production app E2E test.
- This branch-only preparation does not close the separate audit-log atomicity or app regression work.

## Q. Founder/Admin Action Atomicity & Audit-Log Reconciliation

**Baseline reference:** Admin Controls Rules 1–10 and Implementation Governance Rules 27–29 (baseline pages 7 and 11). This is a branch code audit only. No application code, database function, live data or permission was changed as part of this audit.

### Verified findings

| Action / code path | Verified behavior | Risk / required correction |
|---|---|---|
| Customer/Partner suspend/reactivate — `department-admin-management`, `directory_set_status` | Auth ban + app metadata update occurs first. Partner suspension then separately updates `partner_profiles`; audit insert occurs last. Partner-profile update failure can leave Auth suspended while the function returns an error. Audit insert failure is returned as `success: true` with `audit_recorded: false`. Reactivation clears the Auth ban/status but does not itself restore Partner `onboarding_status` from `suspended`; the response says normal Founder review/skill checks still apply. | Multi-system operation is not atomic. Need explicit recovery/compensation semantics and durable audit outcome. Do not auto-reactivate Partner eligibility unless the approved eligibility/review rules permit it. |
| Business profile save — `business_profile_save` | Profile upsert commits before `admin_audit_log` insert. Audit failure does not fail the action; response reports `audit_recorded: false`. The prior profile read does not currently check its error before continuing. | A legal/business-profile change can persist without its audit record. The read-before-write must fail closed; data change and audit should be committed together through a server-side database transaction/RPC. |
| Business expense create/status — `expense_create`, `expense_update_status` | Expense insert/update commits before audit insert. Audit failure returns success with `audit_recorded: false`. Status update reads the previous row but does not use a row lock or compare-and-set condition. | Financial records can change without a durable audit entry; concurrent status changes can produce stale before-state evidence. Require atomic transaction, row locking/optimistic concurrency, and complete before/after values. |
| Service activation — `service_control` | Coverage and in-flight booking checks occur before service update. Service row update commits before audit insert. Audit failure is exposed as `audit_recorded: false`, while the action remains successful. | A launch-critical activation/deactivation can persist without audit. Coverage check and update are also separate operations, so eligibility can change between check and write. Requires transactionally revalidated guard + audit. |
| Area activation/daily limit — `area_control` | Area row update commits before audit insert. Audit failure is exposed as `audit_recorded: false`. Coverage and active-booking checks are separate from the final update. | Launch availability/capacity changes can persist without audit; concurrent state changes can invalidate prechecks. Requires transactionally revalidated guard + audit. |
| Support ticket status/priority and replies — Founder UI `loadSupportTickets` | Direct table update/message insert is followed by a separate `writeAdminAudit`. Audit errors are caught and logged to console; UI still reports “updated” or “reply sent”. | Support actions can succeed without durable audit. Move privileged mutation and audit to a server-side transaction/RPC; do not rely on browser console logs. |
| App feedback status — `loadFeedback`; SAARTHI alert status — `loadAlerts`; diagnostics status — `loadDiagnostics` | Each direct update is followed by best-effort `writeAdminAudit`; audit errors are caught and ignored for the user-visible success result. | Three further classes of privileged state changes can be unaudited. Consolidate through atomic server-side mutation + audit. |
| Founder booking quote — `loadBookingsAdmin` | Booking quote update commits before `booking_events` insert. If event insert fails, the UI briefly sets an error message but immediately overwrites it with “Founder quote saved”. | Quote can change without an event record and the UI masks the logging failure. Require atomic quote + event/audit write and a truthful result. |
| Founder booking status — `loadBookingsAdmin` | Booking status update commits before `booking_events` insert. If event insert fails, UI reports failure although booking status has already changed; a retry can repeat the state transition. | Partial commit can mislead the operator and cause duplicate retries. Require atomic status + event/audit transaction, validate allowed transitions server-side and return the committed state. |
| Service/area draft creation and some booking-control updates — Founder UI | Some direct inserts/updates are performed from the browser without a matching `admin_audit_log` write in the inspected handler. The booking-controls module also directly updates area/category controls. | Complete the action inventory and route every privileged mutation through an audited server-side transaction. |
| OTA release draft/approve/rollout/pause/reject — Founder UI `loadOtaControl` | UI directly upserts/updates `taskbuddy_ota_releases`; the inspected handler does not write an `admin_audit_log` record. | Release approval and rollout changes are high-impact operations. Require server-side Founder authorization, atomic audit, immutable approval metadata, and staged-rollout/rollback evidence. |

### Existing positive control

The `admin_set_taskbuddy_feature_control` database RPC is an atomic example: it verifies Super Admin, requires an action note, locks the feature setting, and commits the setting change with its audit row in one database transaction. Preserve this pattern.

### Reconciliation outcome

- The audit confirms that the earlier Section N finding is broader than a few UI status flows: multiple server-side Founder operations also commit their primary change before attempting the audit insert.
- A successful response with `audit_recorded: false` is not equivalent to the baseline requirement that every privileged action be durably recorded.
- Browser-side best-effort audit writes are insufficient for privileged actions. Use server-side transactional RPCs or database functions for atomic mutation + audit. Where an operation spans Supabase Auth and Postgres, a single SQL transaction cannot cover the Auth Admin API; implement an explicit staged operation with durable intent/result records and compensating/recovery handling.
- **No code fix is approved or applied by this audit entry.** Next implementation proposal should prioritize account suspension/reactivation, business expenses/profile, service/area activation, support/feedback/alerts/diagnostics, booking quote/status and OTA release controls. Each proposed change must preserve existing role checks, state rules and app behavior, and receive approval before production application.

## R. Safety Center, SOS, Live Sharing & Two-way Ratings — Existing Implementation Audit

**Baseline reference:** Master Rule Register, page 5, Safety Center & SOS Rules 8–12, Two-way Ratings Rules 13–18, Profile Reputation & Privacy Rules 19–22. The supplementary discussion snapshot `07_OTP_Safety_Ratings_Profile.pdf` is requirements-only; pending details must not be inferred.

### Live database findings (read-only)
- The current public schema inventory contains no dedicated SOS/emergency-contact, active location-share, safety-complaint/evidence, or two-way rating/review tables.
- The inspected schema has no dedicated SOS/safety SQL routines.
- `saarthi_alerts` exists for assigned Admin operational alerts, with categories including `safety`, but it is not a Customer SOS intake/dispatch system and currently has no live rows.
- Existing support ticket tables are role-scoped and message access is restricted to ticket participants/authorized support Admins. They are general support, not a dedicated emergency channel or evidence vault.
- Partner live-photo review is implemented with owner/Admin-scoped RLS; it is identity/activation evidence, not booking live-location sharing.
- No implementation was identified for Customer emergency contact management, shareable live booking links, live-location auto-stop on completion, safety evidence attachments, or two-way booking ratings/aggregates.
- Supabase security scan still reports Leaked Password Protection disabled and 15 multiple-permissive-policy performance warnings. The latter require per-policy semantic review before any consolidation; do not remove policies merely to silence the linter.

### Confirmed requirements vs pending details
- Confirmed: Customer Safety Center SOS; alert Customer emergency contacts and TaskBuddy Emergency Support/Admin together; include Booking ID and available live location; no claim of Police/Ambulance dispatch absent real integration/approval.
- Confirmed: shareable live booking/location link; updates during active booking; automatically stop on completion; old link must no longer expose live location.
- Confirmed: immediate safety complaint with photo/video/voice attachments; severity-prioritized routing; private/restricted evidence with no public link; access/action audit.
- Confirmed: post-successful-completion two-way 1–5 star rating, optional written comment, quick popup, role-specific suggested tags, duplicate/invalid submission prevention, aggregate profile counts only.
- Confirmed privacy: no public per-booking rating/reviewer attribution, mobile/identity-verified badges, sensitive IDs, full ID numbers, OTPs or private verification data.
- Pending: emergency contact count and verification method.
- Pending: experience-level thresholds, weighting, minimum rating sample and downgrade rules. Experience level must not influence matching priority.

### Implementation sequencing (proposal within confirmed rules)
1. Design secure data model and RLS for emergency contacts, SOS incidents/delivery attempts, time-bounded share tokens, location updates, safety complaints, private evidence metadata/access audit, and booking ratings/tag aggregates.
2. Implement SOS intake and Admin alerting only after an actual notification channel and delivery/acknowledgement behavior are verified. No fabricated SMS/call dispatch or emergency-service claims.
3. Implement live-share token revocation and server-enforced booking lifecycle stop; do not rely only on client UI to stop tracking.
4. Implement evidence storage with private bucket, strict participant/Admin authorization, short-lived authorized access, and access audit; never public buckets or public object URLs.
5. Implement one-rating-per-role-per-booking constraints and aggregate updates transactionally. Do not expose individual attribution or use ratings/experience as matching priority.
6. Leave pending contact-count/verification and reputation thresholds configurable or unimplemented until approved.

No SOS/rating tables, storage buckets, policies, or UI were created in this audit. This avoids choosing pending verification/threshold rules or shipping an emergency feature without a tested delivery path.

## S. Founder Booking Admin UI — Audit-Failure Messaging Hotfix

**Scope:** Branch-only correction to `apps/founder/admin.js` and its byte-identical `apps/founder/www/admin.js` copy.

- Quote save now verifies the current Admin session before updating the booking.
- Quote event-log failure is no longer overwritten by a later generic success message. The UI refreshes the current booking state and explicitly says the quote **was saved but its event log failed**, instructing the Admin not to retry blindly and to escalate for audit repair.
- Booking status update now distinguishes a failure before the booking update from a failure after the booking has already changed. If the event insert or refresh fails after the mutation, the UI explicitly reports that the status **was changed** and warns against a blind retry.
- Source and web/Android copies were updated to identical blob SHA `6fbcca4823ee39259e25e1a8315d0983663ea2b0`.
- **Important limitation:** This is an operator-facing correctness hotfix, not a full atomicity fix. Booking mutation and event insert remain separate requests. The durable fix is a server-side transaction/RPC that commits booking update + event/audit together, with role checks and transition validation. That larger correction remains on the remediation list.
- Branch commit: `87444605a47e64c978e288f0e09c07553141a013`. CI workflows triggered for the PR; their final results must be checked before calling this hotfix validated.

- **Validation update (2026-12-14):** On branch head `b761004f5ba2b31e522b19ff8ec076475712f4e7`, TaskBuddy Doctor, all three static web bundle builds, npm high/critical dependency audit, Gitleaks secret scan, and PostgreSQL 17 privilege regression passed in GitHub Actions. CodeQL analysis and Android APK builds were still running when this entry was updated. This is static/build validation, not a live booking transaction/E2E test.
- No production app, live database, or deployed function was changed.


## T. Founder/Admin Partner activation and suspension audit-failure messaging hotfix
- Scope: branch-only correction in `apps/founder/admin.js` and the synchronized `apps/founder/www/admin.js` copy.
- Finding: Partner activation and suspension UI handlers committed the Partner profile status first, then attempted `writeAdminAudit` inside a swallowed error handler. If the audit write failed, the UI still reported a clean success, hiding an audit-integrity gap. A subsequent list refresh failure could also be misreported as if the status mutation itself had failed.
- Correction: preserve the existing profile mutation and authorization/RLS path; explicitly distinguish failure before save from failure after save. After a successful status mutation, report audit failure and warn against blind retry; separately report list-refresh failure while confirming the status mutation was already saved. No additional permissions or database changes were introduced.
- Verification status: exact source/www copies updated from the same original blob; static/CI validation pending for this commit. This is an operator-facing mitigation only, not transactional mutation-plus-audit atomicity. A server-side transaction/RPC or durable staged audit workflow remains the proper full correction.
- Governance: no Partner eligibility, activation policy, suspension threshold, or onboarding requirement changed. No live database, `main`, or deployed application was changed.


## T — Founder/Admin Support, Feedback, Alerts & Diagnostics: Save-State Messaging Hotfix

**Status: Implemented on `rules-alignment-implementation` branch only; production and `main` unchanged.**

A focused review found five Founder/Admin mutation handlers where a database update or message insert could succeed, but a subsequent audit-log failure was only written to the browser console while the UI still showed ordinary success. A list-refresh failure could also fall into the generic error handler and misleadingly imply that the mutation itself had failed.

Updated the Support Ticket status/priority action, Support reply action, App Feedback status action, SAARTHI Alert status action, and Technical Diagnostics status action. Each now distinguishes the primary mutation from the audit and refresh outcomes, explicitly warns against blind retries when the primary action already succeeded, and preserves the saved-state message if a later list refresh fails. The source and `www` copies are synchronized.

**Limit:** This is an operator-facing correctness hotfix. Mutation and audit insert remain separate database requests; it does not provide transaction-level atomicity or durable audit guarantees. A server-side transactional RPC remains the proper follow-up. No pending policy detail was inferred.


## U — Modular Feature Ownership, Fault Isolation & Doctor Navigation

**Status: Implemented on `rules-alignment-implementation` branch only.**

Added `docs/architecture/MODULE_ISOLATION_STANDARD.md` defining feature ownership, narrow interfaces, optional-feature failure containment, server-side authorization boundaries, backward-compatible migrations, targeted regression gates, diagnostics privacy and rollback expectations. Added `docs/architecture/FEATURE_MODULE_INDEX.json` mapping Customer Auth/Booking, Partner Booking, Matching, Founder/Admin, Diagnostics, SAARTHI and Notifications to their current source and backend owners.

Updated `scripts/taskbuddy-doctor.mjs` to validate that indexed source/backend paths exist and accept `npm run doctor -- --feature <feature-key>` to print the relevant source and backend paths. Updated the Connection Map and Debugging Playbook with the diagnostic-to-code workflow and explicit same-version stack-trace requirement.

**Limit:** This creates the ownership map and direct path lookup; it does not magically isolate all legacy code or create source-map line navigation. Runtime fault containment must be completed feature-by-feature with regression tests. No Admin visual redesign, production deployment, live database change or PR merge was performed.


### Section U — follow-up: broader Doctor scanning and network-error telemetry

- Expanded `scripts/taskbuddy-doctor.mjs` to recursively syntax-check JavaScript source files under `apps/`, `scripts/` and `supabase/functions/`, excluding generated/vendor/build folders and duplicate `www` trees. Existing feature-index path checks and `--feature` direct lookup remain.
- Updated Customer, Partner and Founder/Admin diagnostics source and corresponding `www/diagnostics.js` copies. Runtime capture now resolves a feature identifier from active `data-feature`/`data-module` context where available, captures rejected network fetches as `TB-NETWORK-FAILED`, preserves the original rejected promise, and continues reporting selected HTTP failures/unhandled errors.
- Added `repository-doctor` to the feature ownership index and documented scan coverage/limitations in the Debugging Playbook.
- **Coverage limitation:** static JS syntax scan does not parse TypeScript/Deno source, execute workflows, inspect every SQL semantic issue, or test live providers/devices. Authenticated runtime telemetry cannot guarantee capture before login or when the diagnostics endpoint/network itself is unavailable. CI security tools, SQL regression tests, Edge Function logs and real device/E2E tests remain necessary.
- Branch-only; no production deploy, live database change, PR merge, or Admin visual redesign.


## V — Extended Quality Scanners and Safe Error-to-Code Repair Workflow

**Status: Implemented on `rules-alignment-implementation` branch only; CI verification pending.**

Added a read-only extended scanner at `scripts/taskbuddy-quality-scan.mjs` and the `npm run quality:scan` command. It checks relative local imports across supported JS/TS source, local script and stylesheet references in Customer/Partner/Founder HTML entry points, feature ownership index structure/path existence, and SQL migration empty-file/duplicate-version hygiene.

Added `.github/workflows/taskbuddy-quality-gates.yml` to run the extended scanner, existing Doctor, Customer/Partner/Founder web builds, and Deno type-checking for every Supabase Edge Function `index.ts`. Existing CodeQL, Gitleaks and npm dependency audit remain separate security gates. Added `docs/architecture/QUALITY_GATES.md`, updated the module-isolation standard and debugging playbook, and registered the scanner in the feature ownership index.

**Safety and limitations:** These checks report findings; they do not auto-edit code, apply SQL migrations, alter live Supabase, merge PRs or deploy production. Migration hygiene is not PostgreSQL semantic validation. Deno checks do not verify live secrets/provider behavior. Device, offline, pre-login and real OTP/payment/booking E2E tests remain separate. A passing scan is not a guarantee of defect-free software. Feature-level fault isolation still requires incremental implementation and regression evidence.

No Admin UI redesign, production deployment, live database change or PR merge was performed.


### Section V — first CI findings and safe reconciliation

- First extended quality-gate run found that Founder source `index.html` referenced `taskbuddy-web-updater.js` while the maintained source file was missing (only the web output copy existed). Restored the source copy, added it to the Founder build copy list, and added Doctor source/www synchronization validation.
- First scan found three existing pairs of duplicate migration version prefixes (`20261212170000`, `20261212171000`, `20261212172000`). A read-only check of the live Supabase migration history confirmed those exact version IDs are not recorded as applied; several corresponding migration names are present under other applied version IDs. No SQL migration was renamed, deleted, reordered, or applied. The scanner now warns only for these exact legacy filename pairs and fails on any new/unrecognized duplicate version. Full reconciliation of their SQL contents remains required before changing those files.
- The Deno CI check initially stopped because npm dependencies were not configured for Deno's node_modules resolution. The workflow was adjusted to use Deno's automatic node_modules mode; the next CI run must verify this correction.
- No production deploy, live database mutation, merge or Admin UI redesign was performed.


### Section V — TypeScript findings, targeted fixes and first passing verification

- Deno type-checking exposed a real declaration-order defect in `supabase/functions/department-admin-management/index.ts`: the department-admin directory response referenced `summary` before initialization. Moved the summary construction before the department-admin response branches, without changing the Admin UI or permissions.
- Deno also found rate-limit helper Supabase-client type-signature issues in `partner-kyc-review`, `saarthi-alert-ingest` and `saarthi-chat`, plus implicit parameter typing in the KYC document comparison. Added explicit helper-boundary and document typing; no SQL, authorization rule or runtime endpoint behavior was intentionally changed.
- Founder web updater source was restored and added to the maintained build copy list; Doctor now compares source and www copies while normalizing a final newline.
- **Verified:** On commit `4f1bb63ea74ea729dd061fd4068e2df503fa358d`, TaskBuddy extended quality gates completed successfully: extended scanner PASS, Doctor PASS, Customer/Partner/Founder web builds PASS, and all Supabase Edge Function Deno type-checks PASS.
- Security checks and Android APK workflows are separate from that quality-gate run. They must be checked on the final branch head before describing the overall validation as complete.
- Branch-only. No production deployment, live database mutation, PR merge or Admin UI redesign.


## W — Continuous Database, Security, Malware and Runtime Alert Monitoring

**Status: Implemented on `rules-alignment-implementation` branch; final CI verification pending. Daily read-only Supabase monitor created and active.**

1. Added `scripts/taskbuddy-database-scan.sql`, a read-only PostgreSQL catalog scanner for public RLS gaps, missing primary keys, RLS-enabled/no-policy tables (informational pending grants review), and SECURITY DEFINER functions executable by PUBLIC/anon/authenticated. It never reads application row data or changes schema/data/policies.
2. Extended the quality workflow to run on pull requests, branch pushes, manual dispatch and daily schedule. It includes the optional live PostgreSQL catalog scan when the masked GitHub Actions secret `SUPABASE_DB_URL` is configured. No database password or service key is committed.
3. Extended the security workflow with daily Trivy filesystem vulnerability/misconfiguration/secret scanning and ClamAV malware-signature scanning of tracked repository files, while retaining CodeQL, Gitleaks and npm audit.
4. Both CI workflows create or refresh a deduplicated GitHub issue when a scanner job fails, including the exact commit and workflow-run link. GitHub notification delivery depends on repository watch/notification settings.
5. Created a daily read-only TaskBuddy Database & Security Monitor in the user's Asia/Kolkata timezone (08:00 target). It checks live Supabase Advisors, health, logs, migration history and aggregate runtime error diagnostics, and alerts this conversation on critical/high or new recurring findings. It performs no writes.
6. Updated `taskbuddy-error-ingest`: after storing an error/critical event, it attempts a deduplicated high/critical notification for verified Founder Admin users through the existing `taskbuddy_notifications` Realtime inbox. Alert-routing failure does not discard the stored diagnostic event. Selecting the notification opens Admin Technical Diagnostics. Warnings remain in diagnostics without notification noise.
7. Live read-only Supabase review found the project ACTIVE_HEALTHY on PostgreSQL 17.12.0.002. Current Advisor findings include leaked-password protection disabled (security warning), 15 multiple-permissive-policy performance warnings, 8 RLS-enabled/no-policy informational tables, 26 unindexed foreign keys, and 33 unused indexes. These require context-aware review; no policies/indexes/Auth settings were changed. A catalog query found 0 public tables with RLS disabled, 0 public tables without primary keys, and 11 public SECURITY DEFINER functions requiring per-function EXECUTE-grant review.
8. Existing central diagnostics currently show a small set of Customer signup permission/not-found warnings; aggregate event metadata only was inspected. No user PII or diagnostic stack contents were exposed.

**Boundaries:** Trivy and ClamAV are repository scanners, not complete endpoint antivirus. Closed-app mobile push/SMS/WhatsApp delivery is not yet configured. Instant runtime alerting requires the updated Edge Function to be deployed and the Founder Admin to have network/session connectivity. The optional live SQL CI scan requires the masked `SUPABASE_DB_URL` secret. No live DB writes, production deployment, merge, policy changes, or Admin UI redesign were performed.


### Section W — live catalog verification detail

- Verified all eight current public tables reported as RLS-enabled/no-policy are restricted to `service_role`: `anon` and `authenticated` have no SELECT or INSERT privilege. These are informational server-only patterns, not instructions to add client policies.
- The live catalog contains 11 public SECURITY DEFINER functions, but the new catalog scan found no EXECUTE grants to `PUBLIC`, `anon` or `authenticated` among them. No function grants were changed.
- Added ClamAV scanning of each generated Customer, Partner and Founder debug APK before artifact upload. This is in addition to repository-file malware scanning.


### Section W — uploaded-file scanning boundary

ClamAV currently scans tracked source files and generated Android APK artifacts in CI. Supabase Storage uploads (KYC documents, photos, audio and PDFs) are not yet malware-scanned. A separate private quarantine → server-side scan → clean-file promotion pipeline is required before those uploads can be treated as trusted. It remains pending a cost/hosting decision and Storage lifecycle design; no paid scanner, external service or production Storage behavior has been enabled.


## X — Payment, Money-Flow, and Supabase Connection Safety Scanners

**Status: Scanner source and CI wiring added on `rules-alignment-implementation` branch; validation pending. Daily monitoring instructions expanded. No live database, payment, deployment, or production change.**

1. Added `scripts/taskbuddy-payment-safety-scan.mjs` and the `npm run payment:safety:scan` command. It checks for the known Cashfree payment controls: Customer authentication/role, Founder-controlled payment switch, booking ownership, approved quote, balance-payment timing, webhook signature verification, provider amount reconciliation, random order IDs, server-side provider secret references and sandbox endpoint. It also checks Customer/Partner/Admin client source for privileged payment/service-role secret references.
2. Added `scripts/taskbuddy-payment-catalog-scan.sql`, a catalog-only check for RLS and direct anon/authenticated grants on payment and finance tables, and metadata-only payment trigger inventory. It never reads payment rows or changes RLS/grants.
3. Added `scripts/taskbuddy-connection-scan.mjs` and `npm run connection:scan`. It checks Supabase project-ref consistency, local Edge Function entrypoints, config declarations and hard-coded project endpoint candidates. Live connection status and deployed function inventory remain checks for the connected daily monitor, not this static script.
4. Extended the quality workflow to run both new static scanners and, when `SUPABASE_DB_URL` is securely configured, the payment catalog SQL check in addition to the existing database catalog scan. Scanner failures feed the existing GitHub issue alert job.
5. Expanded the existing daily TaskBuddy Database & Security Monitor to cover aggregate payment order status/purpose trends, payment/webhook/reconciliation logs, payment schema/RLS/grants, deployed function/config drift, Auth/PostgREST/Storage/Realtime connectivity evidence, and connection/pool issues. It remains strictly read-only and must not initiate payments, refunds, payouts or webhook replays.
6. Registered payment and connection scanner ownership in `docs/architecture/FEATURE_MODULE_INDEX.json`; documented coverage and limits in `docs/architecture/QUALITY_GATES.md`.

**Important limits:** Static source patterns do not prove live payment safety. Provider sandbox E2E for success/failure/pending, invalid/duplicate webhooks, amount mismatch, ownership, partial/full payment, post-completion balance, refunds and ledger/payout reconciliation remains necessary. Live checks require valid connected Supabase tools and/or the optional masked `SUPABASE_DB_URL` Actions secret. No secrets were requested or committed. Uploaded Storage malware quarantine remains a separate unimplemented pipeline. No migration, RLS/grant/Auth change, extension install, payment, payout, merge, production deploy or Admin UI redesign was performed.


## Y — Unified Scanner Control, Independent Monitoring and Business Cyber Defense

**User-confirmed requirement (14 December 2026).** Consolidate TaskBuddy's scanners under one governed system and record the following requirements in this append-only register. This section authorizes branch implementation of the scanner integration foundation; it does not authorize production deployment, live database mutations, payment execution, merge, or changes to existing business policies.

1. **Central orchestration:** Maintain one canonical scanner registry. The Master Meta-Scanner must control and orchestrate every scanner that is actually implemented, support a Run All operation, and report implemented, skipped, unavailable, failed and passed states distinctly.
2. **Admin control:** Provide the main control in the private Founder/Admin experience for Founder and explicitly authorized Admin roles only: Auto Monitoring ON/OFF, Run All, individual scanner runs, safe pause/resume, progress, history and alerts. UI must preserve the existing Admin design. Controls must be backed by server-side authorization and immutable audit events; hiding a button is not authorization.
3. **Automatic monitoring:** Use continuous lightweight health/heartbeat checks where technically appropriate, event-driven scans for relevant changes, and scheduled deep scans. Do not run expensive full scans every second. Monitoring gaps and unavailable checks must be visible, never reported as healthy.
4. **Meta-monitoring:** A separate Watchtower must monitor Meta-Scanner heartbeat, execution, coverage and alert delivery. A separate External Sentinel must monitor Watchtower and Meta-Scanner from an independent failure domain and alternate alert route. Each layer must be independently health-checked; no finite design may claim perfect detection.
5. **Fault isolation:** One scanner failure must not stop unrelated scanners. Use bounded timeouts/retries, duplicate-run protection, concurrency limits and clear partial-run reporting.
6. **Coverage and evidence:** Each finding must include app, feature/module, screen/button/API when available, exact file/function/line when available, time, severity, evidence, scanner version, run ID and retest status. Protect secrets, credentials, OTPs, payment data, KYC contents and personal data.
7. **Scanner strength:** Include static analysis, dependency/supply-chain checks, secret detection, malware checks, database catalog/security checks, payment-flow regression checks, Supabase connection/configuration checks, UI/device end-to-end tests, performance/load tests, business workflow consistency and runtime anomaly monitoring. A category remains Planned until a runnable test and evidence exist.
8. **Cyber defense:** Add layered WAF/DDoS/bot/rate-limit protections, authentication/session/API authorization checks, input validation, upload quarantine/malware scanning, tamper-resistant audit and incident response. Use provider/platform controls only after compatibility and cost review; do not claim protections are active until configured and verified.
9. **Payment safety:** Verify server-side ownership and authorization, signed webhooks, replay/idempotency protection, amount/currency reconciliation, duplicate detection, ledger consistency and payout/refund approvals. Monitoring must not initiate or replay financial actions.
10. **Speed Booster:** Measure startup, screen, API, database, memory and network baselines; identify bottlenecks; recommend optimizations; test in a non-production environment; compare before/after and rollback regressions. No unapproved production/database/payment tuning.
11. **Recovery and alerts:** Use safe restart only for isolated scanner workers, alternate alert delivery, verified backups and documented recovery tests. Do not automatically disable legitimate users or change financial/security policy based solely on an anomaly score.
12. **No guarantees:** No system can guarantee detection of every hidden defect or attack. Coverage, false positives, false negatives, unavailable dependencies and residual risks must be reported honestly.

**Implementation status:** A branch-only local Meta-Scanner and canonical registry have been added to orchestrate currently runnable local read-only scanners, with registry validation and failure isolation. A scheduled Watchtower job checks recent GitHub workflow freshness, but it runs inside the same `security.yml` workflow and is not an independent failure-domain monitor. Admin UI/server controls, an independent Watchtower, External Sentinel, true continuous scheduling, device UI automation, performance/load testing, upload quarantine, and live gateway E2E remain pending until implemented and verified. No production deployment, live DB change, merge or Admin redesign is authorized by this section.


## Z — Global Approval Governance Across All TaskBuddy Systems

**Founder approval granted (14 December 2026) for branch implementation only. Production deployment explicitly not approved.**

1. Establish one approval policy for Customer, Partner, Founder/Admin, Saarthi, booking, matching, payments, payouts, notifications, diagnostics, database, security, storage, integrations, scanners and infrastructure.
2. Before material changes, present the reason, affected modules, current/proposed behaviour, expected results and acceptance criteria, security/privacy/business risks, cost, dependencies, test plan and rollback plan.
3. Founder may approve/reject/request changes. Admin may do so only within a scope explicitly delegated by Founder; an Admin role or visible control alone is not approval authority.
4. Approval binds to an exact proposal version and scope. Material scope changes require new approval.
5. Database/data/RLS/Auth/Storage changes, financial actions, merge to main and production deployment each require separate explicit approval. Implementation approval does not imply any of these.
6. Saarthi and scanners may report and recommend, but may not auto-fix code, mutate live data/policies, initiate financial actions, merge or deploy.
7. Record proposal, approver, role, decision, time, approved scope, implementation reference and verification outcome in an auditable record.
8. Failed or incomplete verification remains Failed/Incomplete. Rollbacks must be recorded.

**Implementation boundary:** Policy contract and documentation are added on `rules-alignment-implementation`. Runtime Founder/Admin UI, server-side delegation/authorization enforcement, durable audit storage and tests are not yet implemented. Do not claim app-wide enforcement until those controls are built and verified. No live database mutation, merge or production deployment is authorized.


## AA — Scanner Coordination, Isolation and Run Governance

**Founder instruction confirmed (14 December 2026):** Continue preparing the TaskBuddy scanner system and record every newly approved scanner, algorithm and implementation decision in this append-only Rule Register. Preserve baseline Rules 1–201; do not silently promote pending rules.

1. The canonical Scanner Registry is the source of truth for scanner identity, status, entrypoint, run mode, dependencies and resource groups.
2. Before execution, validate unique IDs, safe repository paths, supported commands, dependencies and dependency cycles. Reject an invalid plan before any scanner starts.
3. Build a deterministic dependency-aware execution order. A dependent scanner may run only after all required dependencies pass.
4. Prevent duplicate overlapping Master Scanner runs with an exclusive run lock. A live lock must not be removed; stale locks may be reclaimed only after confirming the owning process is no longer alive.
5. In the initial safe coordinator release, execute scanners sequentially to prevent resource contention. Preserve resource-group metadata and lock checks for future controlled parallelism.
6. A failed scanner must not stop unrelated scanners. A dependent scanner is marked SKIPPED with the failed dependency identified.
7. Apply bounded per-scanner timeouts. Do not automatically retry a genuine code/security finding; infrastructure retry behavior must be bounded and separately auditable.
8. Generate one machine-readable report with run ID, scanner ID, status, duration, exit code/reason, external/CI count and not-available count. Also publish a concise CI summary.
9. Distinguish PASS, FAIL, SKIPPED, EXTERNAL and NOT_AVAILABLE. A planned or external scanner must never be counted as locally executed.
10. Scanner execution is read-only: no source auto-fix, live database/RLS/Auth/Storage mutation, payment/refund/payout, merge or deployment.
11. Findings from all scanners will be consolidated for the planned one-time Full App Scan; remediation will be reviewed by module and retested after the scan. No automatic remediation.
12. UI/device E2E, performance/load, upload malware quarantine, independent External Sentinel, Speed Booster, live payment-provider E2E and Founder/Admin scanner controls remain Planned until implemented and verified.

**Implementation status:** A branch-only coordinator module, dependency planner, exclusive run lock, sequential resource-safe execution, fault isolation, bounded timeout, JSON report and coordinator unit tests have been added. The Master Meta-Scanner now delegates to this coordinator. CI verification is pending. This does not mean every planned scanner is ready. No production deployment, PR merge, live DB change, payment action or Admin UI redesign is authorized.


## AB — Live Database Scan Findings and Safe Escalation

**Verification record (14 December 2026):** The latest branch-head extended quality workflow successfully ran the local coordinator tests, dry-run plan, all registered local read-only scanners, and Customer/Partner/Founder web builds. The separate read-only live database catalog scan connected successfully and reported the following findings; the payment catalog step correctly failed closed with exit code 3:

1. The catalog scan reported direct `anon`/`authenticated` table privileges on `public.bookings` and `public.taskbuddy_payment_orders` as CRITICAL payment-data exposure findings. This is a review alert, not proof by itself that sensitive rows are readable; effective RLS policies, grants, views, functions and actual access paths must be assessed together.
2. The scan reported eight RLS-enabled tables with no policies as INFO, including OTP challenge, admin bootstrap allowlist, business profile/expenses and rate-limit tables. These may intentionally be service-role-only; verify grants and server-side access before deciding whether any policy is needed.
3. The payment scan also listed RLS-enabled payment/finance tables, including `taskbuddy_finance_ledger` and `taskbuddy_founder_approvals`, for policy/ownership review.
4. Do not revoke grants, alter RLS, change database objects or apply a migration automatically. Prepare a read-only privilege/policy evidence review and a proposed least-privilege remediation plan for Founder approval before any live change.
5. A failing critical security scan is an intentional safety gate and must remain visible; do not suppress or downgrade the finding merely to make CI green.

**Verification status:** The coordinator/local scanners and three other workflow jobs passed. The extended quality workflow remains FAILED because the live payment catalog scan raised the critical direct-grant finding. Security checks and public-table privilege hardening validation passed. Android APK workflow was still queued at the time of this record. No production DB changes were made.


## AC — Payment Catalog Scanner: RLS-Aware Grant Assessment

**Scanner refinement (14 December 2026):**

1. A direct `anon` or `authenticated` SQL table grant is not, by itself, proof that protected rows are exposed when Row Level Security is enabled. The scanner must assess RLS state and expose applicable policy metadata before classifying the finding.
2. A payment/finance table with RLS disabled remains CRITICAL and must fail the safety gate.
3. Direct client grants on an RLS-enabled payment/finance table remain visible as WARNING pending review of policy roles, commands, `USING` and `WITH CHECK` expressions, plus effective ownership and API access paths. Do not call this a confirmed data leak based on the grant alone.
4. The scanner must print policy metadata for the payment orders, finance ledger and bookings tables. This is catalog-only; no payment or customer rows are read.
5. This classification change is not a permission change. Do not revoke grants, alter policies or run migrations as part of the scan. Any actual database remediation requires a separate evidence-backed proposal and explicit Founder approval.

**Verification boundary:** The previous workflow's direct-grant Critical finding is reclassified for investigation only after the scanner update is committed and CI verifies the new SQL. This amendment does not certify that current RLS policies are correct or that payment data is safe.


## AD — Global Approval Engine: Existing Database Readiness Assessment

**Read-only assessment (14 December 2026):** The live database already contains `public.taskbuddy_founder_approvals`, but its current structure is only a basic request/decision record. Observed fields include action key, title/details, target type/id, proposed payload, status, requester, decider, decision note and timestamps. It does not currently expose dedicated enforced fields for proposal version/hash, approved scope, approver role, expiry/revocation, implementation commit or verification outcome.

1. Current RLS policies permit the `admin` app role to insert, select and update approval rows. The current policy does not implement per-proposal scope-bound Admin delegation or immutable decision history.
2. The existing `taskbuddy_admin_memberships` table provides department membership and permissions, but its current permission model is not yet a proposal-specific approval delegation record.
3. The existing `admin_audit_log` is available, but the approval workflow must write a complete, tamper-resistant decision/execution trail server-side; browser-side audit inserts are not sufficient.
4. Do not label the Global Approval Engine as active. Do not allow a browser client to approve or execute a material change merely because the current row policy permits an Admin update.
5. Runtime implementation requires a reviewed migration that narrows direct client mutation, adds exact proposal-version/scope/delegation/lifecycle enforcement and audit guarantees, plus a server-side Edge Function and Founder/Admin UI integration. Build and test that migration on a development database before any live application.
6. This read-only assessment did not modify the live schema or data. No approval rows were created or changed.

**Status:** Approval Governance policy documentation is present; runtime engine remains Planned/Incomplete. The branch-only implementation must not be called complete until server-side authorization, proposal binding, decision lifecycle, audit persistence and negative authorization tests all pass.


## AE — Error & Gap Register: Permanent Tracking and Resolution Evidence

1. Maintain `docs/ERROR_GAP_REGISTER.md` as the detailed operational register for every confirmed error, security finding, missing capability, blocked dependency and verification gap across Customer, Partner, Founder/Admin, Saarthi, scanners, approval governance, database/security, Android packaging and production readiness.
2. Every item receives a permanent unique GAP ID. Never reuse an ID after closure. Preserve prior evidence and resolution history.
3. Each record must include type, severity, affected module, evidence/source and timestamp or commit/workflow context, observed impact, facts versus hypotheses, required correction, acceptance tests, dependencies/approval gates and current status.
4. Status vocabulary is controlled: Open, In progress, Blocked, Pending verification, Resolved. A code change alone does not qualify as Resolved; required acceptance tests and relevant regression scans must pass.
5. Severity vocabulary is controlled: Critical, High, Medium, Low. Security severity must distinguish confirmed exposure from an unverified warning or investigation.
6. Every newly discovered issue must be recorded in the Gap Register and cross-referenced in the Master Rule Register when it creates or changes a governance requirement.
7. Scanners and Saarthi may classify and recommend but may not automatically remediate, change grants/RLS, modify live data, perform financial actions, merge or deploy.
8. The Gap Register itself must be checked by an automated integrity scanner for duplicate IDs, missing required metadata, invalid statuses/severities and broken required structure. A failed integrity check must fail CI.
9. Keep confirmed passing checks separate from open gaps. Do not describe an item as fixed, secure, complete or deployed without supporting verification evidence.
10. Branch-only implementation remains the boundary. Live database changes, security policy changes, financial actions, merge and production deployment each require separate explicit approval.

**Initial register:** GAP-001 through GAP-015 are recorded in `docs/ERROR_GAP_REGISTER.md`. The added findings include duplicate Supabase migration version identifiers, undeclared Edge Function JWT configuration, and the Gap Register validator's own format compatibility defect.

**Status:** Detailed register and automated integrity scanner are implemented on the branch. Unit tests and CI execution are pending verification. No item is considered resolved merely because it has been documented.

## AF — Admin Scanner Control, Delegation and Safe Execution

1. The Master Scanner System must be accessible from the existing Founder/Admin workspace without redesigning the Admin application.
2. Founder/Super Admin may view and operate all approved scanner controls. Department Admin access is not automatic: the Founder must assign the dedicated `scanner_operations` department, which grants `scanners.read` and `scanners.control`.
3. Every backend request must independently verify the Supabase JWT, active Admin status and required permission. Client-side hidden buttons or UI state are not authorization controls.
4. Admin controls may request Run All, run an allow-listed individual scanner workflow, refresh status/history and cancel an active scanner workflow. The backend must reject arbitrary workflow names, branches and run IDs outside the approved TaskBuddy scanner workflows.
5. Run All must report the quality, security and Android workflow results distinctly. CI/external scans must never be reported as local scans; planned scanners must remain Not Available until implemented and verified.
6. Auto-Monitoring settings, pause/resume, per-scanner progress, durable control audit and independent External Sentinel must be separately implemented and tested. Do not display these as operational before they work.
7. Scanner execution is read-only. Scanners may detect, record and report errors/gaps; they must not auto-fix code, mutate live database/RLS/Auth/Storage, execute payments, merge branches or deploy production.
8. The GitHub Actions credential must remain in Supabase Edge Function secrets and must never be sent to browser clients. Manual dispatch is restricted to the approved implementation branch until a separate production-control approval exists.
9. Branch code is not runtime activation. The Scanner Control Center is not operational until the JWT-protected Edge Function is deployed, the least-privilege GitHub Actions secret is configured and positive/negative authorization plus workflow tests pass.

**Status:** Admin Scanner Control Center UI and Edge Function source have been added on the implementation branch. Runtime activation, persistent monitoring controls, durable audit and full coverage remain pending. No production deployment has been performed.


## AG — Historical Rule 186, Rules 195–202 and Partner Recruitment/Service Scope Clarifications

This section preserves later user-approved historical decisions that were not fully represented in the 14 December baseline PDF. It does not renumber the 268 baseline clauses.

### Rule 186 — Partner Training Question Generation

**Status: Confirmed (14 December 2026).**

- Do not classify training questions as Easy/Medium/Hard.
- Include only genuine, necessary, work-related questions directly tied to the specific training chapter, applicable service and approved TaskBuddy rules.
- Scenario questions are permitted only when they reflect situations a Partner may actually face and are necessary to test correct work or safety.
- No artificial difficulty tiers or unnecessary questions may be added merely to make a quiz harder.
- Training content must not be fabricated; videos/questions require approved source material.

### Rules 195–200 — recovered historical summary

- **Rule 195 — Customer-owned vehicle Driving Service (Final):** Customer supplies the vehicle; Partner supplies driving service. Approved pricing modes include hourly, half-day, full-day and extended-hour pricing.
- **Rule 196 — Customer & Partner Driver Service Preferences (Final):** Customer selects a two-wheeler or four-wheeler driver; only Partners with the matching valid, verified driving licence may receive the request.
- **Rule 197:** Status Unreconciled; AI-first training-content direction is a user constraint, but the full revised wording and exact historical Rule ID mapping lack explicit user confirmation. See AK. Do not promote to Final or implement unapproved details.
- **Rule 198 — Historical ID mapping Unreconciled:** the active-booking Customer–Partner live-location-sharing requirement is confirmed separately, but a legacy Section P record also assigns Rule 198 to Public Partner Search. Preserve both candidates and do not renumber or collapse them until the original source is reconciled. Separate Partner Duty-ON continuous Admin tracking remains Proposed, not Final.
- **Rule 199 — Home Shifting (Final):** Customer arranges/pays truck/tempo; AI assesses workload factors; multiple Partners may be used; item inventory/verification and unloading/room placement; Customer approves scope/price changes; fixed workload payout and no hidden fees. Home Shifting does not require Partner bike ownership.
- **Rule 200 — Partner booking notification service label (Final):** Partner notification must prominently display the exact service category.
- **Rule 201 — Partner Recruitment Rule 201:** Confirmed with clarification on 14 December 2026 in the current user memory record; exact complete wording is not recoverable in this source snapshot. Do not invent its recruitment filters, thresholds or eligibility rules. The user separately directed that granular Partner recruitment quality filters be deferred while the high-level Rules Book is consolidated.
- **Rule 202:** Proposed/Pending; do not promote to Final.

### Separate service-scope correction

Furniture Assembly/Installation remains **Future/Inactive**. This is a service-scope decision and must not be incorrectly assigned to historical Rule 201.

### Pickup & Drop vehicle eligibility correction

A later assistant-generated note incorrectly claimed that a bike/two-wheeler was essential and that a cycle alone was ineligible. The user did not approve that restriction. The authoritative user decision is: Cycle and Two-Wheeler are both accepted for initial Pickup & Drop; Three-/Four-Wheelers are excluded. The 12 December clarification adds RC verification only for a Two-Wheeler; a Cycle does not require RC. See AH for the confirmed correction.

### Governance boundary

Rule 201's status is preserved, but detailed wording is missing. Rule 202 remains pending. Do not add detailed Partner recruitment filters until the user resumes that discussion. No live DB, production, payment or deployment changes are authorized by this documentation entry.


## AH — Pickup & Drop Vehicle Eligibility: authoritative correction
**Status: Confirmed. This section supersedes the incorrect cycle-exclusion sentence in AG and any traceability statement that says a cycle alone is ineligible.**

- On 5 December 2026, the user explicitly approved Cycle and Two-Wheeler for Pickup & Drop and excluded Three-/Four-Wheelers from the initial launch.
- On 12 December 2026, the user accepted RC verification as the only additional vehicle-verification requirement.
- A Cycle Partner does not require vehicle RC.
- A Two-Wheeler Partner requires verified RC.
- Three-/Four-Wheelers are not eligible for initial Pickup & Drop.
- This restriction is specific to Pickup & Drop. Home Shifting does not require bike ownership and unrelated services must retain their own service-specific eligibility.
- The live database offer-acceptance trigger currently matches this rule: it accepts `cycle` or `two_wheeler`, requires verified RC only for `two_wheeler`, and does not apply the restriction to Home Shifting.
- No live database change is required for this rule. Correct the Rule Book/traceability wording and retain regression coverage.

## AI — Partner KYC mandatory status and verified profile source of truth
**Status: Confirmed by the user's later Partner KYC/profile clarification.**

- Partner KYC is mandatory before Partner activation and work eligibility.
- KYC-verified legal name, date of birth and address are the source of truth for the Partner's original/legal identity and address.
- These verified fields must auto-fill the Partner profile and must not be editable by the Partner.
- Customer KYC is not required.
- Do not infer or add other universal KYC fields or document types beyond separately approved requirements.
- Preserve the service-specific distinctions already approved: Aadhaar is used only for address verification; Driving Licence is required only where the selected service requires it; vehicle RC is required for a two-wheeler performing Pickup & Drop; a cycle does not require RC.
- A disabled/unconfigured KYC provider must not silently turn mandatory KYC into optional manual activation. Until an approved verification path is available and verified, Partner activation/work eligibility must remain blocked.
- This clarification supersedes any older statement that overall Partner KYC is merely Pending. Exact additional document types, provider behavior and reverification parameters remain Pending unless separately approved.

## AJ — Customer/Partner authentication mode: approval provenance unresolved
**Status: Unreconciled; no new authentication rule is approved by this entry.**

- Historical branch implementation used OTP-only behavior, but that behavior was never approved and is non-compliant. PR #26 branch now collects user-chosen signup passwords and restores email/mobile + password login; the OTP login/password-rotation path has been removed. Current CI and real Auth/session E2E remain pending.
- The user's previously recorded preference is email/password plus mobile OTP for Customer and Partner, with Google sign-in excluded.
- The accessible source snapshot does not establish an approval that superseded the earlier preference. Customer/Partner app code currently omits user-entered passwords at signup and uses OTP-only login; the OTP handler rotates the Auth password to a generated temporary credential. This is a confirmed implementation gap, not a rule change.
- Do not silently promote OTP-only to Final. The corrected branch follows the verified baseline; keep GAP-062 open until CI and Auth/session E2E pass.
- Keep the auth mode Unreconciled until authoritative approval provenance is recovered. No production auth deployment or merge is authorized by this entry.


## AK — Rule 197 AI-first Training Content: status and provenance reconciliation
**Status: Unreconciled. The AI-first direction is a user constraint; the complete revised Rule 197 wording is not confirmed.**

- On 14 December 2026, the user stated that Partner training content should be handled through AI and should not depend on real Partners/people being available to produce the training material.
- Preserve this AI-first direction as a user constraint for the future training-content module.
- The detailed revised wording covering AI scripts, voice-over, avatars/characters, realistic correct/incorrect demonstrations, bilingual content and mandatory independent validation was proposed by the assistant. Retrieved conversation evidence does not show explicit user confirmation of that complete specification.
- Do not mark the complete Rule 197 wording as Confirmed or Final until its approval provenance and historical Rule ID mapping are reconciled.
- Rule 186 remains separately Confirmed: training questions must be genuine, necessary, work-related and tied to the specific chapter, applicable service and approved TaskBuddy rules; no Easy/Medium/Hard tiers.
- Rule 197 and Rule 186 are distinct. Rule 186 governs question quality; Rule 197 concerns AI-first training-content production.
- No training content/module should be represented as implemented or complete. Mandatory Partner training eligibility remains a separate implementation gate.


