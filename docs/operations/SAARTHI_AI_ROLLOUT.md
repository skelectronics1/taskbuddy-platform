# TaskBuddy SAARTHI AI Provider and Rollout

**Provider decision:** Google Gemini Developer API (server-side only).  
**Primary model:** `gemini-3.8-flash` for Customer, Partner and Founder/Admin chat.  
**Status:** SAARTHI authenticated chat foundation is deployed to Supabase, but live provider responses require a valid `GEMINI_API_KEY` in Supabase Edge Function Secrets and a verified deployment of the Gemini-backed function.

## Gemini API configuration

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey). Google documents the key creation and server-side environment-variable setup in its [Gemini API getting-started guide](https://ai.google.dev/gemini-api/docs/get-started).

Add this secret in Supabase Dashboard → Project Settings → Edge Functions → Secrets:

- `GEMINI_API_KEY`: Gemini Developer API key.

Do not put this key in GitHub source, Cloudflare Pages variables, Android assets, browser JavaScript, or chat. Do not commit it. If a key is ever exposed, revoke it in Google AI Studio and create a replacement.

Supabase-provided `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` remain server-managed Edge Function environment variables. `TASKBUDDY_ADMIN_USER_ID` remains required for private Admin assistant access.

## Request architecture

- The authenticated `saarthi-chat` Edge Function validates Supabase JWT, trusted `app_metadata` role, Admin UUID allowlist, Founder feature switches, role switches and per-user rate limits before contacting Gemini.
- Gemini calls use the `x-goog-api-key` header from Edge Function Secrets.
- Conversation history remains in TaskBuddy's existing `saarthi_conversations` / `saarthi_messages` records; the provider is not the source of truth for TaskBuddy data.
- The server passes role-specific TaskBuddy policy and the Customer language preference to Gemini.
- User-owned image and PDF attachments are read only through short-lived Supabase signed URLs, validated against the authenticated user's storage prefix and MIME type, and passed as inline media data. No public attachment URLs are exposed to Gemini or clients.
- Provider model identifier is stored with each assistant message for traceability.
- AI output is advisory only. It cannot bypass TaskBuddy server permissions or human approval gates for refunds, payouts, KYC, suspensions, safety decisions, pricing, policy or production actions.
- If the Gemini key is absent or the provider fails, SAARTHI returns a clear unavailable response; core app workflows remain independent of AI.

## Model and cost controls

- `gemini-3.8-flash` is the initial shared model for bounded chat to keep model routing simple and measurable.
- Output is capped at 700 tokens per response.
- Existing rate limits remain 12 requests/minute and 120/hour per user.
- Review actual Google AI Studio usage and pricing before enabling broad production traffic. Model availability, quotas and prices can change; check the official [Gemini models](https://ai.google.dev/gemini-api/docs/models) and [pricing](https://ai.google.dev/gemini-api/docs/pricing) pages before launch.
- Do not automatically enable paid billing or raise quota without Founder approval.

## Previous provider

The earlier implementation expected `OPENAI_API_KEY` and used OpenAI Responses API. The Gemini migration removes that runtime dependency from `saarthi-chat`. Existing OpenAI secrets, if any, are not read by the new function and can be removed separately after confirming no other function uses them.

## Deployment and acceptance

1. Set `GEMINI_API_KEY` in Supabase Edge Function Secrets.
2. Deploy the tested Gemini-backed `saarthi-chat` Edge Function with JWT verification enabled.
3. Verify a text-only request for Customer, Partner and allowlisted Admin roles.
4. Verify image and PDF attachment handling, role isolation, language preference, rate limits, feature-switch OFF behavior, invalid JWT, and provider-key missing/error behavior.
5. Confirm usage and latency in Google AI Studio and Supabase logs before enabling broader usage.

No live model request should be enabled until the secret exists and the authenticated smoke tests pass.
