# Saarthi Central KYC Controller & Head Control Center

Status: Founder-confirmed governance requirement; implementation specification added; provider-backed verification and runtime integration remain pending.
Date: 2026-12-28
Applies to: Partner KYC, post-approval Skills Verification, Saarthi, Admin Approval and Founder Control Center.

## 1. Authority hierarchy

1. **Founder / authorized Head Control Center** — highest operational oversight. Controls module availability, approved providers, workflow policy, threshold configuration, escalation routing, pause/resume and audit review within granted permissions.
2. **Saarthi Central KYC Controller** — coordinates the KYC workflow, collects signed/structured outputs from verification modules, checks completeness, consolidates the report, tracks exceptions and submits eligible cases to Admin.
3. **Specialist verification modules** — document capture and OCR, QR decoding and issuer/source validation, duplicate screening, face liveness/anti-spoof, 1:1 face comparison, cross-document consistency and exception monitoring.
4. **Authorized Admin reviewer** — reviews the consolidated evidence and makes the final human approval decision under the existing Founder/Admin authorization policy.

No Saarthi component, model, provider or automated rule may grant final KYC approval, activate a Partner, silently override a failed check, or supersede Founder/Admin authority.

## 2. Saarthi Controller responsibilities

- Create and maintain one versioned KYC case/report per Partner enrollment.
- Enforce the configured capture and verification sequence: Aadhaar front/back, PAN, Driving Licence, live-face enrollment, duplicate screening and Admin review. Skills verification remains a separate post-account-approval workflow.
- Dispatch only supported checks to configured, enabled providers and bind each response to the correct Partner, enrollment version, document and capture session.
- Validate provider response schema, provenance, timestamps, correlation identifiers and idempotency before accepting a result.
- Normalize module outcomes to: `verified`, `mismatch`, `inconclusive`, `manual_review`, `provider_unavailable`, `not_checked`, or `not_applicable`.
- Never translate `not_checked`, missing evidence, provider timeout or unsupported QR into `verified`.
- Reconcile OCR fields, QR/source evidence, duplicate signals, liveness and 1:1 face-match outputs, and document-to-document consistency.
- Produce a complete, versioned Admin report with evidence references, provider/version, confidence or score where supplied, timestamps, mismatch explanations, unresolved exceptions and audit trail.
- Route incomplete, conflicting, duplicate, inconclusive or unavailable-provider cases to the appropriate Admin queue; request recapture only through the approved workflow.
- Notify the Partner of next steps without exposing other users' private data or internal fraud signals.
- Keep all actions idempotent and deduplicate repeated events/notifications.

## 3. Specialist module contracts

Every module must return a structured, server-verifiable result with at least:
- `case_id`, `enrollment_id`, `enrollment_version`, `document_type` or `check_type`;
- `status`, `provider_id`, `provider_version`, `checked_at`, `correlation_id`;
- evidence/reference identifiers and a concise machine-readable reason code;
- confidence/score and threshold metadata only where the provider actually supplies them;
- integrity/authenticity metadata appropriate to the check.

### QR and document authenticity
QR decoding must be deterministic. Authenticity requires supported issuer signature/certificate validation or an authorized source verification path. A visually plausible QR, OCR text or model judgement is not proof. QR absence or unsupported format is `not_applicable`/alternate review, not a fabricated pass. PAN/DL QR checks are conditional on document version and supported source.

### Face authentication
Use a dedicated liveness/anti-spoof engine followed by a 1:1 comparison between the fresh live capture and the authorized KYC photo reference. General-purpose Saarthi image reasoning is not a biometric verifier. A mismatch is a review signal, not automatic rejection/deactivation. Retain the existing maximum-three-attempts then Admin-review policy. Face-auth at subsequent app login remains Feature-Control-Center default OFF unless separately authorized.

### Duplicate screening
Use privacy-preserving normalized identifiers (keyed HMAC/tokenized references) from trusted extraction/provider outputs. Distinguish same-account reuse, cross-account exact duplicate and possible match. Do not store raw Aadhaar/PAN/DL identifiers in fingerprint tables. Route matches to authorized Admin with evidence and audit; do not reveal another Partner's identity.

## 4. Consolidated Admin report

Required sections:
1. Enrollment and Partner reference, version and current workflow state.
2. Document inventory and capture-session provenance.
3. Extracted fields and field-level OCR confidence/status.
4. QR decode plus issuer/signature/authorized-source validation result.
5. Duplicate-screening result and match classification.
6. Live-face liveness and 1:1 comparison result, attempts and reference metadata.
7. Cross-document consistency matrix and all mismatches.
8. Provider availability, unsupported checks and manual-review reasons.
9. Saarthi summary/recommendation, clearly separated from verified facts.
10. Reviewer decision, reason, notes, actor and immutable audit events.

The report must clearly label facts, provider results, model-generated summaries and recommendations separately.

## 5. Head Control Center controls

The Founder / authorized Head role may:
- enable/disable an approved module or provider;
- select among pre-approved provider configurations;
- configure policy-bounded thresholds, attempt limits and escalation destinations;
- pause/resume all KYC processing or a specific module;
- inspect queue health, provider failures, stuck cases, mismatch trends and audit history;
- route a case for secondary review or authorize a documented exception within delegated policy;
- view configuration history and roll back to a prior approved configuration.

Controls must be server-enforced and role-scoped. The UI must not be treated as an authorization boundary. Changes require authorization, reason, before/after values, actor, timestamp and audit event. Provider secrets remain server-side and must never be exposed to apps, Saarthi prompts or Admin UI.

## 6. Final decision and fail-closed rules

- Saarthi submits a case to Admin only when required evidence and required provider outcomes are present; otherwise it submits to an exception/manual-review queue.
- Admin/Founder remains responsible for final approve, reject or request-more-evidence decisions.
- A face mismatch, low confidence, duplicate signal or provider outage must not cause autonomous Partner rejection, suspension or deactivation.
- Approval and Partner activation remain separate policy-controlled server actions.
- Any override requires an authorized human, a reason and an immutable audit record.
- Approved identity fields are populated from canonical verified backend records and remain non-editable by the Partner, consistent with the existing KYC policy.

## 7. Security, privacy and retention

Apply least privilege, private evidence storage, short-lived evidence access, masking, access logs, consent and purpose limitation. Do not expose raw identity identifiers in logs or reports. Follow applicable lawful retention requirements and the existing approved post-approval deletion workflow; legal holds and mandatory records take precedence. Keep biometric references/templates to the minimum necessary and do not claim biometric compliance without provider and legal review.

## 8. Runtime implementation and release gates

This specification does not itself make provider verification live. Before production activation:
1. Integrate and contract-test an approved OCR/QR/source verification provider.
2. Integrate a dedicated liveness/anti-spoof and 1:1 biometric provider.
3. Configure protected provider credentials and signing/HMAC secrets server-side.
4. Wire trusted extracted identifiers into duplicate fingerprint registration and test same-account/cross-account/possible-match paths.
5. Implement server-side controller orchestration, report persistence, queue routing, Head controls and immutable audit events.
6. Add negative tests for missing, stale, malformed, replayed, cross-enrollment and provider-unavailable results.
7. Verify Admin report rendering and authorization with role-specific tests.
8. Run security, migration, Edge Function, Android and physical-device QA.
9. Keep provider switches OFF until all gates pass and authorized production rollout is approved.

Current PR #61 acceptance gates remain in force: OCR/QR and face/liveness providers are not connected, duplicate fingerprint OCR wiring is incomplete, and DigiLocker is only a future adapter path. No production migration or Edge Function deployment is authorized by this document.
