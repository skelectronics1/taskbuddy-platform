# SAR-086 — Post-Approval Partner Skills Verification

**Status:** Confirmed  
**Implementation status:** Camera capture and document workflow foundation exist on the PR branch; Admin skill-grant database enforcement added; Admin UI, self-hosted verification runtime and end-to-end QA remain pending.

## Sequence

1. Partner completes core KYC and authorized Admin approves the Partner account.
2. Partner opens Profile → Skill Verification.
3. Partner submits claimed skills and captures supporting education marksheets, certificates, licences and experience evidence using the in-app camera only.
4. TaskBuddy's self-hosted OCR/document parser, deterministic QR decoder, issuer signature validator, duplicate screening and consistency checks run where supported. Dedicated self-hosted face liveness/1:1 match is used only where identity/photo comparison is relevant.
5. Saarthi consolidates a separate Skills Verification report and routes it to authorized Admin.
6. Admin reviews each claimed skill and chooses exactly which skill names/service categories to grant to this Partner. Admin may grant a subset, request more evidence, require training/practical assessment, set validity, suspend, resume or revoke.
7. The exact Admin-granted skills are stored as active grants with actor, reason, timestamp, source evidence and audit history. Only active and unexpired grants can satisfy server-side specialist booking eligibility.

## Rules

- Skills is separate from Personal KYC and is available after core Partner account approval.
- A certificate, OCR pass, QR decode or document approval never automatically grants a service skill.
- Partner cannot self-approve, edit, add or broaden granted skills.
- Admin controls exact skill names and service categories granted to each Partner.
- Matching and booking acceptance must enforce Admin grants server-side, not trust UI labels or submitted documents.
- Eligibility also requires relevant TaskBuddy training, practical assessment and current service prerequisites where configured.
- No gallery/file-picker uploads for new evidence.
- Unsupported QR/document versions, unavailable official trust material, low confidence, missing/illegible evidence or mismatch route to inconclusive/manual review; never fabricate verification.
- All Admin grant, suspend, resume, revoke and expiry actions are audited.
- Partner sees their own granted skills and status only.

## Evidence retention

After an authorized Admin approves a Skill document, its private image is queued for deletion using the same audited retention worker as KYC evidence. Retain only legally necessary approved fields, masked references and review metadata. A legal hold may pause deletion; failed deletion jobs remain visible for Founder retry.
