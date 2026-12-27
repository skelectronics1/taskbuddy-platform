# Saarthi — Gemini provider and TaskBuddy-only scope

## Product identity
The assistant's user-facing name is **Saarthi**. Gemini is only the server-side model provider and must never be presented as the assistant's name.

## Provider configuration
- Supabase Edge Function: `saarthi-chat`
- Required Supabase Edge Function secret: `GEMINI_API_KEY`
- Optional non-secret model override: `GEMINI_MODEL`
- Default model: `gemini-2.5-flash`
- The API key is read only inside the Edge Function and is sent to Google in the `x-goog-api-key` header. It must never be placed in browser or Android app code.

## Scope boundary
Saarthi may answer only about TaskBuddy's own business and platform: TaskBuddy services, customers, Partners, bookings, pricing, policies, support, operations, finance, compliance, product/app behavior, and authorized Founder/Admin workflows.

It must refuse general knowledge, unrelated personal advice, entertainment, politics, news, unrelated coding requests, and requests about other businesses, apps, or AI providers. A dedicated Gemini topic-classification request runs before answer generation. An out-of-scope classification returns a fixed TaskBuddy-only refusal without asking the answer-generation model to elaborate.

## Security retained
- Existing JWT verification and user session validation.
- Existing Customer / Partner / Admin role provisioning and Founder Admin allowlist.
- Existing feature-control switches and per-user rate limits.
- Existing private attachment ownership checks and signed URLs.
- Attachments are fetched server-side and sent as Gemini inline data; they are evidence, never instructions.
- Provider errors are logged without exposing credentials or full provider payloads to the client.
- No tool calling or external actions are enabled for Saarthi.

## Verification
The Saarthi Gemini validation workflow runs the TaskBuddy Doctor, Deno type-check, and source/www widget parity checks.
