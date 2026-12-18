# Cloudflare Web Delivery Plan

## Target layout

TaskBuddy's approved product direction is Android-app-first: **do not publish public Customer or Partner websites**. Customer and Partner HTML/JavaScript bundles are private app resources packaged inside their respective Capacitor APKs; they are not separate public Pages sites.

Only the Founder/Admin website is in scope for Cloudflare Pages, and it must remain private behind Cloudflare Access.

| Project name | Build command | Build output directory | Visibility |
|---|---|---|---|
| `taskbuddy-founder-private` | leave blank (static HTML) | `apps/founder/www` | Private — Cloudflare Access default-deny |

Keep the repository root as the project root so the Pages Functions directory is discovered. The Admin output directory contains the private Admin `index.html` and local JavaScript assets. No npm build is currently defined for this static root.


## Founder-controlled Customer / Partner website availability

A root-level Cloudflare Pages Function at `functions/_middleware.ts` checks the public availability row in the shared Supabase project before serving the static site. The Customer and Partner switches are changed only through the existing Founder/Admin audited feature-control RPC. When a site is OFF, Pages returns a no-cache maintenance response with HTTP 503; the Android app and shared Supabase backend remain available. If the availability lookup fails, the middleware fails closed.

For each Pages project, set the Pages environment variable `TASKBUDDY_SITE_KEY` to exactly `customer` or `partner` (Production and Preview environments). The default production hostnames are also detected automatically. For custom domains, the explicit environment variable is required. Keep the project root at the repository root so the shared `functions/` directory is discovered. Verify both the production and preview hostnames before enabling the feature.

## Private Admin protection — mandatory before publishing

1. Create the Admin Pages project but do not share its hostname publicly before protection is active.
2. Configure a Cloudflare Access self-hosted application for the exact Admin Pages hostname.
3. Default-deny access. Add an allow policy only for the Founder identity and any explicitly authorized Admin identities.
4. Verify Access enforcement in a signed-out/incognito browser; the Admin HTML must not be reachable without the Access gate.
5. Keep the existing Supabase password authentication and `app_metadata.taskbuddy_role === "admin"` check.
6. Verify RLS and Edge Function authorization independently. A normal Customer or Partner account must not read Admin records or invoke Admin actions even if it reaches the HTML.
7. Confirm Pages preview/deployment hostnames are not an unprotected alternate route to the Admin app. Restrict preview deployments or protect their hostnames too.

Cloudflare Access is an additional perimeter control, not a replacement for Supabase RLS or server-side authorization.

## Google Sign-In

- Use the actual Customer and Partner Pages hostnames in the Supabase Auth allowed redirect URL list and the Google OAuth client redirect configuration where applicable.
- Use exact HTTPS origins and callback paths; do not use wildcard redirect URLs.
- Test Google Sign-In with authorized OAuth test users while the OAuth consent screen is in Testing.
- Do not claim public production OAuth verification until an owned domain is registered, verified, added to the OAuth authorized domains, and the homepage/Privacy Policy/Terms are available on that verified domain.
- Admin continues to use its Founder email/password flow unless the Owner explicitly changes that policy.


## Supabase browser-origin allowlists — pending exact Pages hostnames

The current `bootstrap-founder-admin`, `taskbuddy-provision-app-role`, `saarthi-chat`, and `taskbuddy-phone-otp` Edge Function sources contain the legacy `taskbuddy-platform.pages.dev` origin allowlist. Before deploying the private Admin Pages site, update only the required function CORS allowlists with the exact Admin production origin. Android Customer/Partner apps use their native app origins and must not depend on public Customer/Partner Pages hostnames. Never broadly allow arbitrary `*.pages.dev` origins or public Admin previews.

## Deployment verification checklist

- Only the private Founder/Admin Pages project is connected to the intended GitHub repository and approved branch.
- The output directory matches the table above.
- Customer and Partner APKs load their local packaged assets and connect only to the TaskBuddy Supabase project; no public Customer/Partner website is exposed.
- Admin Access blocks anonymous visitors before the Admin application is served.
- Supabase role checks and RLS block cross-role data access.
- Login, logout, session refresh, redirect handling, and error states are tested on the real deployed hostnames.
- No service-role key, private secret, or privileged credential appears in client assets.
- The three Pages deployments are checked independently; a successful Worker build or Android workflow is not evidence that Pages deployments succeeded.

## Current known blockers

- The existing `taskbuddy-platform` Cloudflare Worker showed a failed build and no enabled public URL in the Cloudflare dashboard. It is not the same thing as the three Pages projects described here.
- The repository has no root Wrangler deployment configuration or web deployment script.
- No private Admin Pages deployment or Cloudflare Access policy has yet been verified. Do not create public Customer/Partner Pages projects.
- Cloudflare account settings, Pages project creation, Access policies, and production hostnames must be configured in the Cloudflare dashboard; they cannot be asserted from a GitHub commit alone.
