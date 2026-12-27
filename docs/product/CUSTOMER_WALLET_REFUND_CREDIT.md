# Customer Wallet — Admin Refund Credit

**Rule:** 202 (Final; owner-approved 2026-12-27)

## Behaviour
- Founder or an authorized Department Admin with `finance.refund_wallet_credit` may credit a Customer wallet for an approved refund.
- This is a refund-credit workflow, not a general wallet top-up control.
- Each credit records a unique transaction ID, customer, amount (INR), reason, refund reference, optional internal Booking ID, actor and timestamp.
- The Customer can read their own wallet ledger. Refund credits appear in Refund History with transaction ID, date/time, amount, reason, refund reference and related Booking Reference (resolved from the internal Booking ID).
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
- Admin screen integration, Customer Refund History integration, authenticated role tests, duplicate/idempotency tests, balance concurrency tests, and end-to-end refund tests remain required before launch.
- No refund is issued to a payment provider by this wallet-credit action; it is an internal wallet credit only.
