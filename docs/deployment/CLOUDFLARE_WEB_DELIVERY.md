# Cloudflare Web Delivery Plan

## Approved scope

TaskBuddy launch is app-first. The approved launch deliverables are:

- Customer Android app
- Partner Android app
- Private Founder/Admin Android app
- Private Founder/Admin website

Customer and Partner public websites are deferred. The Customer and Partner www/ folders remain necessary as Capacitor Android app assets and are not permission to create or publish public Pages projects.

## Private Founder/Admin website

Create/maintain only the private Founder/Admin Cloudflare Pages project from repository `skelectronics1/taskbuddy-platform`.

| Project name | Build command | Build output directory | Visibility |
|---|---|---|---|
| `taskbuddy-founder-private` | leave blank (static HTML) | `apps/founder/www` | Private |

Before sharing the hostname:
1. Configure a Cloudflare Access self-hosted application for the exact Admin Pages hostname.
2. Default-deny access. Add an allow policy only for the Founder identity and explicitly authorized Admin identities.
3. Verify Access enforcement in a signed-out/incognito browser; Admin HTML must not be reachable without the Access gate.
4. Keep Supabase password authentication and `app_metadata.taskbuddy_role` checks.
5. Verify RLS and Edge Function authorization independently.
6. Protect preview hostnames too; a preview must not be an unprotected alternate route.

Cloudflare Access is an additional perimeter control, not a replacement for Supabase RLS or server-side authorization.

## Customer and Partner websites — deferred

Do not create, publish, or promote public Customer or Partner Pages projects in the current launch phase. If projects already exist, verify their actual status and do not assume that a feature switch means publication is approved. The live customer_website and partner_website switches must be reconciled separately with the Owner before any public website is made available. Do not change live switches in this documentation-only update.

When the Owner later approves website delivery, create separate Pages projects using:
- Customer output directory: `apps/customer/www`
- Partner output directory: `apps/partner/www`

Before that approval, these directories are treated as Android package assets only.

## Google Sign-In and browser origins

- Use actual approved production hostnames in Supabase Auth redirect URLs and Google OAuth configuration.
- Use exact HTTPS origins and callback paths; do not use wildcard redirect URLs.
- Test OAuth with authorized users while the consent screen is in Testing.
- Do not claim public production OAuth verification until an owned domain is registered and verified.
- Admin continues to use its Founder User ID/password flow; Google sign-in is disabled in normal Admin login.
- Keep Edge Function CORS allowlists restricted to exact approved origins. Do not broadly allow arbitrary Pages preview origins or public Admin preview hosts.

## Deployment verification checklist

- Private Founder/Admin Pages project is connected to the intended repository and approved branch.
- Cloudflare Access blocks anonymous visitors before the Admin application is served.
- Supabase role checks and RLS block cross-role data access.
- Login, logout, session refresh, redirect handling and error states are tested on the real deployed hostname.
- No service-role key, private secret or privileged credential appears in client assets.
- Android APKs are built and tested independently; a successful Pages build is not evidence of APK readiness.
- Do not publish Customer/Partner Pages until the Owner explicitly approves a scope change.

## Current known blockers

- Private Admin Pages deployment and Access policy must be verified before the URL is shared.
- Customer and Partner public websites are deferred and must not be deployed as part of current launch.
- The existing `taskbuddy-platform` Cloudflare Worker is a separate service and is not automatically the deployment target for the private Pages project.
- Cloudflare account settings, Pages project state, Access policies and production hostnames must be checked in the Cloudflare dashboard; a GitHub commit alone does not prove deployment or Access protection.
