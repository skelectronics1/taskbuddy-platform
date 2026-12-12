# SAARTHI chat UI integration

**Status:** UI component is bundled and mounted in all four app shells. Live chat remains gated by Supabase authentication, trusted role claims, deployed SAARTHI backend, schema and server-side secrets.

## Four app surfaces

| App surface | Expected trusted role | Integration |
|---|---|---|
| Customer Android app | `customer` | Existing Customer Supabase client; mounts after a real authenticated session with the trusted role claim. |
| Partner Android app | `partner` | Partner shell listens for an authenticated session; widget appears only for trusted Partner role. |
| Founder/Admin Android app | `admin` | Founder shell listens for an authenticated session; widget appears only for trusted Admin role. |
| Admin-only website | `admin` | Admin website shell listens for an authenticated session; same Admin role and backend as Founder app. |

The reusable module is `packages/saarthi-widget/saarthi-widget.js`. The full widget is synchronized into both each app's source path and Capacitor `www/` assets so Android builds receive the same capabilities. The widget includes Hindi welcome messaging on first open, voice-to-text input where supported by the device/browser, spoken replies, and private JPG/PNG/WEBP/PDF attachment upload (maximum 3 files, 12 MB each). The Edge Function accepts image/PDF attachment references and prepares them for model input.

## Security behavior

- Each app supplies a fixed expected role; the end user cannot choose a role in the widget.
- The component checks an authenticated Supabase session and trusted `app_metadata.taskbuddy_role`.
- The backend must repeat all authorization checks. Client checks are only a user-experience guard.
- Admin authorization additionally requires the server-side allowlisted Founder Auth UUID.
- No OpenAI API key, service-role key, or internal event secret is included in client code.
- The widget does not create a login session or grant permissions.

## Activation prerequisites (still required)

1. Review and test trusted role provisioning and RLS in a disposable Supabase environment.
2. Reconcile the role claim expected by SAARTHI with the final identity/security schema.
3. Apply the SAARTHI schema migrations only after security review and test results pass.
4. Confirm the Founder Auth UUID and configure it as `TASKBUDDY_ADMIN_USER_ID` in Edge Function Secrets.
5. Configure `OPENAI_API_KEY` only in Edge Function Secrets after API billing is available.
6. Deploy `saarthi-chat` and verify Customer/Partner/Admin isolation with separate test accounts.
7. Implement and secure sign-in/onboarding for Partner and Admin app shells; they currently remain foundation screens.
8. Test the four app surfaces and Android builds. Debug APKs are not release-signed Play Store builds.

## Not provided by this UI integration

This change does not create Customer/Partner/Admin accounts, trusted roles, business tables, booking/payment/refund workflows, live event ingestion, push notifications, KYC OCR, DigiLocker/issuer verification, location tracking or operational dashboards. These require separate backend modules, provider access and security review. The Admin Business Manager must not report live operational metrics until authoritative sources are connected.

## Current state

The four surfaces contain the full SAARTHI widget and role-gated mount behavior. Android source and `www/` widget copies are CI-checked for parity. Customer/Partner app-open location-permission status guidance is also present, without prompting until a location feature is invoked. Until the required backend/provider prerequisites are complete, users will see an unavailable/not-provisioned state rather than a simulated AI response.
