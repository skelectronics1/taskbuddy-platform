# TaskBuddy Authentication Layout

This document records the separate file ownership boundaries for Customer, Partner, and Founder/Admin authentication.

| App | Auth folder | Existing runtime entry point | Identity policy |
|---|---|---|---|
| Customer | `apps/customer/auth/` | `apps/customer/index.html` | Phone OTP once at signup, then linked Google sign-in |
| Partner | `apps/partner/auth/` | `apps/partner/index.html` | Phone OTP at registration, then linked Google sign-in |
| Founder/Admin | `apps/founder/auth/` | `apps/founder/admin.js` + `apps/founder/index.html` | User ID/email and password; Google disabled |

## Current change scope
This change creates the folder boundaries and their ownership/security documentation only. It deliberately does not move or rewrite the live authentication implementation. Customer, Partner and Admin entry points, Supabase configuration, Edge Functions, database/RLS policies, OAuth redirects and Cloudflare projects are untouched.

## Next safe extraction phase
Move one app at a time into ES modules, retaining the current DOM contract and behavior. For each app:
1. Capture current signup, login, OTP, recovery and sign-out behavior.
2. Extract modules without changing policy or API payloads.
3. Run syntax/build checks and browser-flow tests.
4. Update only that app's version/build copy list after tests pass.
5. Deploy only after explicit production approval.

Do not merge this organizational branch into `main` or deploy it automatically.