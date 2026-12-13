# Founder / Admin Authentication

This folder is the ownership boundary for private Admin identity and access code.

## Existing runtime (preserved)
The current Admin authentication controller is `../admin.js`, loaded by `../index.html`:
- User ID/email plus password sign-in; Google sign-in remains disabled.
- Department Admin invitation setup is shown only for the verified invitation flow.
- User ID recovery and password reset use the existing Supabase recovery flow.
- Admin role checks and server-side authorization remain authoritative.
- Existing PKCE session persistence and sign-out behavior are preserved.

## Folder map
- `login/`: Founder and authorized Department Admin sign-in.
- `invitation/`: verified Department Admin invitation and activation.
- `recovery/`: User ID and password recovery.
- `session/`: role verification, session lifecycle and sign-out.

## Security boundary
Admin must remain isolated from Customer and Partner authentication. Never add Google sign-in for Admin, expose service-role secrets in browser code, weaken Edge Function authorization/RLS, or rely on UI hiding as access control. Keep Cloudflare Access in front of the Admin website. Runtime extraction requires parity tests and separate review.