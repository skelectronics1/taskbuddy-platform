# SAARTHI AI — Product and Engineering Specification

**Status:** Customer phase approved to begin; detailed implementation is gated by the existing approved rules, backend readiness and privacy/security acceptance.  
**Product name:** SAARTHI AI  
**Tagline:** Your Intelligent Service & Operations Companion.

## 1. Purpose

SAARTHI AI is TaskBuddy's shared intelligence and monitoring layer across the Customer, Partner and Founder/Admin applications. It is not merely a chatbot. It helps users complete approved workflows, monitors authorized operational events, explains status and exceptions, and gives the Founder/Admin reliable summaries.

Development order is owner-directed:
1. Customer SAARTHI AI
2. Partner SAARTHI AI
3. Founder/Admin SAARTHI AI

The three app experiences remain separate. Shared domain rules, event contracts and AI governance may be reused.

## 2. Customer phase — first implementation

### 2.1 Customer-facing responsibilities
- Help the Customer discover only currently enabled services and explain their scope and restrictions.
- Collect and organize the Customer's task details, address, preferred date/time and additional needs.
- Prepare a booking draft and explain missing information.
- Explain the approved estimate, price breakdown, scope, quote validity and any proposed change when those workflows are connected.
- Present booking status and approved next steps using authoritative backend state.
- Help with support and technical/app feedback; distinguish service-quality feedback from technical feedback.
- Explain location and notification permission purpose at the point the relevant feature is used.

### 2.2 Customer activity record
SAARTHI should consume a structured, timestamped event trail rather than indiscriminately copying every screen or message. Subject to approved schema and retention policy, event categories include:
- authentication/session lifecycle and profile completion state;
- app-open permission status checks (store permission state/result, not continuous coordinates);
- service discovery and selected category;
- booking draft created/edited/reviewed, clearly distinguished from a submitted booking;
- booking submission, quote presentation, Customer approval/decline and booking state transitions once real booking backend exists;
- Customer-initiated address location capture or map-pin selection, with source and consent context;
- Rule 198 active-booking location-sharing consent/start/stop and authorized location updates, only after the booking/tracking backend exists;
- notification delivery/read state, support requests and technical feedback.

Do not treat a preview-only draft, demo-mode action or client-side display as a real booking, payment, approval or persisted event. Backend state is authoritative.

### 2.3 Location boundaries
- On each Customer app open, check current location permission status as approved. If already granted, do not repeatedly prompt. If denied/revoked, explain and guide the user; never claim the app can silently grant permission.
- One-time current-location capture for a booking address happens only when the Customer invokes it; manual address entry remains available.
- Under Rule 198, mutual Customer–Partner live location is limited to an active booking, with clear notice, explicit consent and role-based access. Stop booking-based tracking on completion or cancellation.
- Do not add 24x7 Customer tracking.
- Do not add Partner Duty-ON tracking to Admin in this Customer phase; that requirement remains Proposed in RULE_REGISTER.md.
- Do not collect unrelated permissions or location data when the feature does not need it.

## 3. Operational event and record model

Every persisted event used by SAARTHI must have, at minimum, a unique event ID, event type, server timestamp, actor role/authorized actor reference, related resource reference where applicable, source, and validation/result status. Add correlation/idempotency identifiers for retryable events.

Separate:
- **Business records:** authoritative profiles, bookings, quotes, approvals, payments, support cases and location sessions.
- **Audit records:** who/what initiated a consequential action, when, the validated outcome and any human approval.
- **AI records:** model/task version, authorized input references, recommendation/classification, confidence or uncertainty where available, and whether a human accepted/rejected it.
- **Telemetry:** minimal technical health/error data with personal and location details redacted.

Do not store raw copies of all Customer conversations, precise coordinates, identity documents or payment details merely because an AI might use them. Store only what an approved workflow needs. Define retention, deletion, export and access policy before production collection.

## 4. AI permissions and human control

- SAARTHI may explain, classify, summarize, detect inconsistencies, recommend next steps and prepare drafts.
- It must read only records authorized for the current role and task. Customer data must not leak to another Customer or an unrelated Partner.
- AI recommendations are not business facts; booking, payment, verification and location state must come from validated backend records.
- Customer confirmation is required before booking confirmation, payment-related actions and changes to price or scope.
- High-impact decisions—including Partner rejection, safety determinations, disputes, refunds, payout holds, account suspension and policy exceptions—require an authorized human decision.
- Record consequential AI recommendations and the human decision/outcome in an auditable way.
- No AI-generated action may bypass RLS, server-side authorization, approved state transitions or rate limits.

## 5. Technical architecture

SAARTHI is a bounded server-side service layer, not a privileged browser agent:
1. App sends an authenticated request or receives an authorized event.
2. Server validates identity, role, resource access and purpose.
3. Server fetches only the minimum approved records.
4. AI performs the bounded task and returns a typed recommendation/response.
5. Server validates any proposed action against domain rules.
6. Human/customer approval is collected where required.
7. Authorized server-side workflow commits the action and writes an audit event.
8. User receives a response/notification derived from the authoritative result.

Never place model-provider secrets, Supabase service-role keys or privileged tools in browser code. AI must not query the database with unrestricted credentials.

## 6. Customer phase delivery gates

Before calling Customer SAARTHI implemented:
- document its supported intents, prohibited intents, tool permissions and failure responses;
- define typed event contracts and data minimization;
- confirm backend tables/functions and RLS only after the owner-approved workflows are mapped;
- implement server-side authorization and audit records;
- test Customer isolation, unauthorized resource access, prompt injection in user-provided content, duplicate events, stale state, offline/retry behavior and permission denial;
- verify that demo/preview actions never create real business records;
- test on Android browsers;
- document deployment and rollback steps.

The current repository has only the Customer frontend and profile foundation. The Customer dashboard booking form is preview-only; there is no production booking, quote, payment or live-tracking backend yet. Therefore this specification does not claim those records or tracking are currently available.

## 7. Later phases

### Partner SAARTHI AI
Start only after Customer phase foundation and approved Partner onboarding/workflows are ready. Scope includes Partner onboarding guidance, eligibility/skills, availability, eligible request explanations, active-work instructions, status/evidence guidance and performance insights. Rule 198 location sharing applies only to active bookings. Any Duty-ON location feed to Admin remains excluded until separately approved as Final.

### Founder/Admin SAARTHI AI
Start after Customer and Partner event contracts are stable. Provide authorized operational overview, exception queues, summaries, trend detection, approval workflows and audit search. AI may recommend or prepare actions; authorized humans retain control of high-impact decisions.

## 8. Explicit exclusions
- No 24x7 tracking of Customers or Partners.
- No Partner Duty-ON-to-Admin live tracking while that requirement is Proposed.
- No autonomous financial, safety, dispute, suspension or policy-exception decisions.
- No fake bookings, payments, verification results or fabricated event history.
- No implementation of Pending/Future rules as active behavior.
- No production database schema or data collection until the relevant approved workflow, access policy and retention requirements are specified.
