# TaskBuddy SAARTHI AI Provider and Rollout

**Decision (17 Dec 2026):** Gemini API is the internal model provider; the user-facing product/persona name is SAARTHI. Never disclose the provider name to Customers or Partners.
**Current Staging status:** `saarthi-chat` Edge Function v8 is ACTIVE with `verify_jwt=true`. It uses the Gemini `gemini-3.8-flash` route and role-scoped curated read-only TaskBuddy context. All four SAARTHI feature switches remain OFF. No live Gemini response has been verified, and the presence of `GEMINI_API_KEY` has not been independently inspected. No Production deployment or paid AI billing was activated by this work.

> Historical note: the OpenAI provider/model plan below is superseded by the 17 December Gemini decision. Do not configure or use the legacy OpenAI keys/models for the current Staging implementation.

## Current model route

- Staging currently routes Customer, Partner and allowlisted Founder/Admin requests to Gemini `gemini-3.8-flash`.
- Gemini is an internal provider only; every user-facing app and response identifies the assistant as SAARTHI.
- Model/provider pricing and quotas must be checked before any paid billing activation. No billing or model spend was enabled by the current Staging code change.

## Secrets (never commit)

Configure in Supabase Staging Edge Function Secrets:
- `GEMINI_API_KEY`: Gemini API key. Never commit it or place it in an Android/browser bundle.
- `TASKBUDDY_ADMIN_USER_ID`: exact allowlisted Supabase Auth UUID for the private Founder/Admin account.

The current Staging function sends the Gemini key in the `x-goog-api-key` request header, not the URL. Secret presence/value is not independently verified by this audit.

The function also uses Supabase-provided `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Do not put a Gemini key or any server credential in an Android app, browser bundle, GitHub file, or chat message.

## Founder/Admin bootstrap (implemented in production)

- A one-time, private allowlist table is created with RLS enabled and no access for anon/authenticated clients.
- The existing Founder Google account was verified by the owner and its allowlist row was inserted directly into the production database; the account identifier is intentionally not committed to this public repository.
- The authenticated `bootstrap-founder-admin` Edge Function validates the caller's Supabase JWT, checks the private allowlist using the service role, adds only `app_metadata.taskbuddy_role=admin`, then removes the one-time allowlist row.
- The function is deployed with JWT verification enabled. The private Founder/Admin Android app calls it after authorized sign-in when required.
- This bootstrap does not create Partner/customer roles and does not replace the full permission/RLS review. The Admin workspace remains a foundation until the remaining business modules are connected and tested.

## Authorization prerequisite

The Edge Function expects a trusted server-provisioned Auth app-metadata claim:
`app_metadata.taskbuddy_role` = `customer`, `partner`, or `admin`.
Users must never be able to set this claim through editable user metadata or signup input. Admin calls additionally require the authenticated UUID to match `TASKBUDDY_ADMIN_USER_ID`. Until the trusted role provisioning/RLS foundation is implemented and tested, the function must fail closed.

## Deployment status (12 December 2026)

- Production Supabase schema: SAARTHI conversations, messages, alerts and Partner KYC review metadata tables are created with RLS enabled.
- Production RLS verification: all five SAARTHI/allowlist tables have RLS enabled; anon has no SELECT privilege; the one-time Founder allowlist table has no SELECT privilege for authenticated clients.
- Production Edge Functions: `bootstrap-founder-admin` and `saarthi-chat` are active with JWT verification enabled.
- Founder/Admin bootstrap: one account is allowlisted in a private table. The function can promote only the signed-in allowlisted account, preserves existing app metadata, then removes the one-time allowlist entry.
- Founder/Admin access uses the approved private User ID/password flow; Google sign-in is disabled. Staging login still requires a provisioned, allowlisted Founder identity and physical-device test.
- `GEMINI_API_KEY` presence is not independently verified. The function is deployed, but all SAARTHI switches remain OFF, so no live Gemini response has been tested.
- Alert ingestion and KYC review functions are not yet deployed because their private ingestion secrets and trusted OCR/issuer worker are not configured.

## What this foundation provides

- One authenticated, role-scoped chat endpoint shared by all three apps.
- Per-user conversation and message history protected by RLS.
- Customer, Partner and Rahul/Admin system instructions with approval boundaries.
- Separate cost tiers for routine vs Admin reasoning.
- Admin-only alert records and KYC review metadata tables as backend foundations.

## Not yet implemented by this foundation

- Production activation of role-specific chat UIs: Customer and Partner require trusted role provisioning; Founder/Admin sign-in UI is part of the private Android app and awaits successful build/release.
- Trusted role provisioning and full Admin permission model.
- Event ingestion from booking, payments, refunds, support, safety, app telemetry and Partner lifecycle.
- Real-time alert generation and push notification delivery to Rahul.
- KYC upload/consent flow, OCR/image review, duplicate detection, authoritative issuer/QR/DigiLocker verification, human review queue and retention/deletion workflow.
- Native Android build, release signing, APK/AAB and end-to-end testing.

## KYC safety and correctness

AI extraction/mismatch detection is advisory. A QR scan alone is not proof of authenticity. Use issuer/DigiLocker verification only through approved APIs and consented flows. Do not store raw Aadhaar/PAN images or full document numbers in the review metadata tables. Minimize extracted fields, encrypt any separately approved document storage, record access, and define retention/deletion before onboarding. AI must not automatically approve/reject a Partner or make safety decisions.

## Admin alerts

Alerts must be evidence-backed and generated from connected authoritative events. Every alert should include category, severity, source record, time window, affected role/module, confidence, recommendation and status. In-app alerts can be stored in `saarthi_alerts`; push delivery requires a separate verified notification provider/device-token implementation. No alerts should be fabricated when a module is not connected.

## Rollout order

1. Finish the queued Android/Admin asset build and resolve any failures.
2. Verify `GEMINI_API_KEY` is configured in Staging Edge Function Secrets without revealing its value; do not enable paid billing without approval.
3. Provision the authorized Founder Staging identity through the secure bootstrap path; test User ID/password login and recovery, then verify the refreshed JWT and allowlist. Google sign-in remains disabled.
4. Add trusted Customer and Partner role provisioning, then test cross-role RLS isolation.
5. Connect authoritative business events, alert ingestion, push notifications and the trusted KYC OCR/issuer review pipeline.
6. Complete the Admin modules, audit logs, app telemetry and approval-gated controls.
7. Run the owner's app testing plus independent security/privacy review before production activation.


## 17 December 2026 — Staging role-context and support update

- `saarthi-chat` v8 reads curated role-scoped records: Customer own profile/bookings/support/wallet/catalog; Partner own profile/assigned bookings/support/ledger/payout/cash/KYC status; allowlisted Founder company counts plus topic-relevant support, bookings, finance, KYC and technical events.
- Customer/Partner ticket reads and message reads are scoped to the signed-in user and requester role; Partner booking reads are filtered to assigned `partner_user_id`. Founder-wide reads require the existing allowlist.
- SAARTHI is strictly read-only. It cannot create or update support tickets, send replies, change ticket state, issue refunds, alter settings or perform other business mutations. Existing Customer/Partner support forms and Admin Support Desk remain the official ticket workflow.
- The Admin Support Desk prioritizes unresolved tickets and urgent/high priority ahead of normal/low. Formal SLA and response-time targets remain Pending under Rule 174.
- Current retrieval is curated and partial. Complete A–Z table inventory, least-privilege database views/RPCs, data-access audit events, cross-role negative tests and live response testing remain pending.
- All SAARTHI switches remain OFF. Do not activate until key presence, role tests, privacy checks and separate Founder acceptance are complete.
