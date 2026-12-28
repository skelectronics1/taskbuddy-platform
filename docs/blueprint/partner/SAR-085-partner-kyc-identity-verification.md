# SAR-085 — Partner KYC & Identity Verification

**Status:** Confirmed  
**Implementation status:** Backend foundation in PR #61; end-to-end acceptance pending  
**Workflow owner:** Founder Admin / authorized KYC reviewers

## Required sequence

1. Aadhaar front capture.
2. Aadhaar back capture.
3. PAN front capture.
4. Driving Licence front capture.
5. Live face enrollment with liveness.
6. Cross-document photo comparison against the live face.
7. Admin review and final approval.
8. On approval, server synchronizes verified identity into the Partner Profile.

A document stage must not be skipped. Aadhaar front and back must both be reviewed and verified before PAN; PAN before Driving Licence; all three documents before face enrollment; face enrollment before Admin review.

## Capture and extraction

- New identity evidence is captured from the in-app mobile camera. Gallery/file-picker upload is not an accepted KYC path.
- Use private storage and server-issued, short-lived, one-time upload sessions.
- Aadhaar: extract legal name, father's name only when present, gender, date of birth and full address. Compare OCR with QR data where the document QR supports it.
- PAN: extract legal name, father's name only when present, date of birth and masked identifier. QR is checked only when supported by that PAN document version.
- Driving Licence: extract name, father's name/address/date of birth where visible, masked licence number, issue/expiry dates and vehicle classes.
- Never invent missing fields. Low-confidence, illegible, unavailable, unsupported or conflicting evidence is explicitly flagged for re-capture or human review.
- Aadhaar full number and full PAN are not to be stored in application logs or extracted JSON. Store masked identifiers and minimum required verification metadata only.

## OCR and QR responsibility split (Founder-confirmed 28 Dec 2026)

- Saarthi performs OCR wherever technically supported by the deployed first-party OCR runtime. It extracts only required fields, attaches per-field confidence, compares document text with other trusted captured data, and flags uncertainty/mismatch.
- OCR is an assistive extraction/check, not issuer authenticity. Until an OCR runtime is deployed and acceptance-tested, records remain `not_checked` / `inconclusive`; the UI must not claim OCR is active merely because a capture exists.
- Admin manually scans the Aadhaar QR with the official UIDAI Aadhaar QR Scanner. Admin records the result in the KYC case, including a concise scanner outcome/reference in the review note. Only an Admin-recorded official scanner result may be marked valid. Google Search, Google Lens text, OCR, or visual inspection alone cannot establish QR authenticity.
- If a document has no supported QR, Admin records `not_present` or `not_supported`; do not fabricate a successful QR check.
- Saarthi consolidates OCR facts, confidence, mismatches and the Admin-recorded QR status into the versioned KYC report. Final approval remains with authorized Admin.

## Face verification

- Saarthi guides the Partner through a consented live camera session using randomized spoken/on-screen actions: center face, look up/down/left/right, and open/close mouth where supported and appropriate. It checks framing, lighting, blur and action completion, and provides patient step-by-step instructions.
- Capture a short liveness session only for processing by the dedicated self-hosted verifier. Do not retain raw video by default; retain only a protected verification reference, model/version, liveness outcome, score/threshold metadata and audit evidence, subject to consent and retention policy.
- Compare the live face with Aadhaar, PAN and Driving Licence portraits separately.
- Liveness and face similarity are distinct results.
- Mismatch is a review signal, not an automatic rejection.
- Initial attempt plus two retries (three total). After the third unsuccessful attempt, route to Admin Review; never auto-reject or deactivate.
- Final approval requires a valid liveness result, a face reference from an approved verifier, and a result for each document portrait. A mismatch requires an explicit Admin review note.
- No inch-by-inch facial map or physical facial measurement is created. Use a purpose-limited encrypted biometric template/reference for 1:1 matching, protected by strict access controls and retention/deletion rules. Never store a biometric template in plaintext.
- A general AI/LLM may guide the capture and summarize verifier output, but cannot itself establish liveness or identity. A dedicated self-hosted anti-spoof/liveness and 1:1 matching engine must return authoritative machine results. Until deployed and tested, status remains pending/manual review.
- Partner Face Authentication is a separate Admin-controlled feature. Its Feature Control Center entry defaults OFF and remains locked until the liveness/face verifier and app-entry enforcement are fully integrated and tested.

## Partner Profile identity fields

After final approval, the server populates the Partner Profile from the approved KYC record:
- Display/legal name
- Father's name when present in the source
- Date of birth
- Gender
- Full residential address, city and state

These fields are read-only for the Partner and cannot be changed through client API updates. Corrections require a controlled re-capture/re-verification and Admin review. The profile must not accept user-entered values as verified identity.

## Admin review

Admin review must expose per-document OCR fields, masked identifiers, QR/source status, confidence, mismatch flags, face comparison results, liveness result, capture/session references, timestamps and audit history. Sensitive documents are visible only to authorized KYC reviewers and the Founder/Admin according to least-privilege policy.

## Retention and privacy

After final approval, document images should be deleted from operational storage when the applicable legal retention schedule permits. Retain only approved extracted fields, masked identifiers, provider references/digests, review decisions and necessary audit metadata. Legal holds and statutory retention override automated deletion. Re-verification requires fresh capture; deleted document images are not recovered.

## DigiLocker / future verifier integration

The workflow is provider-neutral. A future DigiLocker integration must use:
- A provider adapter behind the same KYC enrollment workflow.
- Explicit, purpose-specific consent and versioned consent records.
- OAuth/state/nonce validation, PKCE where supported, strict redirect allowlists and short-lived server-side token handling.
- Provider document references and verification digests only; never commit or persist OAuth access/refresh tokens in application tables.
- Normalized field mapping into the same OCR/source/QR/face review model.
- Provider unavailable/unsupported/mismatch states that route to retry or human review, never false verification.

DigiLocker API availability, permitted scopes, issuer/document coverage and provider terms must be confirmed when the integration is contracted. The current schema is an adapter foundation, not an active DigiLocker connection.

## Duplicate document and identity screening

- Before an enrollment can progress, the server must compare normalized document identifiers and identity bundles against prior authorized TaskBuddy submissions.
- Store keyed HMAC-SHA-256 fingerprints only; never store raw Aadhaar/PAN/DL identifiers or log them. The HMAC key is a server-only secret and must be rotated under an audited key-version strategy.
- Exact matches are recorded with a non-identifying opaque reference and an explicit scope (`same_partner` or `cross_partner`). The applicant receives only a generic blocked/manual-review outcome; another Partner's identity is never disclosed.
- Exact reuse blocks progression and routes the current enrollment to authorized Admin review. Possible matches and cross-document conflicts are review signals, not autonomous rejection.
- The database RPC and disposable PostgreSQL assertions cover exact-match screening, service-role-only execution, and opaque cross-account references. The live KYC Edge Function does not yet extract OCR identifiers or invoke this RPC; screening is therefore not end-to-end active until an authorized OCR/provider adapter and server HMAC secret are configured and tested.

## Non-negotiable gates

- Core Partner account remains pending until Founder/Admin approves KYC and all current activation checks pass.
- No direct client write to verified identity fields.
- No automatic rejection based solely on OCR/face mismatch or AI confidence.
- Bank account and UPI ID are configured later in Profile after account approval; they are not part of initial KYC and do not block KYC approval.
- Payout activation may separately require a verified payout method.
