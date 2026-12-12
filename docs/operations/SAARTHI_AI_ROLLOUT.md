# TaskBuddy SAARTHI AI Provider and Rollout

**Decision:** OpenAI API, with a cost-tiered model route.
**Status:** SAARTHI schema and authenticated chat Edge Function are deployed to Supabase. OpenAI API key is still pending, so live model responses are not active. Founder/Admin login bootstrap is deployed; the updated UI is in the review branch pending build and production release.

## Model routing

- Customer and Partner assistants: `gpt-6-luna` for routine, bounded, high-volume conversations and text/image-capable document field extraction after privacy controls are approved.
- Founder/Admin assistant for Rahul Kumar: `gpt-6.2-sol` for operational analysis, multi-step reasoning and management conversations.
- Escalation is based on role and task class, not on an AI-generated claim of urgency.
- Official current pricing is published at https://developers.openai.com/api/docs/pricing. Prices change; re-check before launch. Current published standard rates show Luna at USD $0.10 input / $0.50 output per 1M tokens and Sol at USD $2 input / $10 output per 1M tokens.

## Secrets (never commit)

Configure in Supabase Edge Function Secrets:
- `OPENAI_API_KEY`: OpenAI project API key.
- `TASKBUDDY_ADMIN_USER_ID`: exact Supabase Auth UUID for Rahul Kumar's private Admin account.

The function also uses Supabase-provided `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Do not put an OpenAI key in an Android app, browser bundle, GitHub file, or chat message.

## Founder/Admin bootstrap (implemented in production)

- A one-time, private allowlist table is created with RLS enabled and no access for anon/authenticated clients.
- The existing Founder Google account was verified by the owner and its allowlist row was inserted directly into the production database; the account identifier is intentionally not committed to this public repository.
- The authenticated `bootstrap-founder-admin` Edge Function validates the caller's Supabase JWT, checks the private allowlist using the service role, adds only `app_metadata.taskbuddy_role=admin`, then removes the one-time allowlist row.
- The function is deployed with JWT verification enabled. The Founder app and Admin website login screens call it after Google sign-in, then refresh the session.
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
- Admin Google sign-in and bootstrap UI are committed to the review branch for Founder Android and Admin website; Android build workflow is queued. They are not yet in the live Cloudflare site.
- OpenAI API billing/key is not configured. `saarthi-chat` will return a clear provider-not-configured response until the key is added to Supabase Edge Function Secrets.
- Alert ingestion and KYC review functions are not yet deployed because their private ingestion secrets and trusted OCR/issuer worker are not configured.

## What this foundation provides

- One authenticated, role-scoped chat endpoint shared by all three apps.
- Per-user conversation and message history protected by RLS.
- Customer, Partner and Rahul/Admin system instructions with approval boundaries.
- Separate cost tiers for routine vs Admin reasoning.
- Admin-only alert records and KYC review metadata tables as backend foundations.

## Not yet implemented by this foundation

- Production activation of role-specific chat UIs: Customer and Partner still need trusted role provisioning; Founder/Admin and Admin website sign-in UI is in the review branch and awaiting successful build/release.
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
2. Add the OpenAI API key through Supabase Edge Function Secrets; never expose it to clients.
3. Verify Founder Google sign-in and one-time Admin bootstrap from the live app, then confirm the refreshed JWT contains the trusted Admin claim.
4. Add trusted Customer and Partner role provisioning, then test cross-role RLS isolation.
5. Connect authoritative business events, alert ingestion, push notifications and the trusted KYC OCR/issuer review pipeline.
6. Complete the Admin modules, audit logs, app telemetry and approval-gated controls.
7. Run the owner's app testing plus independent security/privacy review before production activation.
