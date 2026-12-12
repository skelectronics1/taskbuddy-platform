# SAARTHI work possible before OpenAI API billing

**Status: code prepared on a feature branch; not deployed.**

## Added foundations
- Internal alert ingestion endpoint protected by a server-side shared secret. It records evidence-backed alerts for the configured Admin UUID and explicitly reports push delivery as not configured.
- Partner KYC metadata review endpoint for a future trusted OCR/issuer worker. It compares normalized names and dates of birth across document metadata, flags expired/unreadable documents, and records issuer verification status.
- Permission hardening migration limits Admin alert edits to status fields and reserves final KYC decisions for an Admin.
- No raw images, full Aadhaar/PAN numbers, QR payloads, passwords, tokens or arbitrary OCR text are accepted or stored.

## Important limits
- This is a metadata review engine, not OCR. A trusted OCR/document upload and issuer/DigiLocker integration is still required.
- KYC endpoint is closed until TASKBUDDY_KYC_INGEST_SECRET is configured; only a trusted server worker may call it.
- Alert ingestion is closed until TASKBUDDY_INTERNAL_EVENT_SECRET is configured; only trusted backend event handlers may call it.
- Alerts are stored in-app only. Push provider/device-token registration is not configured.
- No booking, payment, refund, partner, or support event source is connected yet; do not claim real-time monitoring.
- Both migrations remain unapplied. The hardening migration depends on the base SAARTHI migration.
- SAARTHI chat expects app_metadata.taskbuddy_role, written only by trusted provisioning. Customer signup does not create this claim.
- OpenAI API remains unavailable until the owner funds the API project and stores OPENAI_API_KEY in Supabase Edge Function Secrets.

## Required server secrets (never commit or paste into chat)
- TASKBUDDY_INTERNAL_EVENT_SECRET — random high-entropy secret, at least 32 characters.
- TASKBUDDY_KYC_INGEST_SECRET — separate high-entropy secret, at least 32 characters.
- TASKBUDDY_ADMIN_USER_ID — Rahul Kumar's exact Supabase Auth UUID.
- OPENAI_API_KEY — OpenAI project key when billing is available.

## Deployment order
1. Validate identity/role provisioning and base SAARTHI migrations in a disposable Supabase database.
2. Apply base migration, then permissions-hardening migration.
3. Configure internal secrets and Admin UUID in Supabase Edge Function Secrets.
4. Deploy alert ingestion and KYC review endpoints with JWT disabled only because they use independent high-entropy server secrets. Never expose these secrets to mobile clients.
5. Deploy SAARTHI chat after OpenAI key and trusted role claims are ready.
6. Connect authoritative server-side business events and push delivery.
7. Integrate chat UIs into all Android apps and Admin website; test authorization boundaries before launch.

## Security follow-up
Supabase Auth leaked-password protection warning remains open. Enable it in Auth security settings before public launch. Review the identity foundation PR and test RLS with disposable customer, partner and admin users before applying any migrations.
