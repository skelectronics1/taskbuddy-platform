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
| Registration & Account Creation Rule 1 | Signup requires verified mobile OTP, name, DOB and password before permanent account creation. | **Passwordless amendment:** Customer account creation requires verified mobile OTP and required profile details; no user-entered password or confirm-password field. Any credential required internally by Supabase is generated and managed server-side and is never a user login method. | Customer UI + account Edge Function changed in branch. OTP flow end-to-end pending. |
| Registration & Account Creation Rule 2 | Email + Password and Mobile OTP login/signup; no Google sign-in. | **Passwordless OTP-only amendment:** Customer login is mobile number + OTP only. No password login and no Google sign-in. Legacy Customer Forgot Password / Reset Password UI, handlers and PASSWORD_RECOVERY callback route were removed from both source and www copies so the obsolete password path cannot contradict OTP-only login. | UI + Edge Function changed in branch; legacy recovery route removed; OTP/session E2E pending. |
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
| Partner Signup/Login (additional rule; baseline did not specify OTP-only login) | No complete passwordless Partner login rule in baseline. | Partner signup and subsequent login use mobile OTP. No password-based Partner login. Email verification alone must not block Partner Dashboard access. The obsolete Forgot Password/Reset Password route and the Password & Security password-change panel were removed from both source and www copies. | Partner UI + OTP Edge Function changed in branch; legacy password routes removed; E2E pending. |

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

**Additional auth reconciliation correction:** The Partner UI had legacy Forgot Password/Reset Password routes and a Password & Security password-change panel. The panel called `verify_password_change`, but the Edge Function did not implement a distinct password-change purpose; the action could otherwise fall through into the signup branch after OTP verification. The UI routes and handlers have now been removed from both source and www copies, and the Edge Function allowlist now rejects `verify_password_change` as unsupported before any challenge processing. This is a fail-closed correction; do not treat password change as an available Partner feature. Partner signup/login remain mobile OTP-only. Full SMS-provider and session E2E tests remain pending.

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
