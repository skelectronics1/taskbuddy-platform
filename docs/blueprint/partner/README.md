# Partner Blueprint

| Rule ID | Rule | Status | Backend |
|---|---|---|---|
| SAR-085 | Partner KYC & Identity Verification | Confirmed | PR #61 foundation; PostgreSQL migration/guard CI passes; OCR/QR/face provider and live fingerprint invocation pending |
| SAR-086 | Post-Approval Skills Verification | Confirmed | PR #61 foundation; PostgreSQL migration/guard CI passes; provider-backed extraction and device acceptance pending |

Rule precedence: latest Confirmed rule supersedes conflicting older notes. This folder is the canonical Partner rule record for these workflows.

## Release gates

- KYC migration and duplicate-screening RPC are tested against disposable PostgreSQL in CI; they are not applied to Production.
- Document capture currently routes to Admin manual review because no authorized OCR/QR/face verifier is connected. Never mark a capture verified solely because its image uploaded.
- Duplicate fingerprint screening is database-ready and restricted to server/service-role execution. It becomes end-to-end only after the trusted verifier supplies normalized identifiers and the server-only HMAC key is configured.
- DigiLocker is an adapter-ready path, not a live integration; provider contract, scopes, credentials and consent flow remain external prerequisites.
- Customer/Partner visual experience CSS and APK CI do not replace physical-device QA, sound-cue acceptance or full 3D asset work.
