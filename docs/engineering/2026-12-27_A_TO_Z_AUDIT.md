# TaskBuddy — 27 December 2026 A-to-Z Audit & Implementation Register

Snapshot date: 2026-12-27  
Repository: `skelectronics1/taskbuddy-platform`  
Production Supabase project: `pmfsdxdtaeoahibvcqnx`  
Working branch: `feat/customer-app-readiness-20261227`

## 1. Authority and confirmed decisions

The 27 December owner-confirmed amendments are appended to `docs/product/RULE_REGISTER.md`; the design acceptance addendum is appended to `docs/product/TASKBUDDY_PRODUCT_EXPERIENCE_RULE_MATRIX.md`. Existing topic-local rule IDs are preserved.

Confirmed:
- CUS-092: immutable internal Booking ID plus separate unique, immutable, indexed Customer-facing Booking Reference with one-to-one mapping; internal ID is used by all backend relations/integrations and is never exposed to Customer/Partner.
- Booking-linked Chat access closes immediately on completion and cancellation. Reassignment revokes the old session for Customer and old Partner; Customer/new Partner receive a new session; old content is Admin-audit-only under retention rules.
- Global official TaskBuddy link policy: authenticated/expiring/revocable private links, app deep links and secure web fallback.
- Partner In-App Map remains primary; Google Maps is a navigation fallback only.
- Customer Android and public Customer Website share canonical source; Partner has no public Partner website; Founder/Admin website is private and protected.
- Premium Hybrid 3D direction applies across Customer, Partner and Founder/Admin. 3D loading/waiting and branded offline/network-recovery states are included.
- Customer Home is large-map-first; Light and Dark modes are required; premium visual quality is required.
- Further detailed visual coding must follow design discussion. Exact palette/tokens are not inferred from assistant proposals or existing branch CSS.
- Event sounds/haptics are not confirmed.
- Founder Admin Feature Switch: update only the selected switch immediately; no background/global refresh; do not refresh unrelated switches; final result is SUCCESS or FAILED.

## 2. GitHub state and verified CI

- PR #56: Draft/Open/Unmerged; head `3a85e0d9e25dafe14dd17f0e0bed34356fd2b3c2`.
- PR #56 already contains a first role-specific CSS theme layer, Customer/Partner Rules & Examples guide, alternate-recipient booking UI/data snapshot, 10-second offer countdown/no-response handling, TaskBuddy Doctor checks and an additive growth/Partner-finance migration.
- Workflow run `52122575661` for the inspected head: Customer, Partner and Founder/Admin debug APK jobs succeeded; TaskBuddy Doctor step succeeded in all three jobs.
- Workflow run `52122575646`: CodeQL, Gitleaks and npm dependency audit jobs succeeded.
- These are CI/debug APK results only. No physical-device acceptance, signed release build, complete booking E2E, or full map/route acceptance is proven.
- PR #53 remains Draft and non-mergeable at the inspected point.
- PR #57 is a Draft stacked PR from `feat/customer-app-readiness-20261227` into the PR #56 design branch. It contains the 27 December register updates and Founder Feature Switch refresh isolation. It is not merged; fresh CI has not yet appeared for its latest head.
- The Cloudflare Worker build failure for commit `6df3fa9` is recorded in PR #56; inspect its logs before any deployment. No Worker deployment is claimed.
- Documentation commits: `e9421c31a4e28491752dba2c9573ecf4b3c20a51` (Rule Register), `5cfe349b491c5f5782c86d827b61d7de50c88067` (experience matrix), and `8886006269d6d7edcb484e2c6d55c5baf653386a` (A-to-Z audit). Founder Admin source/www and TaskBuddy Doctor were then updated in isolated commits to implement and statically check Feature Switch refresh isolation. No Production system was changed.

## 3. Production Supabase read-only findings

Project status: `ACTIVE_HEALTHY`; PostgreSQL 17.12. The inspected inventory contains 50 public tables and 2 private notification tables. RLS is enabled on the inspected tables.

Confirmed gaps:
- No dedicated booking-linked Customer–Partner Chat/session/message/attachment tables were found.
- No dedicated wallet account and wallet transaction ledger tables were found.
- No production rewards/loyalty, membership, campaign/coupon, referral-profit, Partner cash-credit, payout-request or refund-request schema from the new PR migration is present in the inspected Production table inventory.
- Existing `taskbuddy_payment_orders` is Cashfree-oriented (`cf_order_id`, `cf_payment_id`); this is not a Razorpay production integration.
- `booking_live_locations` contains one row per booking with Partner ID, coordinates, accuracy/sensor values and timestamps. It has no explicit Customer/Partner consent/session state columns. Mutual consent and stop/restart lifecycle therefore are not proven at database level.
- `bookings.id` is the UUID primary key. `bookings.booking_number` is a separate BIGINT `GENERATED ALWAYS AS IDENTITY` with a unique constraint/index and is currently displayed to Customers/Partners as `Request #` / `Booking #`. It does not match the documented formatted reference example. No trigger was found that makes either identifier immutable. `authenticated` has table-level and column-level UPDATE privilege; Customer/Partner RLS UPDATE policies exist, and `private.guard_booking_participant_updates()` does not compare `id` or `booking_number` in its immutable-field checks. The permitted status-transition path means a participant may be able to alter the public number as part of an otherwise valid update. Treat CUS-092 as a security blocker until a reviewed database guard and regression test prove immutability. Do not add a second reference field until the current `booking_number` contract and migration strategy are resolved.
- `booking_partner_offers.expires_at` has a three-minute table default. PR #56 dispatch code sets a ten-second default for newly created offers and the Partner UI has a countdown. All offer-creation paths and direct inserts still need regression testing to ensure no path uses the old default.
- Existing bookings have multiple lifecycle/OTP/feature-control triggers. Changes must be reconciled with them; do not replace them wholesale.

Security findings:
- Supabase security checks report leaked-password protection disabled (warning).
- Two public SECURITY DEFINER functions are executable by `authenticated` but not `anon`: `taskbuddy_get_assigned_booking_pickup(uuid)` and `taskbuddy_publish_booking_location(...)`. Both inspected bodies check authenticated identity, Partner role and assigned/active booking; this is not by itself proof of an exploitable vulnerability. Both currently set `search_path=public`; review function ownership, search_path, grants and intended client calls before changing execution privileges.
- Ten RLS-enabled tables have no policies. Explicit privilege checks show neither `anon` nor `authenticated` has SELECT, INSERT, UPDATE or DELETE on those tables; they are server-only under the inspected privileges. Preserve this invariant.
- No Production security change was made.

## 4. PR #56 additive migration boundary

File: `supabase/migrations/20261227140000_taskbuddy_growth_and_partner_finance_ledgers.sql` (307 lines).

It adds schema foundations for loyalty points, membership, campaigns/coupons/redemptions, referral attribution/profit ledger, Partner cash-credit account/ledger, payout requests, refund requests and offer-timeout settings. It enables RLS, reserves writes for service-role workflows and defines owner/participant read policies where included.

It is **not applied to Production** and is not a complete working financial system. The migration does not create the Customer wallet ledger or booking-linked Chat system. Provider adapters, server-side idempotent state transitions, webhook reconciliation, scheduled points expiry, Admin UI, approval workflows and end-to-end tests remain required. Validate this migration on a disposable database before requesting any Production approval.

## 5. Module readiness matrix

| Module | Status | Evidence / blocker |
|---|---|---|
| Role-specific theme layer | PARTIAL | Customer/Partner CSS theme layers exist in PR #56; exact palette/design acceptance remains pending. Founder has a dark gold/cyan style but no comparable 3D depth system was found. |
| Premium Hybrid 3D across all screens | PARTIAL | Customer and Partner have CSS depth/micro-motion; Founder/Admin lacks comparable perspective/depth treatment. Full-screen coverage and runtime performance are not proven. |
| Customer map-first home, Light/Dark | BLOCKED / NOT IMPLEMENTED | Customer markup has address + GPS status text only; no Google Map canvas/Places map or theme toggle. Light/dark CSS tokens exist in conflicting/overridden blocks but no user-facing mode switch or system preference handling was found. Design discussion is required before coding. |
| 3D loading/waiting + offline recovery | PARTIAL | Splash/loading UI exists; no complete branded 3D offline/recovery states were found across all three apps. |
| Customer/Partner Rules Guide | PARTIAL | Branch implementation exists; verify rule parity and runtime. |
| Founder/Admin Rules Guide | PENDING | Not established by inspected PR #56 changed-file list. |
| CUS-092 public Booking Reference | BLOCKED — SECURITY | Numeric identity `booking_number` is unique but not proven immutable; authenticated UPDATE is granted and the participant guard omits both identifiers. Formatted-reference contract also differs. Add a reviewed DB immutability guard and regression tests before release. |
| Deterministic Partner dispatch | PARTIAL | Existing backend and PR #56 10-second dispatch work; full fairness/reassignment E2E pending. |
| Booking OTP sequence | PARTIAL | Existing OTP tables/functions/triggers; end-to-end role/device verification pending. |
| Customer–Partner Chat lifecycle | BLOCKED | Booking-linked chat schema and authorization lifecycle absent in Production. |
| Live location mutual consent | BLOCKED | Consent/session state not represented in inspected table schema. |
| Wallet | BLOCKED | Wallet account/ledger absent. |
| Razorpay | BLOCKED | Production adapter/webhook/reconciliation absent; Cashfree sandbox schema remains. |
| Rewards/membership/referral/coupons | PARTIAL/BLOCKED | Additive schema exists only in un-applied PR migration; server workflows/Admin controls absent. |
| Partner cash-credit/payout/refund automation | PARTIAL/BLOCKED | Schema foundation only; provider execution and reconciliation absent. |
| Notifications | PARTIAL | Tables/outbox exist; device registration and delivery acceptance pending. |
| Maps/Places/Routes/ETA | BLOCKED / PARTIAL | Customer and Partner app markup has no embedded map canvas; Customer only stores GPS coordinates and shows map-status text. Live route/Partner marker is explicitly deferred until Maps API setup. No Google Maps external-navigation fallback was found in inspected app source. Cloudflare secret/build and device route acceptance remain. |
| Founder Admin switches | PARTIAL | Feature Switch is isolated from background/realtime/focus/online/30-second refresh in PR #57; only selected switch is updated and final result is SUCCESS/FAILED. Source/www parity and Doctor static check are present; fresh CI and runtime acceptance remain pending. |
| Support/SAARTHI | PARTIAL | Foundation exists; complete role-specific escalation/E2E pending. |
| Safety Center/SOS | PARTIAL | Product rule confirmed; real alert delivery and safety workflow acceptance pending. |
| APK CI | PASS (debug only) | Run 52122575661; not signed release or device acceptance. |
| Security CI | PASS (branch checks) | Run 52122575646; does not clear Production Supabase advisor warnings. |
| Production release | BLOCKED | No merge/deploy approval; multiple backend, security and device acceptance blockers. |

## 6. Ordered next work

1. Finish rule/source reconciliation and preserve this register as the implementation baseline.
2. Resolve the Customer design reference and palette with the owner before further visual coding; then implement the approved map-first Light/Dark premium 3D system across all agreed screens.
3. Verify the existing `booking_number` semantics, then implement/test CUS-092 immutability without creating a duplicate identifier.
4. Design booking Chat sessions, messages and attachment authorization around completion/cancellation/reassignment; add Admin-audit-only retention and lifecycle tests.
5. Add explicit mutual live-location consent/session state and test opt-in, stop/restart, stale points, reassignment and terminal booking states.
6. Design a separate wallet ledger and idempotent server-side wallet operations; do not conflate wallet with rewards or Partner cash-credit.
7. Implement Razorpay order, webhook signature verification, idempotency, reconciliation, refund and payout provider workflows in isolated test infrastructure.
8. Validate the growth/Partner-finance migration on a disposable Supabase database; then implement server workflows, Admin approvals/configuration and role/RLS tests.
9. Fix/verify Cloudflare Worker build and Maps secret availability; run Customer/Partner browser tests and Android emulator/physical-device acceptance.
10. Require fresh-head CI/security, rollback plan and Founder release approval before any Production mutation, merge, deployment, live money movement or APK distribution.

## 7. Non-negotiable safety boundary

This audit, documentation commits and isolated Founder Admin source change are read-only with respect to Production. No Production migration, RLS edit, Edge Function deployment, Auth setting change, payment activation, refund, payout, feature activation, PR merge, deployment or APK distribution has been performed. Continue on the isolated feature branch and test environment only. Request explicit Founder approval before any of those Production actions.
