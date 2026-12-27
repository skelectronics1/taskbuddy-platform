# TaskBuddy Admin — Bank-Grade Customer & Partner 360° Record Management

**Status:** Owner-confirmed product requirement / architecture specification  
**Decision date:** 2026-12-27  
**Implementation status:** Specification only. UI, APIs, database integration, authorization tests and end-to-end behavior are not yet implemented by this document.

## 1. Objective

Provide Founder and explicitly authorized Department Admins with a complete, orderly, bank-grade operational record system for each Customer and Partner. The experience must feel like a professional hierarchical file cabinet / records explorer: folders contain relevant folders and records; a selected record may expose its own logically grouped sub-records and linked evidence. The hierarchy is semantic and need-driven—not a forced Year → Month → Date tree.

The system must not present scattered feeds, unrelated mixed records, duplicate copies, or unnecessary empty folders. Every record must have one canonical source, a stable identity, a predictable location in the hierarchy, and traceable links to related records.

## 2. Core architecture principle

**One canonical server-side data model; many logical views.**

- The database remains normalized and authoritative. Folder and file nodes are a navigation/presentation model over canonical records, not a second document database and not a reason to duplicate transaction rows.
- A folder is created only where it provides a meaningful grouping, permission boundary, workflow boundary, or navigation level.
- A record/file is a view/reference to its canonical server record. Attachments are stored once in controlled object storage and referenced by metadata.
- A record may be reachable through more than one relevant search/relationship path, but it must not be copied. All paths resolve to the same immutable record ID.
- Do not create a folder for every date, transaction, status, or arbitrary category by default. Add nested levels only when volume, workflow, access control or meaningful domain grouping justifies them.
- Empty placeholder folders, duplicate folders, decorative folders and unused subfolders are prohibited.
- Preserve existing tables, RPCs and IDs where suitable. Before adding schema, inspect current schema, migrations, RLS, foreign keys and existing Admin modules; extend rather than duplicate.

## 3. Master record entry points

Admin must be able to locate a Customer or Partner using authorized identifiers, including:
- Customer/Partner ID;
- verified mobile number;
- public Booking Reference;
- immutable internal Booking ID;
- payment/gateway transaction ID;
- wallet transaction ID;
- refund request ID / refund transaction ID;
- payout, cash-credit/refill, support-ticket or other relevant record ID.

Search results must resolve identifiers to the correct master entity and show the exact matched identifier and record type. Ambiguous matches must be disambiguated; never silently open the wrong person. Sensitive fields are masked according to permission.

## 4. Customer Master Folder — logical module map

The Customer Master Folder is the root of a Customer's authorized 360° operational record. Its first-level folders should be limited to the modules that actually exist or have records:

1. Profile & Account
2. Addresses & Booking Locations
3. Bookings
4. Payments & Invoices
5. Wallet
6. Refunds
7. Support & Complaints
8. Chat & Attachments (restricted audit access)
9. Notifications & Delivery
10. Rewards, Membership & Referrals (only where implemented)
11. Consent, Privacy & Permission History
12. Audit & Account Activity

Each module has its own dedicated screen and its own domain-specific nested navigation. Do not combine unrelated module records into a single scrolling feed.

### 4.1 Example: Wallet hierarchy

Illustrative logical navigation (actual branches appear only when records exist):

Customer Master
→ Wallet
→ Wallet Account
→ Ledger
→ Credits
→ Refund Credits
→ [one Refund Transaction record]
→ Transaction Details / Linked Refund Request / Linked Booking / Approval & Audit / Evidence references

The hierarchy can be shallower or deeper according to the real domain model. Do not create artificial levels solely to imitate this example. A transaction detail screen should present all relevant fields together, not split every field into a separate file.

Wallet screens must include ledger-derived balance, opening/closing balance where available, credit/debit direction, amount and currency, stable transaction ID, source, status, timestamps, idempotency/reference keys, linked booking/payment/refund and audit reference. Corrections must be represented by traceable compensating ledger entries; do not silently overwrite financial history.

### 4.2 Bookings

Booking module may group by meaningful workflow or booking status, with individual booking records beneath. A booking record opens a complete case file containing:
- public Booking Reference and immutable internal Booking ID;
- service/category, scope, quote and approved price changes;
- Customer/recipient snapshot and address/location according to access rights;
- assignment and reassignment history;
- booking lifecycle events and timestamps;
- stage OTP verification metadata (never expose OTP secret values);
- linked payments, wallet debits, invoices and refunds;
- authorized chat/evidence references;
- cancellation/completion reasons, ratings, support cases and audit trail.

### 4.3 Payments & Refunds

Payment records must distinguish provider order/payment/capture/refund references, internal payment IDs, status, amount, currency, timestamps, webhook/event reconciliation and booking linkage. Never treat a client return URL as proof of payment.

Refund case files must include the complete booking, verified paid amount, prior refunds/credits, remaining refundable amount, reason, evidence, Customer request history, review decision and Admin audit. Admin Accept and final Wallet Refill confirmation are separate states. An accepted request is not a completed refund. Final refill must be atomic and idempotent, create one unique Refund Transaction ID, and show that same ID in Wallet history and Refund history. External gateway refunds remain distinct from internal wallet credits.

## 5. Partner Master Folder — logical module map

Partner Master Folder is a separate 360° root. Only modules with real records are shown:

1. Profile & KYC (restricted)
2. Onboarding, Verification & Training
3. Skills, Services & Service Areas
4. Availability & Work Calendar
5. Bookings, Offers & Assignments
6. Work Evidence & Completion Records
7. Earnings & Partner Ledger
8. Payouts & Bank/Gateway References (highly restricted)
9. Cash Credit Limit, Collections & Refills
10. Dues, Adjustments & Settlements
11. Ratings, Complaints & Disputes
12. Support
13. Chat & Attachments (restricted audit access)
14. Notifications
15. Consent, Privacy & Device/Permission History (only approved telemetry)
16. Audit & Account Activity

Partner finance must be separated into distinct logical modules: earnings are not the same as cash collections; cash-credit limit/refills are not earnings deductions; payout records are not wallet records. Each transaction must link to its source booking and relevant ledger entries without duplicate financial rows.

## 6. Recursive folder/file behavior

- Folders may contain folders and record references; a record detail may contain logically grouped sections, child evidence references and linked records.
- Every level has its own screen, clear title, stable breadcrumbs, back navigation and parent navigation.
- Sequence ordering is deterministic and stable. Use immutable record IDs and domain sequence numbers where appropriate; display chronology as a selectable sort, not as the identity.
- Records must not be renumbered when older records are added or filters change.
- Do not confuse a visual sequence number with a database primary key.
- Folder contents show only relevant children. No unrelated record types mixed together.
- Record details should be consolidated into useful sections (Overview, Lifecycle, Financials, Related Records, Documents/Evidence, Audit) rather than creating a separate file for every field.
- Use lazy loading/pagination for large collections; never load a customer's entire lifetime history into memory at once.
- Archive/retention policy must preserve legally and operationally required records. Soft-deleted/archived status must be explicit and permission-controlled.

## 7. Search, filters and sorting

Every module and every collection level needs contextual search and filters appropriate to that domain:
- custom From/To date range; date is a filter/metadata, not a mandatory folder hierarchy;
- quick date presets where useful;
- status, type, source/provider, service/category and amount range where applicable;
- exact/partial lookup by the relevant stable IDs and references;
- newest/oldest and stable sequence ordering;
- clear/reset filters and visible active-filter summary;
- pagination and result count;
- preserve filter context when opening a record and returning to its parent folder.

Filters must be applied server-side for large histories, with indexes designed from actual query patterns. Do not expose unrelated records because a filter is omitted.

## 8. Record identity, linking and integrity

- Internal IDs are immutable primary identifiers; public references are unique display/lookup identifiers mapped one-to-one to internal records.
- Every linked record must use canonical foreign-key relationships or verified server-side references.
- Search by any known transaction/reference must resolve to the correct Customer/Partner and then open the exact record.
- No copied ledger rows, duplicate refund entries, or independent shadow histories.
- Idempotency and database uniqueness constraints protect financial and lifecycle writes against retries and concurrency.
- Missing related data must be shown as unavailable/not recorded—not fabricated.
- Imported or externally supplied values must be labelled by provenance and verification status.

## 9. Security, privacy and audit

- Founder and explicitly authorized Department Admins only, with role-, module-, action- and field-level authorization.
- Apply least privilege; a general Admin role is not permission to view all KYC, bank details, private chat or sensitive documents.
- Mask sensitive data by default and reveal only with explicit permission and a logged reason where required.
- Passwords, OTP values, access/refresh tokens, secret API keys and authentication credentials must never be exposed in the record explorer.
- Chat access is audit-only for authorized Admins under the approved retention policy; Customer/Partner access closure rules remain enforced after booking completion, cancellation or reassignment.
- Every sensitive search, record view, reveal, download/export, approval, edit and administrative action must create an append-only audit event with actor, role, target, action, timestamp, reason/context and outcome.
- Read access must not mutate operational records. Financial changes must use approved server-side atomic workflows.
- Storage URLs must be short-lived and permission-checked; never expose public unrestricted attachment links.

## 10. UX and navigation quality

- File-explorer-like hierarchical navigation, but optimized for mobile Admin screens.
- Each module has a dedicated workspace, consistent folder/file visual language, breadcrumbs, back navigation, search and contextual filters.
- Show useful metadata in folder/file rows: title, record type, stable ID, status, last activity and relevant amount/date.
- No cluttered all-in-one feeds, repeated summary cards, unnecessary nested levels or empty folders.
- Provide a global Customer/Partner 360° overview, but keep detailed work inside each module's dedicated screen.
- Support accessibility, responsive layouts, loading/empty/error states and clear permission-denied states.
- Empty states should explain that no records exist; they must not create empty placeholder folders.

## 11. Implementation sequence and acceptance gates

This specification does not mark implementation complete. Build in controlled stages:

1. **Repository/schema audit:** inventory existing Customer/Partner, booking, payment, wallet, refund, payout, support, chat, document, audit tables, views, RPCs, RLS and existing Admin screens. Produce a reuse/extend/retire map. No duplicate schema.
2. **Canonical record registry and relationship map:** document stable IDs, ownership, module, record type, parent/related references, status, timestamps and retention classification. Avoid a generic folder table unless a proven use case requires persisted custom folders.
3. **Read-only Customer 360° explorer:** implement master search, module workspaces, recursive logical navigation, contextual filters, pagination and record detail screens.
4. **Read-only Partner 360° explorer:** same shared navigation primitives, Partner-specific domain modules and strict finance separation.
5. **Refund case integration:** connect the Customer refund request, Admin review queue, accepted-awaiting-refill state and final atomic wallet refill. Keep the previously approved two-step Admin workflow.
6. **Security and audit:** role/field tests, unauthorized access tests, sensitive-read audit, attachment authorization and query scoping.
7. **Verification:** unit/integration tests, RLS actor matrix, duplicate/concurrency tests, long-history pagination, search-by-each-ID tests, UI navigation tests, Customer/Partner source parity where applicable, Android device QA and CI.
8. **Release gates:** no Production migration, deployment, financial action, PR merge or APK distribution without separate explicit approval.

### Required test scenarios

- Customer with no records: no empty module folders or placeholder files.
- Customer with many years and mixed record types: hierarchy remains domain-based and usable; date filters find records across all periods.
- Search by phone, Customer ID, Booking ID, public Booking Reference, gateway transaction ID, wallet transaction ID and refund transaction ID resolves correctly.
- Opening a Wallet refund credit reveals the same canonical refund transaction and linked booking/request/audit records.
- Partner earnings, payout and cash-credit histories remain separate and correctly linked.
- Pagination/filter changes do not change record IDs or sequence identity.
- Duplicate/retried refund confirmation cannot create a second credit.
- Unauthorized Admin cannot reveal protected fields, KYC, bank details or chat attachments.
- Every sensitive view/export/action produces the required audit record.
- Large histories do not load all records at once.

## 12. Non-goals

- Not a filesystem that stores duplicate copies of database rows.
- Not a forced Year → Month → Date hierarchy.
- Not a folder per transaction, per field or per day by default.
- Not an unrestricted “show every secret” Admin screen.
- Not a flat, scattered activity feed replacing domain-specific modules.
- Not permission to change production data, migrate schema, enable payment/refund flows or deploy without separate approval.

## 13. Admin Approval Management — owner-approved extension (2026-12-28)

**Status:** Owner approved the example structure on 2026-12-28. This section is an architecture requirement; runtime implementation remains pending.

### 13.1 Shared approval workspace

Provide one Founder/Admin entry point:

Admin Master
→ Approval Management
→ Customer Approvals / Partner Approvals / Platform Approvals

Each branch is a dedicated approval workspace with its own contextual search, filters, counts, pagination and case-file navigation. The folder/file hierarchy is a logical view over canonical approval and domain records; it must not duplicate the underlying requests or evidence.

### 13.2 Approval folder map

**Customer Approvals** — show only approval types that actually exist:
- Refund Approvals
- Booking / Scope / Fare Exceptions
- Customer Account or Profile Requests, only where an approved rule requires Admin review
- Support / Complaint Escalations, only where an approved rule requires a decision

**Partner Approvals**:
- KYC & Identity Verification
- Skill / Qualification / Vehicle / Compliance Verification
- Training & Activation
- Profile Change Requests, only for fields governed by an approval rule
- Finance & Payout Exceptions
- Complaints / Disputes and safety escalations requiring a decision

**Platform Approvals**:
- Pricing / Fare / Service-Area Exceptions
- Refund-Policy Exceptions
- Campaign / Coupon / Reward approvals
- Security / Access / Critical Configuration actions

The above is a logical taxonomy, not permission to invent new approval requirements. Each approval type must map to an owner-confirmed rule, an existing workflow, or an explicitly pending decision. Do not create unused folders or treat every routine action as an approval.

### 13.3 Individual approval case file

Opening a request must resolve its immutable Approval Request ID and canonical target record. The case file should group, as applicable:
- Request Overview: request ID, approval category/type, status, created/submitted time, requester and assigned reviewer.
- Customer / Partner / Platform Context: authorized master record and relevant profile or platform details.
- Related Domain Records: booking public reference and internal ID, payment, wallet, refund request, payout, KYC submission/review case, support ticket or configuration record.
- Eligibility & Rule Check: exact rule/policy reference, required conditions, computed checks and any unmet condition.
- Supporting Evidence: securely referenced attachments and provenance; no duplicated file blobs.
- Decision & Audit History: reviewer, role, decision, reason, timestamp, prior state and outcome.
- Execution / Completion: linked server-side action result, transaction/reference ID and reconciliation state where applicable.

Only relevant sections appear. Sensitive KYC, identity, bank/provider references, private chat and attachments remain field- and action-permission protected.

### 13.4 Lifecycle and decision semantics

The approval lifecycle must distinguish decision from execution:
- Pending
- Under Review
- Approved
- Rejected
- On Hold
- Completed (only after the required downstream action is verified)
- Cancelled / Withdrawn where the request type permits it

A status transition must be validated server-side against the current state and the request type's allowed transition graph. Approval alone must never imply payment, refund, payout, account activation, suspension, profile mutation or policy activation. Those effects require their own authorized, idempotent backend operation and verified result.

For a Customer refund, retain the approved two-step rule: Admin accepts the refund request first; then the separate final Wallet Refill confirmation performs the atomic, idempotent wallet credit. Accepted-but-not-refilled remains Approved / Awaiting Refill, not Completed. External gateway refunds remain a separate workflow.

### 13.5 Authorization and audit controls

- Founder retains the authority for high-impact and financial approvals according to existing owner-approved controls.
- Department Admin access is limited to explicitly assigned module/action permissions. Read permission does not imply decision permission.
- The backend derives actor identity and authorization from trusted server-verified session/app metadata and active Admin membership; never trust caller-supplied role, permission, actor ID, status or target ownership.
- Enforce separation of duties where the approval type requires it; requester and approver must not be the same actor for designated high-risk approvals.
- Every create, assignment, open/reveal of sensitive data, hold, approve, reject, cancel, execute, completion, export and failed privileged attempt must be auditable as required by the security policy.
- Decision state, audit event and any required outbox/action record must be committed atomically where they form one logical operation. Do not leave a successful decision without its required audit event.
- Use immutable request identity, idempotency keys, optimistic concurrency/state predicates and unique constraints to prevent duplicate decisions or downstream execution.
- Approval evidence and related files use private storage and short-lived authorized access. Never reveal OTP values, passwords, access tokens or API secrets.

### 13.6 Reuse-first integration with the existing system

The audit identified existing Production components:
- `taskbuddy_founder_approvals`: generic Founder approval request/decision record.
- `admin_audit_log`: existing administrative before/after audit log.
- `taskbuddy_admin_memberships` and `taskbuddy_admin_has_permission(...)`: Department Admin membership/permission foundation.
- `partner_kyc_submissions`, `partner_kyc_review_cases`, `partner_kyc_access_audit`, `partner_identity_verifications`, `partner_skill_documents` and `partner_compliance_documents`: existing specialized Partner verification records.
- `support_tickets` and `support_ticket_messages`: existing support case records.
- Existing `department-admin-management` Edge Function: generic Founder approval list/create/decision actions.

These are reuse candidates, not proof of complete implementation. Before schema changes, inspect the full live definitions, grants, RLS, triggers, indexes, Edge Function call sites and all current branch migrations. Extend existing records and workflows where possible. Do not create a second generic approval table, duplicate KYC case table, shadow audit log or duplicate financial ledger.

### 13.7 Known gaps from the 2026-12-28 read-only audit

The current generic approval table supports only `pending`, `approved`, `rejected` and `cancelled`; it does not yet represent the full lifecycle above. The current Founder Admin queue is flat, loads at most 100 records, and its create handler does not populate the existing `proposed_payload` column. Current approval decisions are restricted to Super Admin in the Edge Function. The decision update and its audit insert are separate requests, not one atomic database transaction.

Partner KYC has its own review states and audit records, but no verified integration into the shared approval case-file navigation was found. Customer refund, wallet and payout structures are not present in the audited Production schema; a draft PR contains proposed foundations, but they must not be treated as live Production capabilities.

### 13.8 Approval-specific acceptance gates

- Every approval folder maps to an explicit approved rule/workflow; unknown rule status remains Pending and cannot be activated.
- Customer, Partner and Platform requests resolve to the correct master record and immutable target ID.
- Exact lookup by Approval Request ID and relevant linked record IDs opens the correct case, with ambiguity handling.
- Department Admin read/decision permissions are independently tested for every approval type; no permission escalation from module read access.
- Requester/approver separation is enforced for configured high-risk types.
- Invalid, repeated, stale and concurrent transitions are rejected safely.
- Approval and required audit event are atomic; downstream execution is idempotent and independently verified.
- Approved-but-not-executed requests remain visibly incomplete.
- Sensitive evidence access is permission-checked, short-lived and audited.
- Folder navigation, breadcrumbs, contextual filters, stable IDs, pagination and empty states pass Customer/Partner/Platform case tests.
- No Production migration, deployment, financial action, merge or APK distribution occurs without separate explicit release approval.
