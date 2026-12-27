# Customer Wallet — Admin Refund Credit

**Rule:** 202 (Final; owner-approved 2026-12-27)

## Behaviour
- Founder or an authorized Department Admin with `finance.refund_wallet_credit` may credit a Customer wallet for an approved refund.
- This is a refund-credit workflow, not a general wallet top-up control.
- Founder Admin looks up the booking number; the backend resolves the immutable internal Booking ID and Customer identity.
- Credits are capped server-side to verified paid booking orders (`status='paid'`, excluding gateway-test orders) minus all prior wallet refund credits for that booking. No verified paid amount means no credit.
- Each credit records a unique transaction ID, customer, amount (INR), reason, refund reference, internal Booking ID, actor and timestamp.
- The Founder Finance screen provides booking lookup, verified-paid/refundable-remaining display, required refund reference and reason, explicit confirmation, and transaction result.
- The Customer Wallet tab displays the ledger-derived balance and transaction/refund history with transaction ID, date/time, amount, reason, refund reference and related Booking Reference (resolved from the internal Booking ID).
- The wallet ledger is append-only. Corrections use a separate compensating entry; existing rows are never edited or deleted.
- Repeating the same refund reference or idempotency key cannot create another credit. An exact retry returns the original transaction; conflicting reuse is rejected.
- All credits create an Admin audit-log entry. Client-side direct inserts are denied.
- Wallet balance is derived from ledger entries. Wallet funds remain usable only for TaskBuddy services and cannot be withdrawn.

## Database contract
Migration: `20261227235000_customer_wallet_admin_refund_credit.sql`
- `customer_wallet_transactions`: append-only ledger and customer-owned read policy.
- `taskbuddy_admin_credit_customer_wallet_refund(...)`: permission-gated atomic credit RPC.
- `customer_wallet_balances`: derived balance view.
- `admin_audit_log`: actor/action/transaction evidence.

## Release gates
- This migration is committed to the feature branch only; it has not been applied to Production.
- Customer and Founder Admin UI wiring is committed. Browser runtime, SQL migration validation in a disposable database, authenticated role tests, duplicate/idempotency tests, balance concurrency tests, and end-to-end refund tests remain required before launch.
- Customer can explicitly choose Wallet for a booking and enter a partial or full amount. The server atomically debits the append-only ledger, validates the approved quote, Customer ownership, wallet balance and current advance/balance due, then updates booking payment status. Cashfree's remaining-due calculation includes prior wallet debits.
- Wallet funds cannot be withdrawn. Gateway settlement and payment/refund reconciliation beyond the existing Cashfree verified-paid records remain provider-specific release gates.
- No refund is issued to a payment provider by this wallet-credit action; it is an internal wallet credit only.
