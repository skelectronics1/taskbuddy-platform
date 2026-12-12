# TaskBuddy SAARTHI AI Provider and Rollout

**Decision:** OpenAI API, with a cost-tiered model route.
**Status:** Implementation foundation proposed in a review branch. Not deployed.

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

## What this foundation provides

- One authenticated, role-scoped chat endpoint shared by all three apps.
- Per-user conversation and message history protected by RLS.
- Customer, Partner and Rahul/Admin system instructions with approval boundaries.
- Separate cost tiers for routine vs Admin reasoning.
- Admin-only alert records and KYC review metadata tables as backend foundations.

## Not yet implemented by this foundation

- Frontend chat UI in Customer, Partner, Founder/Admin Android app and Admin website.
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

1. Review and validate the role/RLS migration and trusted role provisioning.
2. Apply the SAARTHI schema migration in a disposable environment and run RLS tests.
3. Configure the two server-side secrets; never expose them to clients.
4. Deploy the Edge Function and test customer/partner/admin isolation.
5. Add the three role-specific app UIs and Admin website UI.
6. Connect authoritative business events, alerts, push notifications and KYC review pipeline.
7. Run the owner's app testing and security/privacy review before production activation.
