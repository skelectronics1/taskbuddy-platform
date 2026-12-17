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


## 1A. A-to-Z AI ownership and continuous operations

Owner direction: SAARTHI AI is expected to handle the complete AI-operable lifecycle across TaskBuddy, from monitoring and requirement discovery through diagnosis, recommendations, execution of authorized low-risk tasks, verification and reporting. This is an operating responsibility, not permission to bypass approved rules or human-control gates.

### Responsibilities across the lifecycle
- **Observe:** monitor authorized app, backend, workflow, notification, integration and operational health signals; distinguish live production events from demo, preview, test and simulated activity.
- **Maintain the record:** keep structured, timestamped business, audit, AI-decision and technical-health records; correlate related events and preserve provenance.
- **Understand needs:** identify missing information, repeated user difficulties, unmet operational needs, workflow bottlenecks and gaps between approved requirements and actual implementation.
- **Detect:** flag errors, abnormal patterns, stalled workflows, missing events, permission failures, stale location sessions, inconsistent states, suspicious access attempts and service degradation.
- **Diagnose:** explain likely causes using available evidence; state uncertainty and missing telemetry rather than inventing a cause.
- **Recommend:** propose corrective actions, safeguards, product improvements, operational capacity changes and additional requirements. Each new rule/feature remains Proposed/Awaiting Owner Approval until explicitly approved.
- **Recommend safely:** analyze verified records, identify risks and prepare proposed actions only. SAARTHI does not execute business actions; any mutation is handled by a separate authenticated workflow after explicit authorized Founder/Admin approval.
- **Escalate:** route safety, privacy, security, financial, dispute, account-access and policy exceptions to an authorized human with evidence and a clear decision request.
- **Verify:** after an authorized action, check the authoritative resulting state and record success/failure; never claim success from merely issuing a command.
- **Report:** provide role-specific dashboards, exception summaries, unresolved-work queues, system health and audit trails to authorized users.

### AI self-monitoring
SAARTHI must monitor its own operational quality, including tool failures, model/API availability, latency, token/cost budgets, repeated retries, malformed outputs, low-confidence responses, stale context, missed event ingestion and failed escalations. It must degrade safely when AI services are unavailable: core app workflows and authoritative backend state must continue to work without AI. Queue/retry only where safe, avoid duplicate actions, and alert authorized operators when recovery is needed.

### Requirement and gap management
For each identified gap, SAARTHI should create a traceable recommendation containing: observed evidence, affected role/workflow, relevant approved rule (if known), impact/severity, proposed resolution, dependencies, privacy/security implications, estimated effort/cost where supportable, and approval status. Do not silently convert an AI suggestion into a Final rule or launch feature. Do not infer missing historical rule text.

### Monitoring and data boundaries
- Monitoring is limited to the signals and records necessary for the approved business purpose and the viewer's role.
- No covert surveillance, unrestricted staff/customer message reading, or indiscriminate collection of device data.
- Location monitoring follows the approved location rules and consent model; no 24x7 tracking is implied by A-to-Z AI ownership.
- Sensitive content should be minimized/redacted in telemetry; access to raw records requires a legitimate authorized purpose.
- Define event coverage, retention, deletion, export, access logging and incident response before enabling production monitoring.

### Autonomy levels
1. **Observe and report:** allowed for authorized signals.
2. **Analyze and recommend:** allowed; recommendations must cite underlying evidence/records.
3. **Prepare recommendations only:** SAARTHI remains read-only. Any approved business mutation must be executed by a separate authenticated service after explicit approval for the exact action and scope.
4. **High-impact decisions/actions:** require explicit authorized human approval, including payments/refunds/payout holds, safety determinations, disputes, account suspension/rejection, policy exceptions and changes to approved prices/scope.
5. **New rules/features/data collection:** require Owner approval before becoming Final or being activated.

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
Start after the Customer phase foundation and approved Partner onboarding/workflows are ready. Partner AI must be a practical work and earning companion, not a promise of guaranteed income.

**Partner guidance and earning improvement**
- Explain onboarding requirements, profile completeness, verification status, approved skills and missing eligibility items.
- Help the Partner describe skills accurately; recommend relevant training or additional skills only as suggestions, never auto-certify a skill or licence.
- Explain how availability, service area, skill match and distance affect eligible job opportunities.
- Explain each eligible request: category, Customer-stated scope, permitted location/distance, schedule, estimated duration and approved price/earning breakdown when backend records exist.
- Give work-readiness guidance: confirm scope before accepting, arrive on time, communicate professionally, follow safety instructions, document approved milestones and request Customer approval before extra work or price/scope changes.
- Analyze completed work, acceptance/decline patterns, cancellations, punctuality, verified feedback and earnings records to identify actionable improvements.
- Show transparent earning summaries by completed job and time period, separating platform fees/adjustments where applicable. Never invent earnings, guarantee job volume or promise higher income.
- Identify possible causes of low job opportunities only when supported by recorded data, such as incomplete profile, limited availability, skill/category mismatch or service-area coverage.
- Suggest fair, rule-compliant ways to improve eligibility and work quality. Never encourage unsafe speed, false claims, rating manipulation, off-platform transactions or discriminatory selection.
- Provide active-work instructions and explain the next approved status/evidence step. Escalate safety concerns, disputes, payment issues and exceptional cases to authorized human staff.

**Partner activity and performance record**
Subject to approved schema, purpose limitation and retention, maintain timestamped records for onboarding progress, consent/permission state, skill/profile changes, availability changes, eligible request offers, Partner responses, accepted assignments, work status transitions, Customer-approved scope/price changes, attendance/milestone evidence references, completion confirmation, cancellations with recorded reason, feedback, support cases, notifications and verified earning/payout ledger references. Preserve source and distinguish Partner-entered information, Customer-entered information, AI recommendations and server-verified facts.

Do not create a hidden employee-surveillance score. Performance insights must show underlying factors, allow correction/dispute of inaccurate records, account for factors outside the Partner's control where supported, and never trigger automatic suspension, rejection, payout hold or penalty. Such high-impact decisions require authorized human review.

Rule 198 location sharing applies only to active bookings, with explicit consent and role-based access. Any Partner Duty-ON location feed to Admin remains Proposed and excluded until separately approved as Final.

### Founder/Admin SAARTHI AI
Start after Customer and Partner event contracts are stable. It operates as the Founder/Admin's proactive AI Business Manager as specified in Section 9.2–9.5: business-wide monitoring, reports, anomaly detection, app-health alerts, improvement suggestions, authorized task follow-up and verification. Admin access must be role- and purpose-based, logged, and limited to records needed for the task. Sensitive records (including precise location, identity documents and private support content) require stricter permissions and access logging; admin visibility does not mean unrestricted access by every staff account. Provide searchable timelines and exports only to explicitly authorized roles. AI may recommend or prepare actions; authorized humans retain control of high-impact decisions.

## 8. Explicit exclusions
- No 24x7 tracking of Customers or Partners.
- No Partner Duty-ON-to-Admin live tracking while that requirement is Proposed.
- No autonomous financial, safety, dispute, suspension or policy-exception decisions.
- No fake bookings, payments, verification results or fabricated event history.
- No implementation of Pending/Future rules as active behavior.
- No production database schema or data collection until the relevant approved workflow, access policy and retention requirements are specified.


## 9. Personal assistant experience and proactive Founder/Admin business manager

### 9.1 Individual Customer and Partner assistants
- Each authenticated Customer and each authenticated Partner receives an individual SAARTHI assistant experience, grounded only in that person's own authorized profile, activity and relevant business records.
- The Customer assistant helps with service discovery, task clarification, booking preparation, approved scope/price explanations, booking progress, support and app guidance.
- The Partner assistant helps with onboarding, skills and eligibility, availability, eligible work, active-job steps, professional/safety guidance, verified earnings and support.
- Personalization must be based on permitted, relevant records and user-provided context. It must not expose another person's records or create hidden behavioural dossiers.
- The assistant must distinguish authoritative server facts, user-entered information, Partner-entered information and AI suggestions. It must not invent booking states, eligibility, prices or earnings.

### 9.2 Founder/Admin SAARTHI as an AI Business Manager
The Founder/Admin assistant is a manager-like business operations and intelligence companion, not merely a chat interface. It should provide an authorized A-to-Z view of TaskBuddy and continuously coordinate the operating picture across:
- Customer acquisition, activation, activity, support and retention signals;
- Partner onboarding, verification, skills, availability, capacity, support and verified earnings;
- service/category/area demand and readiness;
- booking funnel, assignment, acceptance, progress, completion, cancellation and delay;
- pricing, platform fees, payment/refund/payout records and reconciliation exceptions where those systems exist;
- Operations, Customer Support, Partner Support, Finance, Safety and Technical work queues, owners, deadlines, handoffs and delays;
- app/API/backend/integration/notification health, security events and AI service health;
- customer/partner feedback, repeated friction, unmet needs and product gaps.

Manager capabilities:
1. Produce daily, weekly and monthly business reports, plus on-demand reports and drill-downs.
2. Identify bottlenecks, unusual trends, quality gaps, capacity shortages, recurring failures and emerging risks before they become user complaints when observable evidence is available.
3. Recommend improvements, explain the evidence and expected impact, rank urgency, and identify dependencies, effort/cost uncertainty and the responsible workstream.
4. Prepare follow-up tasks, assign them only to authorized active staff/roles, set proposed owners and deadlines, and track progress. Do not assume inactive departments or staff are staffed at launch.
5. Escalate critical incidents and overdue work to the Founder/authorized operator with a concise decision request.
6. Verify the authoritative result after an approved task/action and report whether it succeeded, failed or remains unverified.
7. Maintain a traceable recommendation and action history, including evidence references, timestamps, priority, owner, approval state and outcome.

### 9.3 Proactive App and service-health monitoring
Monitor available, purpose-limited technical signals from both Customer and Partner Apps and their backend, including:
- app crashes, freezes, startup/navigation failures and abnormal client error rates;
- login/authentication failures and OTP/provider errors when that flow is enabled;
- booking draft/submit, assignment, status-transition and completion failures;
- location permission, GPS acquisition, stale location and active-booking tracking failures;
- notification enqueue, delivery and retry failures;
- payment/refund/payout integration failures when those modules are enabled;
- API latency, HTTP/server errors, database availability/query errors, Edge Function failures and realtime disconnects;
- release/version regressions, resource/performance degradation and AI/tool failures.

Detection and response requirements:
- Detect abnormal error-rate, latency, failure, abandonment and stale-event patterns using measurable baselines/thresholds; alert as soon as the signal is ingested and validated, with severity and affected app/version/workflow.
- Where technically observable, correlate crash/error telemetry with affected release, device/OS class and workflow without collecting unnecessary personal device data.
- Create an alert before a Customer or Partner complaint when the system has sufficient telemetry. Never promise detection of faults for which no signal or monitoring coverage exists.
- Each alert includes: what happened, first/last observed time, affected scope, evidence/log references, severity, confidence/uncertainty, customer/partner/business impact, likely causes, recommended checks/fix, owner and current status.
- Group duplicate alerts, suppress known noise safely, detect recurrence after a fix, and confirm recovery from authoritative health signals.
- Run scheduled and release-triggered automated smoke/regression tests for critical flows where a safe test environment and test accounts exist. Test/demo traffic must be clearly tagged and must never create real customer bookings, charges or payouts.
- Provide improvement suggestions proactively, not only incident alerts: usability friction, slow steps, accessibility/low-bandwidth issues, support trends, workflow gaps, capacity needs, security/privacy weaknesses and cost/performance opportunities.

### 9.4 Data, privacy and autonomy limits
- Monitoring is not screen recording, keystroke capture, covert surveillance or unrestricted reading of private conversations.
- Collect only approved, minimized diagnostic events; redact secrets, tokens, payment credentials, precise coordinates and unnecessary personal data from telemetry.
- Every report must identify its time window, data coverage and whether a statement is a verified fact, a calculated metric, an inference or a recommendation.
- If telemetry is missing, stale or incomplete, say so and do not present absence of errors as proof that the app is healthy.
- The AI Business Manager is strictly read-only. It may prepare recommendations and proposed actions only; it cannot perform task assignment, send messages, change records, approve/reject, refund, suspend, alter settings or deploy code. A separate authenticated approval/executor workflow is required for every business mutation.
- Refunds, payments, payout holds, safety decisions, disputes, suspensions/rejections, policy exceptions, pricing changes and production releases require authorized human approval.
- New telemetry categories, new personal-data collection, new rules, new features and new autonomous actions require explicit Owner approval before production activation.

### 9.5 Delivery order and dependency
The owner-directed experience order remains Customer, then Partner, then Founder/Admin. The Admin Business Manager may be specified now, but useful cross-business reporting depends on the underlying Customer/Partner workflows, reliable event contracts, observability, role-based access, retention rules and operational data actually existing. Do not fabricate reports for modules not yet implemented.


## 17 December 2026 — approved read-only and support-first policy override

This dated Owner decision supersedes any earlier wording in this specification that suggests SAARTHI may autonomously execute pre-approved low-risk business actions. SAARTHI is strictly read-only across Customer, Partner and Founder/Admin personas. It may read, explain, calculate, analyze, detect risks, prepare recommendations and draft proposed actions. It must not create, edit, delete, approve, reject, assign, cancel, refund, pay, suspend, activate, send support replies, change settings/policies/permissions or deploy code. Any business mutation requires a separate authenticated workflow and explicit approval from the authorized Founder/Admin for the exact target, values, scope and environment.

### Role-scoped data disclosure
- Customer: signed-in Customer's own profile-safe information, bookings, support tickets/messages, wallet and approved service/area data only.
- Partner: signed-in Partner's own profile, assigned bookings, support tickets/messages, ledger, payouts, cash limits/obligations/refills, KYC status and skill-document status. Reveal Customer information only when necessary for that Partner's assigned booking.
- Founder/Admin: company-wide TaskBuddy data only for the allowlisted Founder and within the trusted Admin scope. Do not answer unrelated general-purpose topics; the product is SAARTHI and Gemini remains an internal provider name.
- The central intelligence layer may retrieve broader authorized TaskBuddy records for analysis, but role-facing responses must enforce the above boundaries. No model-accessible unrestricted SQL or mutation tool is permitted.

### Support-first behavior
Customer and Partner problems, complaints, safety concerns, booking failures, payment/refund issues and unresolved tickets receive special attention. SAARTHI should use verified ticket/booking context, ask only for minimum missing details, summarize evidence and recommend the correct escalation. It cannot create/update tickets or send support replies. Never claim a ticket, refund, dispatch or resolution occurred unless an authoritative record confirms it. Formal SLA and priority response-time mapping remain governed by Rule 174 Pending.

### Current Staging implementation boundary
As of 17 December 2026, Staging `saarthi-chat` v8 is ACTIVE with JWT verification and role-filtered curated data context. This is PARTIAL coverage, not a completed A–Z inventory or live end-to-end test. Customer, Partner and Admin SAARTHI switches remain OFF. The Gemini secret has not been independently verified and no live model response has been demonstrated. The implementation uses server-side Supabase access and curated context; independent least-privilege/RLS/field-mask and access-audit review remains required before Production.
