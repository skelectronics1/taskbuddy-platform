# Saarthi First-Party KYC & Skills Verification Controller

Status: Founder-confirmed architecture; backend foundations are being added on the PR branch. Production runtime, model deployment and device acceptance remain pending.
Date: 2026-12-28
Applies to: Partner KYC, Partner Skills Verification, Saarthi, Admin Approval and Founder/Head Control Center.

## 1. No third-party verification SaaS dependency

TaskBuddy will not depend on paid/third-party KYC, OCR, QR, document authenticity or face-verification SaaS providers. Verification components are to be self-hosted and operated within TaskBuddy-controlled infrastructure. Saarthi is the central workflow coordinator and reasoning assistant; specialist deterministic/security components remain responsible for cryptographic and biometric evidence.

First-party components:
- OCR and document parser: self-hosted OCR engine plus document-specific parsing/field normalization and quality checks.
- QR decoder: deterministic QR/barcode decoding library, format/version detection and payload parser.
- Issuer authenticity: local cryptographic signature verification against official issuer public certificates/trust material obtained from official sources, with certificate validity, key rotation, revocation and algorithm policy. Never infer signature validity from image appearance or model output.
- Document checks: tamper/quality heuristics, cross-field consistency and document-version rules. Heuristics are risk signals, not proof of issuer authenticity.
- Duplicate screening: keyed HMAC/tokenized identifiers and privacy-preserving exact/possible-match checks.
- Face: self-hosted dedicated liveness/anti-spoof model and 1:1 biometric comparison service, isolated from general-purpose LLM image reasoning.
- Saarthi Controller: orchestrates jobs, checks evidence provenance, consolidates results, creates reports and routes exceptions.

No external verifier API is a mandatory runtime dependency. Official issuer public certificates, revocation/trust lists and lawful official public verification resources may be refreshed from official sources. Access-controlled government records must not be scraped, bypassed or accessed without authorization/consent. DigiLocker requester integration is optional future capability and requires formal onboarding/credentials; it is not assumed available.

## 2. Authority hierarchy

1. Founder / authorized Head Control Center — top operational oversight; controls module availability, approved model builds, policy thresholds, pause/resume, routing and audit review within delegated permissions.
2. Saarthi Central Controller — coordinates the workflow, validates module outputs, consolidates reports and routes cases.
3. First-party verification modules — OCR, QR decode, issuer signature verification, duplicate screening, liveness/anti-spoof, 1:1 face match and cross-document consistency.
4. Authorized Admin reviewer — makes the final KYC decision and independently grants exact Partner service skills.

Neither Saarthi nor any model/module may approve KYC, activate a Partner, or grant service skills.

## 3. Evidence statuses and result contract

Normalize outcomes to `verified`, `mismatch`, `inconclusive`, `manual_review`, `provider_unavailable` (internal component unavailable), `not_checked`, or `not_applicable`.

Each result must include case/enrollment/version, document/check type, module and model/library version, status, timestamp, correlation/idempotency key, evidence reference, machine-readable reason, and confidence/score only where meaningful. Cryptographic results must additionally include algorithm, issuer/key identifier, certificate fingerprint, trust-chain result and validity/revocation evaluation. Face results must include liveness and 1:1 match as separate outcomes, model version, calibrated threshold, attempt count and reference IDs—not raw biometric payloads in logs.

A model confidence score is never a substitute for a cryptographic signature or authoritative issuer record. Unsupported formats and unavailable official trust material are inconclusive/manual review, never verified.

## 4. Document workflow

Founder-confirmed operating split (28 Dec 2026):
- Saarthi performs first-party OCR wherever the self-hosted runtime can reliably process the captured document; it returns extracted fields, confidence and mismatch flags. OCR runtime availability is a separate release gate and must never be inferred from a saved image.
- Admin manually validates Aadhaar QR using the official UIDAI Aadhaar QR Scanner and records the result/reference in the canonical KYC case. Until recorded, QR status remains pending/manual review. Google Search or Google Lens output alone is not authenticity proof.
- Admin may record QR as not present/not supported where the specific document/version does not provide a supported QR.
- Face capture is Saarthi-guided and consented: randomized on-screen/voice actions (center, up/down/left/right, mouth open/close where supported), framing/lighting checks and a short capture session. The dedicated self-hosted face engine—not the LLM—performs anti-spoof/liveness and 1:1 biometric matching. No inch-by-inch facial map or physical measurements are generated. Prefer a protected encrypted template/reference and minimal metadata; raw video is not retained by default.

- Capture Aadhaar front/back, PAN and Driving Licence through the in-app camera; no gallery import for new captures.
- OCR extracts only the required fields and reports per-field confidence; preserve the source crop/reference and normalized values with masking.
- QR decoding is deterministic. Where a supported secure QR exists, verify the issuer signature using official trust material. Aadhaar secure QR is digitally signed by UIDAI; legacy/unsupported QR formats must not be treated as equivalent secure QR. PAN/DL QR support depends on the exact document version.
- Compare OCR fields with signed QR fields and across documents. Mismatches become explicit review items.
- Online official-source checks are performed only where a lawful public endpoint or approved consent-based route exists; no login bypass, scraping or fabricated “live check”.
- Duplicate screening uses keyed HMAC/tokenized identifiers from trusted extraction output. Never store full Aadhaar/PAN/DL numbers in fingerprints.
- Face enrollment runs dedicated liveness/anti-spoof, then 1:1 matching against authorized document photo references. General LLM visual similarity is not authentication. Three attempts then Admin review; mismatch is not automatic rejection.
- Missing, unreadable, unsupported, inconclusive or unavailable checks route to recapture/manual review.

## 5. Skills Verification and Admin-granted eligibility

Skills is a separate post-core-KYC/account-approval workflow and is also exposed in Partner Profile.
- Partner submits skill claims and supporting certificates/licences/marksheets/experience evidence through the in-app camera.
- The same first-party OCR, QR/signature, issuer-source, duplicate, consistency and exception pipeline applies where technically supported.
- Saarthi creates a separate versioned Skills report and sends it to Admin.
- Admin reviews each submitted skill and chooses the exact service skill(s) and service categories to grant to that Partner. Admin may grant a subset, require training/practical assessment, set validity, suspend, resume or revoke.
- A document being uploaded, OCR-read, or even marked document-approved does not itself grant job eligibility.
- Only active, unexpired Admin skill grants can satisfy specialist booking eligibility. Matching is enforced server-side; UI-only checks are insufficient.
- Every grant/change records Admin actor, reason, timestamp, source evidence and before/after state. Partner can view their own approved skills and status, but cannot grant/edit them.

## 6. Saarthi consolidated Admin report

Separate verified facts, OCR/model observations, cryptographic validation, biometric outputs, duplicate signals, Saarthi summary and Admin decision. Include document inventory, extracted fields/confidence, QR/signature evidence, official-source status, duplicate result, liveness and face-match results, cross-document consistency, unresolved exceptions, component versions, timestamps and audit trail. For Skills, include each claimed skill, evidence, training/practical requirements and the exact Admin-granted skill set.

## 7. Head Control Center

Founder/authorized Head controls:
- Enable/disable/pause each first-party module and workflow.
- Approve/roll back self-hosted model/library builds and threshold configurations.
- Configure allowed document versions, issuer trust material update policy, retry/attempt limits and manual-review routing.
- Inspect queues, failures, false-positive trends, latency, resource usage and audit.
- Pause all KYC/Skills processing or one module during suspected compromise.
All controls are server-enforced and audited. UI is not an authorization boundary. Secrets, HMAC keys and biometric references are never exposed to apps or prompts.

## 8. Privacy and security

Least privilege, private storage, short-lived evidence access, masking, consent, purpose limitation, encryption and access logs are mandatory. Keep biometric templates/references minimal and separate. Never retain raw biometric or identity values in application logs. Follow applicable Indian law, UIDAI restrictions and approved retention/legal-hold policy. No Aadhaar authentication or access to CIDR is implied by offline QR decoding.

## 9. Release gates

Current branch changes establish report/control data foundations and Admin skill-grant enforcement. Still required before claiming completion: deploy and harden self-hosted OCR/QR/signature/face components; source official trust material and implement key rotation/revocation; wire trusted OCR output to HMAC duplicate checks; build Head Control Center and Admin per-skill grant UI; connect Partner Profile Skills status; implement model monitoring and fail-safe fallback; add adversarial/negative tests; run security, migration, Edge Function, Android and physical-device QA. Nothing is production-live until migrations/functions are deployed and verified.