# TaskBuddy Product Experience & Rule-to-Screen Acceptance Matrix

Version: 1.0 | Date: 2026-12-27
Status: Implementation baseline — confirmed rules only; runtime acceptance tracked separately.

## Authority and conflict handling
- Latest Founder-confirmed business rule supersedes older conflicting notes.
- Do not invent thresholds, prices, reward amounts, eligibility conditions or expiry periods where no confirmed value exists. Keep these configurable or Pending.
- A UI control is not complete unless it invokes the authorized backend action, handles failure and reflects persisted state.
- No production schema/data/Auth/Storage/Edge Function mutation, live money movement, production switch activation, production deployment or APK distribution is authorized by this document.
- Status vocabulary: CONFIRMED = approved rule; IMPLEMENTED = code evidence; VERIFIED = automated/runtime acceptance evidence; PENDING = not proven; BLOCKED = dependency/safety gate unresolved.

## Customer app — discovery and booking
1. Home: service categories, search, offers, eligible promotions, popular/recent services, booking history and support.
2. Service detail: description, scope, inclusions/exclusions, applicable pricing and service-specific requirements.
3. Booking details: customer-selected service address/map pin and schedule. Booking may be for another person or another location; recipient name/mobile and selected destination are stored in the booking-scoped snapshot and shown to the assigned Partner only after assignment. Selected destination is distinct from device GPS.
4. Fare review: show base fare, approved fare changes, discounts, taxes/fees where applicable, advance due, balance due and final payable amount before confirmation.
5. Fare revisions: maximum five fare increases per booking. Each revision is auditable and customer-visible; never silently change confirmed amount.
6. Confirmation: create one authoritative booking record and show booking reference, payment state and next step.
7. Matching: show matching/assignment state; do not imply partner assigned until backend confirmation.
8. Active booking: partner identity and permitted contact actions, status, map/ETA only when reliable location/route data exists, manual fallback and support.
9. Completion: require configured completion verification after prior required stage verification; show final bill, payment ledger, invoice/receipt, rating and support.
10. History: separate pending, active, completed and cancelled bookings with status timeline and transaction references.

## Booking state and OTP invariants
- Partner offer timeout is 10 seconds by default in the current dispatch source; the Partner UI shows a live countdown and disables expired actions. Admin-configurable timeout remains pending until a reviewed database setting and Founder/Admin control are implemented. No-response is distinct from explicit rejection.
- First booking-stage OTP is issued only after partner accepts the offer.
- Next required verification stage must not be issued until prior stage is verified.
- Completion OTP is issued only after the first required verification succeeds.
- OTP has no short countdown timer. It becomes invalid only according to confirmed stage lifecycle (used, booking cancelled or booking completed); backend expiry implementation must preserve this rule.
- Arrival verification is required only for service types configured to require it; do not add universal arrival OTP without confirmation.
- OTP values must never appear in logs, analytics, notifications, screenshots or support transcripts.
- Cancellation, timeout, rejection, reassignment, duplicate requests and retries must be idempotent and auditable.

## Partner app — field operations
- Availability and service eligibility reflect server-authoritative partner status.
- New offer card shows service, pickup/destination context, distance only when calculated, expected earning/price context and response timer.
- Accept and Reject are explicit actions. No-response is separately recorded after configurable 10-second timeout.
- Pickup & Drop requires eligible two-wheeler. Home Shifting does not require a bike. Partner training must be complete before activation where required.
- Accepted jobs expose relevant navigation, customer contact, arrival, work-progress, verification and completion actions.
- Do not claim live tracking or ETA if location permission, GPS, network or route calculation is unavailable. Provide manual address and external navigation fallback when TaskBuddy maps fail; app remains primary experience.
- Partner earnings payout is online only. Show earned, pending, paid and adjustment ledger entries distinctly.
- Cash collection is tracked through a separate cash-credit limit, not deducted from partner earnings.
- Initial cash-credit limit is ₹1,500. Eligible Razorpay refill restores available limit and may reactivate a limit-blocked partner according to server rules.
- Automatic limit increases may consider work volume, continuity, workflow/status trends, reliability, complaints, dues and refill history. Founder/Admin can manually increase/decrease with reason and audit.
- Partner cash history shows customer/time context; online transactions remain separately visible.

## Payments, wallet and refunds
- Normal service payment: 50% advance and 50% on completion.
- Gift Service payment: 100% upfront.
- Razorpay is the approved gateway direction. UPI, cards, netbanking and wallet options are shown only when enabled and available.
- Wallet is optional, service-only, non-withdrawable; customer explicitly chooses it. Partial wallet + gateway payment is supported when configured.
- Refunds go to wallet under the confirmed rule; every refund links to original booking/payment and is visible in ledger.
- Every order/payment/refund/payout/invoice has an auditable transaction record. Admin dashboard reconciles gateway references and internal ledger state.
- Never show payment success based only on client callback; require verified server/webhook state.
- Cash-credit refill is a distinct partner liability/limit transaction, not partner earnings.

## Offers, campaigns and profit protection
- Offer/coupon/campaign controls include activation, eligible services/audiences, minimum booking, validity, usage limits and discount type/value only where supported by confirmed configuration.
- Customer sees eligibility, discount, expiry/conditions and final payable amount before booking confirmation.
- Reject expired, duplicate, ineligible or exhausted coupons server-side.
- All campaigns, coupons, bonuses and referral rewards require profit validation; no loss-making promotion is auto-launched.
- Founder approval is required for financial policy and sensitive campaign controls. Unspecified offer amounts and thresholds remain configurable/Pending.

## Rewards, membership and referrals
- Reward points accrue only for eligible completed bookings, not merely spending or placing a booking.
- Reward points expire after 15 days.
- Membership qualification uses rolling 12-month completed-booking count. Exact tier thresholds/benefits must use already-approved configured values; do not invent missing values.
- Redemption must preserve at least ₹2 TaskBuddy profit.
- Referral reward triggers only after referred customer completes first qualifying booking.
- Total referral pool is 1% of actual TaskBuddy net profit, split 0.5% to referrer and 0.5% to referred customer.
- Referral calculation uses actual net profit, not gross order value, and is auditable.

## Leaderboards
- Partner leaderboards are Local, City and State.
- Local and City are live rankings/visibility.
- Monthly reward eligibility is limited to State leaderboard Top 3.
- Reward amount/type/timing comes from Founder-approved configuration; do not invent amounts.
- Ranking inputs, eligibility, anti-abuse decisions, reward calculation and payout are auditable.

## Ratings, complaints and support
- Customer and Partner ratings use a 1–5 scale.
- Individual ratings remain private; show only permitted aggregate information.
- Complaint/support escalation has an owner, status, timestamps, evidence references and resolution outcome.
- SAARTHI is optional, TaskBuddy-domain-only and read-only. It may read only role-appropriate data; it must not mutate bookings, payments, profiles or policy. Sensitive actions require authorized Admin/Founder approval.

## Founder/Admin command center
- Modules: live bookings/operations, customers, partners/KYC/training, matching/timeouts, services/pricing, offers/campaigns, rewards/membership/referrals, Local/City/State leaderboards, payments/refunds/wallet, partner payouts, cash-credit limits, ratings/complaints/support, notifications, security/health and audit logs.
- Provide instant ON/OFF controls where underlying feature flag exists. A toggle updates only its own state and does not reload the whole page/module.
- Feedback is concise SUCCESS or FAILED; never expose raw Supabase/provider implementation errors to routine operators. Detailed diagnostics belong in authorized logs.
- Founder approval and audit are required for money/refund, suspension, KYC and policy-sensitive actions.
- Role-based authorization is enforced server-side; hiding a button is not authorization.

## Navigation, motion and accessibility
- Customer: marketplace discovery and booking-first visual hierarchy.
- Partner: map/active-job-first field-operations hierarchy.
- Founder/Admin: private operations command-center hierarchy.
- Keep TaskBuddy brand consistent while preserving role-specific information architecture.
- Fixed bottom navigation for primary mobile destinations, working nested back navigation, safe-area/keyboard handling, readable text and no horizontal clipping.
- Use subtle 3D depth, transitions and micro-interactions; respect reduced-motion settings and avoid motion that hides critical state.
- Every displayed button, switch, tab, card action and notification performs its advertised action; no decorative/inert controls.

## Release acceptance checklist
### Customer
- [ ] Email + password sign-in works for existing Customer accounts; secure signup/onboarding phone verification works where configured.
- [ ] Customer profile fields persist correctly; email verification may be completed later. Old+new phone OTP required for number change.
- [ ] Service discovery → address/date → fare review → payment → booking confirmation.
- [ ] Other-person/other-address booking preserves selected destination independent of device GPS.
- [ ] Matching, 10-second partner offer outcome, reassignment and customer updates.
- [ ] Stage OTP sequencing, no short countdown, cancellation/used/completed invalidation.
- [ ] Active booking map/manual fallback, completion, invoice, rating, cancellation and support.
- [ ] Coupon eligibility, discount calculation and profit protection.

### Partner
- [ ] Email + password sign-in works for existing Partner accounts; secure signup/onboarding phone verification works where configured.
- [ ] Old+new phone OTP required for mobile-number change; required KYC/training activation gate.
- [ ] Service eligibility including Pickup & Drop two-wheeler rule and Home Shifting exception.
- [ ] Offer accept/reject/no-response and timeout.
- [ ] Active job navigation, permission denial/manual fallback, stage verification and completion.
- [ ] Earnings ledger, online payout, separate cash-credit limit, refill/reactivation and history.

### Finance and growth
- [ ] 50/50 normal service payment and 100% Gift Service upfront.
- [ ] Razorpay server/webhook verification, duplicate callback idempotency and reconciliation.
- [ ] Optional partial wallet payment, wallet-only service restriction and wallet refund.
- [ ] Rewards expiry, rolling membership calculation, ₹2 profit floor and referral net-profit split.
- [ ] Local/City/State rankings and State monthly Top 3 reward calculation.
- [ ] Offers/campaign profit validation and Founder approval.

### Founder/Admin and platform
- [ ] Role-based server authorization, audit and Founder approvals.
- [ ] Feature switches update independently with SUCCESS/FAILED feedback.
- [ ] Support escalation, private rating aggregates and role-limited read-only SAARTHI.
- [ ] Android physical-device tests for all three apps: launch, back, resume, keyboard, safe area, permissions, map and no clipping.
- [ ] Two-account Customer↔Partner authenticated booking E2E.
- [ ] Security/RLS review, payment webhook tests, signed release builds and production release approval.
- [ ] Cloudflare Admin Access default-deny and public/private deployment boundaries verified.

## Current implementation evidence (2026-12-27)
- Branch design/taskbuddy-three-app-experience-20261227 contains first role-specific CSS theme layer for maintained app sources and www mirrors; it is not a complete screen redesign.
- Customer booking-for-someone-else flow stores a recipient snapshot; Customer history shows the recipient, and assigned Partner sees recipient contact only after assignment. Pending Partner offer payload omits recipient contact.
- New dispatch offers use a 10-second default; Partner UI countdown disables expired actions; timed-out offers are recorded as expired/no-response separately from rejection. Admin-configurable timeout remains pending until schema and Founder control are added.
- PR #56 is Draft/Open and must not be merged as a complete product release.
- Workflow run 52114556343: TaskBuddy Doctor PASS; Customer, Partner and Founder/Admin debug APK jobs SUCCESS. This run is for code head `244b0b1d0320a919f3d0fecb8f81b6c21d9bee08`; subsequent commits changed documentation only. This run is for code head `244b0b1d0320a919f3d0fecb8f81b6c21d9bee08`; subsequent commits changed documentation only.
- APK build success is not emulator/device acceptance or booking-flow E2E acceptance.
- All unchecked acceptance items remain PENDING until backed by test evidence.


## Authentication decision correction (Founder-confirmed 2026-12-27)
- Customer and Partner account sign-in uses email + password. Keep the existing email/password login; it is intentional and is not a defect.
- Signup may still require mobile OTP verification as an onboarding/phone-verification step where configured. Do not convert account sign-in to OTP-only and do not remove password login.
- Mobile-number change continues to require verification of both old and new numbers before the profile is updated.

## Coins, rewards, offers and leaderboard experience specification
### Customer-facing 3D experience
- Add a Rewards & Membership destination reachable from Customer home and primary navigation.
- The hero card displays the server-sourced available coin balance, pending coins, expiring-soon coins and membership tier. Never use hard-coded/demo balances.
- A coin activity ledger lists earned, redeemed, expired, reversed and adjusted entries with booking/reference, timestamp, status and expiry where applicable.
- A rewards catalogue shows only currently eligible redemption choices. Before redemption, show required coins, discount/value, revised payable amount and the resulting TaskBuddy profit-floor validation. Redemption must be rejected server-side if it would leave less than ₹2 TaskBuddy profit.
- Offers surface on Home and at booking fare review. Each offer card shows title, eligibility, applicable service, validity, usage constraints, discount and final payable amount. Hide or label unavailable/ineligible offers clearly; never imply a discount before server validation.
- Membership screen shows Silver/Gold/Platinum tier, rolling 12-month completed-booking progress, current benefits and next-tier progress. Tier thresholds/benefits must come from Founder-approved configuration; do not invent them.
- Referral screen shows the user's referral code/link, referred-user qualification state and earned/pending referral ledger. Trigger only after the referred customer's first qualifying completed booking; calculate 1% of actual TaskBuddy net profit, split 0.5%/0.5% between referrer and referred customer.
### Partner-facing 3D experience
- Add a Partner Growth destination reachable from Partner home/navigation.
- Show Local, City and State leaderboard tabs, current rank, eligible completed-work score/metric, rank movement and period. Ranking metric and tie-breakers must be Founder-approved configuration and displayed transparently.
- Local and City rankings are live visibility only. Monthly monetary reward eligibility is State leaderboard Top 3 only.
- Show current month, qualification status, verified completed-work count/score and a reward panel. Reward amount/type/payout timing must come from Founder-approved configuration; never invent a prize.
- Partner coins/bonuses, if enabled, must be separately labelled from earnings and cash-credit liability. Do not silently convert coins to cash or deduct them from partner earnings. No partner coin conversion is active unless separately approved.
### Offers and campaigns — shared invariants
- Admin creates draft campaigns; configures audience, service/category, geography, schedule, budget, minimum booking, discount type/value, per-user/global usage limits, stacking, funding source and exclusions.
- Server validates eligibility, expiry, usage cap, budget and profit floor at quote and again atomically at booking/payment. Client display is informational only.
- Customer sees the exact discount and final payable amount before confirmation. Expired, duplicate, exhausted or ineligible codes are rejected with a clear reason.
- Campaigns, coupons, referral rewards and Partner incentives are separate ledgers/cost centres. No stacking unless explicitly enabled in the campaign configuration.
- Founder approval is required before activation of any financially material campaign, bonus, reward liability or policy change. Pause/stop must prevent new redemptions without corrupting already accepted bookings.
### 3D visual and interaction acceptance
- Customer and Partner get distinct role-specific premium 3D-style visual systems: layered glass cards, depth/shadow, subtle parallax/tilt on pointer-capable devices, coin/reward reveal animation, progress rings, podium/rank surfaces and polished empty/loading/error states.
- On touch devices use lightweight press/tilt feedback; avoid requiring hover. Respect reduced-motion settings, battery/performance constraints and accessibility. Never animate or visually imply a coin, discount, rank, booking or payout that the backend has not confirmed.
- Keep balances, rank, expiry, offer eligibility and payout state readable and accessible; no clipped text or horizontal overflow. Every CTA must invoke a real authorized backend action.
### Backend and release status
- These are approved product/display rules and implementation requirements, not evidence that the features are already live. Coins/rewards, promotions, membership, referral and leaderboard require authoritative server-side ledgers/calculations, Founder/Admin controls, RLS/role checks, idempotency and automated tests before release.
- Status remains PENDING until schema/functions/UI are implemented and verified end-to-end. No production DB mutation, live campaign, money movement, deployment or merge is authorized by this documentation update.

## 27 December 2026 — owner-confirmed experience acceptance addendum

- The approved visual direction is **Premium Hybrid 3D** across Customer, Partner and Founder/Admin. 3D loading/waiting states and branded offline/network-recovery states are included.
- Customer Home must be large-map-first. Customer Light Mode and Dark Mode are both required. Overall Customer visual quality is premium.
- The user explicitly required design discussion before further visual coding. Exact palette, final component tokens and detailed screen composition remain design-review items; do not infer them from an assistant proposal or an unreviewed CSS theme.
- Event sounds and haptics were proposed but are not confirmed; keep Pending.
- Founder Admin Feature Switch behavior: update only the selected switch immediately; no background/global refresh; do not rerender unrelated switches; show only SUCCESS or FAILED as the final action result.
- Existing PR #56 role-specific theme CSS and 3D-styled Rules & Examples guide are branch implementations, not proof of final visual acceptance or runtime verification. Preserve source/www parity and reduced-motion support while completing review.
- Confirmed delivery boundary: Customer Android and public Customer Website share the canonical Customer source; Partner remains Android-only with no public Partner website; Founder/Admin remains a private Android app and private Admin Website. No duplicate Customer web-app implementation.
