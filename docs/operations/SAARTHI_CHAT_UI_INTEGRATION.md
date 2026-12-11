# SAARTHI chat UI integration

## Added reusable component
`packages/saarthi-widget/saarthi-widget.js` exports `mountSaarthi({ supabase, expectedRole, mount })`.

It creates a compact responsive chat panel, uses the already configured Supabase client, requires an authenticated session, checks the trusted `app_metadata.taskbuddy_role` against a fixed role supplied by the app, and invokes the authenticated `saarthi-chat` Edge Function. It never accepts a role from the user, never contains an OpenAI key, and displays backend-unavailable/role-not-provisioned errors without pretending the assistant is live.

## App wiring (after backend prerequisites pass)
Use the same Supabase client instance already used by each app. Import the component from the app's relative path and mount it only after the app shell has initialized:

- Customer app: `mountSaarthi({ supabase, expectedRole: "customer" })`
- Partner app: `mountSaarthi({ supabase, expectedRole: "partner" })`
- Founder/Admin Android app: `mountSaarthi({ supabase, expectedRole: "admin" })`
- Admin website: `mountSaarthi({ supabase, expectedRole: "admin" })`

The Admin role is checked again server-side against the allowlisted Auth UUID. The client-side role check is a user-experience guard, not an authorization boundary.

## Important activation gates
1. Review and test trusted role provisioning and RLS before applying SAARTHI migrations.
2. Deploy the SAARTHI Edge Function only after its schema and secrets are ready.
3. Configure `OPENAI_API_KEY` only in Supabase Edge Function Secrets; never in client code.
4. Confirm the exact Founder Auth UUID and set `TASKBUDDY_ADMIN_USER_ID` server-side.
5. Add the import/mount calls to the four app entry points only after the shared Supabase client is available.
6. Verify each app with separate customer, partner and admin test accounts, including cross-role rejection and missing-key behavior.

## Current limitations
This is the reusable UI module, not an integrated/released app screen. It does not create auth sessions, trusted role claims, API billing, migrations, push notifications, booking/payment/refund event access, or KYC verification. Conversation ID is retained in the component while it is mounted; messages are stored server-side only when the backend is deployed and configured.
