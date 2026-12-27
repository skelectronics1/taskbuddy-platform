# TaskBuddy Customer & Partner Rules Guide
Version: 1.0 | 2026-12-27
Status: In-app guide specification and illustrative examples

## How to read this guide
- CONFIRMED means the business rule has been approved.
- IMPLEMENTED means code exists; VERIFIED means an automated or runtime test proves it.
- PENDING means implementation, configuration, or acceptance testing is still required.
- All numeric examples below are illustrative unless the rule explicitly fixes the number. Never present an illustrative value as a live offer, coin balance, reward, payout, ranking or entitlement.
- The in-app guide is explanatory. It does not itself prove that a backend feature is live.

## Customer rules and examples

### Account and profile
- Sign in with email + password. Keep password login enabled.
- Signup/onboarding may use mobile OTP verification. Changing a registered mobile number requires verification of both old and new numbers.
- Customer profile captures the approved profile fields; email verification may be completed later.
- Example: Customer signs in with their email and password; OTP is requested only for a configured phone-verification step, not every sign-in.

### Discovery, booking and location
- Select service, provide full work scope, service destination and schedule; review estimate and final fare before confirming.
- Customer may book for themselves or someone else, and may choose a service destination different from device GPS.
- Recipient contact is booking-scoped and shown to the assigned Partner only after assignment.
- Example: Customer in Patna books cleaning for a family member at another address. The selected destination—not the Customer's GPS—is the job address.
- Matching is deterministic/server-authoritative. Never show a Partner as assigned before backend confirmation.

### Fare and scope changes
- Scope increase requires Partner's reason and Customer approval. Extra time and price must be approved before work proceeds.
- Maximum five fare increases per booking. Each revision is auditable and Customer-visible.
- Example (illustrative): estimate ₹500; Partner requests ₹50 for approved extra scope. Customer sees ₹550 and accepts or declines. The app must not silently charge ₹550.

### Booking verification
- Booking-stage OTP is issued only after Partner acceptance.
- The next verification stage is issued only after the previous required stage is verified.
- Completion OTP is issued only after the first required verification succeeds.
- No short countdown expiry; lifecycle invalidation follows the approved used/cancelled/completed rules. OTP values must never be exposed in logs or support transcripts.
- Arrival verification is service-configured, not universal.

### Payment, wallet and refunds
- Normal service: 50% advance + 50% on completion.
- Gift Service: 100% upfront.
- Razorpay is the approved gateway direction. UPI/cards/netbanking/wallet appear only when enabled and available.
- Wallet is optional, service-only and non-withdrawable. Partial wallet + gateway payment is supported when enabled.
- Refunds go to wallet under the approved rule and must be linked to the original booking/payment in the ledger.
- Example (illustrative): ₹800 normal booking → ₹400 advance, ₹400 completion. Gift Service of ₹800 → ₹800 upfront.
- Example (illustrative): ₹100 wallet + ₹300 gateway payment settles ₹400 due. Server verification, not a client success screen, determines payment success.

### Coins and rewards
- Points are earned only on eligible completed bookings—not simply for spending or creating a booking.
- Points expire after 15 days.
- Redemption must preserve at least ₹2 TaskBuddy profit.
- Every earn, redeem, expire, reverse or admin adjustment must be ledgered with reference and timestamp.
- Example (illustrative): a qualifying completed booking awards 20 points only if the live approved earn configuration says 20. The sample does not establish a universal earning rate. If unused, points expire after 15 days.
- Example (illustrative): if a redemption would leave ₹1.50 profit, server rejects it because the minimum floor is ₹2.

### Membership
- Tiers: Silver, Gold and Platinum.
- Qualification uses rolling 12-month completed bookings.
- Booking priority: Platinum → Gold → Silver → Regular, subject to approved operational limits.
- Tier thresholds and benefits must come from Founder-approved configuration; do not invent values.
- Example: show completed bookings in the last rolling 12 months and the configured count remaining to next tier. If thresholds are not configured, show “criteria not published” rather than a made-up target.

### Offers, coupons and campaigns
- Customer sees service/audience eligibility, minimum booking, validity, usage limits, stacking rules, discount and final payable amount before confirmation.
- Server revalidates eligibility, expiry, budget, usage cap and profit floor at quote and again at booking/payment.
- Expired, duplicate, exhausted and ineligible coupons are rejected with a reason.
- No stacking unless campaign configuration explicitly permits it. Financially material campaigns require Founder approval.
- Example (illustrative): eligible ₹600 booking with 10% discount gives ₹60 off and ₹540 payable, only if server validation and profit checks pass.

### Referral
- Trigger only after referred Customer's first qualifying completed booking.
- Pool = 1% of actual TaskBuddy net profit, split 0.5% to referrer and 0.5% to referred Customer.
- Use actual net profit, not gross booking value.
- Example (illustrative): ₹200 actual net profit creates ₹2 referral pool: ₹1 + ₹1. This is not ₹2 on every ₹200 order; it depends on actual net profit.

### Cancellation, history, ratings and support
- Cancellation and refund/reassignment are state-aware and idempotent. If no reassignment is made, the approved rule requires full advance refund; exact trigger must be enforced server-side.
- Customer history separates pending, active, completed and cancelled; show booking timeline, bill, receipt and transaction references.
- Ratings are 1–5; individual ratings remain private, permitted aggregates only.
- Support complaint has owner, status, timestamps, evidence references and resolution.
- Example: if Partner cannot serve and booking is not reassigned, qualifying cancellation triggers full advance refund workflow and a linked ledger entry.

## Partner rules and examples

### Offer response and matching
- Offer card shows service, work context, relevant price/earning information, response timer and explicit Accept/Reject.
- Default response timeout is 10 seconds. No-response is stored separately from explicit rejection.
- Example: no response within 10 seconds means expired/no-response, not rejected. Admin-configurable timeout remains pending until backend setting and Founder control exist.

### Work execution and OTP
- Assigned Partner sees recipient contact only after assignment.
- Follow configured stage verification. Do not issue completion OTP before required prior verification.
- Show navigation and ETA only when location, permission, network and route data are reliable; provide manual address and external navigation fallback if TaskBuddy map fails.
- Example: if map route service is unavailable, display the saved address and safe external-navigation option; do not fabricate live ETA.

### Service eligibility and training
- Pickup & Drop requires an eligible two-wheeler.
- Home Shifting does not require a bike.
- Required training/KYC must be complete before activation.
- Example: Partner without an eligible two-wheeler is not offered Pickup & Drop but may be considered for Home Shifting if other requirements pass.

### Earnings, payouts and cash-credit
- Earnings and cash-credit are separate ledgers. Cash collected is not deducted from Partner earnings.
- Initial cash-credit limit is ₹1,500. Eligible partial/full Razorpay refill restores available limit and can reactivate a limit-blocked Partner according to server rules.
- Automatic limit assessment may consider work volume, continuity, workflow/status trends, reliability, complaints, dues and refill history. Founder/Admin can adjust with reason and audit.
- Payouts are online-only; display earned, pending, paid and adjustment entries separately. Schedule can be daily/weekly/monthly or approved manual request.
- Example (illustrative): ₹1,500 limit less ₹500 cash collection = ₹1,000 available. Eligible ₹200 refill restores available limit to ₹1,200. This is not an earnings deduction.
- Example (illustrative): ₹2,000 earned, ₹500 pending payout and ₹1,500 paid are separate ledger states, not a promise of actual payout.

### Leaderboards and Partner incentives
- Leaderboards: Local, City and State.
- Local and City are live visibility/ranking only. Monthly monetary rewards are limited to State leaderboard Top 3.
- Ranking metric, tie-breakers, reward amount/type/timing and anti-abuse checks require Founder-approved configuration.
- Partner incentives/coins, if enabled, remain separate from earnings and cash-credit. Do not imply cash conversion without a separately approved rule.
- Example: State rank #2 may be Top 3 eligible at month close, but reward is payable only after final eligibility, anti-abuse and approved reward configuration checks.

## Shared safety and Admin rules
- Offers, coupons, referral and Partner incentives are separate cost centres/ledgers; profit validation is mandatory.
- Founder approval and audit apply to sensitive money/refund, KYC, suspension and policy controls.
- Role authorization is enforced server-side; hiding a UI button is not security.
- SAARTHI is optional, TaskBuddy-only and read-only, with role-appropriate data access.
- 3D effects (glass depth, coin reveal, progress rings, podiums, tilt/motion) must respect reduced-motion, accessibility and performance. Visual effects never fabricate a balance, offer, rank, booking, refund or payout.
- Every displayed control must perform a real authorized action and show persisted success/failure state.

## Current known implementation boundary
- A first role-specific theme layer exists; it is not a complete app redesign.
- 10-second default offer timeout and no-response separation exist in branch code; Admin-configurable timeout remains pending.
- Customer alternate-recipient booking exists in branch code with assigned-Partner contact gating.
- Dedicated backend ledgers/tables and end-to-end workflows for promotions, rewards, referral, leaderboard, cash-credit automation and production Razorpay remain pending based on the latest recorded production schema inspection.
- No production deployment, production schema mutation, live campaign activation or live money movement is authorized by this guide.
