# TaskBuddy Global Approval Governance

## Purpose
Apply one consistent approval gate to every TaskBuddy module and system: Customer, Partner, Founder/Admin, Saarthi, booking, matching, payments, payouts, notifications, diagnostics, database, security, storage, integrations, scanners and infrastructure.

## Required proposal packet
Before a material change is implemented, present:
1. Why it is needed and the problem it solves.
2. Exact modules, screens, APIs, data and workflows affected.
3. Current behaviour versus proposed behaviour.
4. Expected outcomes and measurable acceptance criteria.
5. Security, privacy, reliability and business risks.
6. One-time and recurring cost/resource impact.
7. Dependencies and compatibility impact.
8. Test plan and verification evidence required.
9. Rollback/recovery plan and failure handling.

Distinguish facts, assumptions, unknowns and planned work. Never promise an outcome before verification.

## Approval authority
- Founder may approve, reject or request changes.
- Admin may do so only when the Founder explicitly delegates that approval scope.
- Admin role or UI visibility alone does not grant approval authority.
- Approval binds to the exact proposal ID, version and scope. Material scope changes require new approval.
- Record approver identity, role, decision, time, scope and reason in an auditable record.

## Mandatory approval gates
Approval is required before adding/changing modules or features, business rules, algorithms, scanners, integrations, paid services, database schema/data, RLS/grants/Auth/Storage policies, payment/refund/payout/fee behaviour or production configuration.

Separate explicit approvals are required for:
- Live database/data/security-policy mutation.
- Financial execution or replay (payment, refund, payout, webhook replay).
- Merge to the main branch.
- Production deployment.

Approval for one gate never implies approval for another.

## Execution lifecycle
Draft -> Review packet complete -> Awaiting approval -> Approved / Rejected / Changes requested -> Implementing -> Verification -> Completed / Failed / Rolled back.

Only the exact approved proposal may enter implementation. Rejected, expired, superseded or materially changed proposals cannot execute. Failed verification must not be marked complete. Record rollbacks.

## Scanner and AI restrictions
Scanners and Saarthi may discover, classify, explain, prioritize and recommend. They must not auto-fix source, apply SQL, change RLS/grants/Auth/Storage, initiate financial actions, merge or deploy. A finding is evidence for review, not automatic proof of abuse. No automatic suspension or financial penalty based only on a scanner score.

## Cross-module impact review
Every proposal identifies its owning module and all consumers/dependencies. Review shared contracts, app boundaries, data ownership, API callers, migrations, notifications, audit/diagnostics and regression tests. Isolate changes to the owning module where possible; do not silently alter unrelated modules.

## Current implementation status and limits
This branch adds the policy contract and proposal requirements as a governance foundation. It does not yet provide end-to-end runtime enforcement. Founder/Admin UI, server-side role/delegation verification, durable approval/audit storage, approval-bound execution tokens, expiry/revocation and enforcement tests remain to be implemented. Do not represent this documentation as a functioning app-wide approval engine.

## Deployment boundary
Branch-only. No PR merge, production deployment, live database changes, policy changes, financial actions or production configuration changes are authorized by this work.


## Verified role-enforcement snapshot — 16 December 2026

- Partner Operations action buttons for activation/suspension are shown only to `currentAdminRole === "admin"` (Founder/Super Admin). Department Admin metadata is `taskbuddy_role="department_admin"`; the module map grants `partners.read` only, and the Partner profile RLS policy checks `taskbuddy_app_role() = 'admin'`. Re-audit found no Department Admin bypass; the earlier suspected bypass is closed in GAP-050.
- Sensitive cash/wallet RPCs exposed to authenticated users have internal role/permission/ownership checks. Department Admin department mappings currently grant read permissions only; the sensitive `cash_management_manage` and `customer_wallet_manage` permissions are not assigned to those departments. Security Advisor warnings on SECURITY DEFINER RPCs are not, by themselves, proof of an exploit; preserve negative role/ownership tests.
- Founder-only Partner action gating does not cure the separate mandatory KYC/training gaps: KYC provider remains OFF and job acceptance is not blocked by completed training (GAP-019/GAP-020).
- Partner DOB immutability and booking participant column allowlists still require database-level hardening (GAP-046/GAP-047). Founder actions must also retain atomic before/after audit logging (GAP-022).


