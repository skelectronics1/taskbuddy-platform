# SAR-086 — Post-Approval Partner Skills Verification

**Status:** Confirmed  
**Implementation status:** Backend gate foundation in PR #61; end-to-end acceptance pending

## Sequence

1. Partner completes core KYC.
2. Founder/Admin approves the Partner account.
3. Partner opens Profile / Skills.
4. Partner captures education marksheets and skill certificates through the in-app camera only.
5. AI quality/OCR/source/QR checks are performed where a supported verifier exists.
6. Authorized Admin reviews extracted fields, document evidence, confidence, mismatch and source status.
7. Approved skills are recorded with reviewer, timestamp and audit trail.

## Rules

- Skill and certificate submission is a separate post-account-approval stage.
- A certificate does not automatically grant service eligibility.
- Eligibility still requires the relevant approved skill, TaskBuddy training, practical assessment and current service rules.
- No gallery/file-picker uploads for new skill evidence.
- Missing/illegible documents, unsupported QR/document versions, provider outages and low-confidence results must be surfaced, not fabricated.
- Skills cannot be used to bypass service eligibility or training prerequisites.
- Admin approval/rejection must be explicit and auditable.
