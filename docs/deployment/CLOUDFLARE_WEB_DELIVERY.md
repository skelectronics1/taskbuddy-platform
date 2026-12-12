# Cloudflare Web Delivery Plan

## Target layout

Create three separate Cloudflare Pages projects from the GitHub repository `skelectronics1/taskbuddy-platform`, branch `main`.

| Project name | Build command | Build output directory | Visibility |
|---|---|---|---|
| `taskbuddy-customer` | leave blank (static HTML) | `apps/customer/www` | Public |
| `taskbuddy-partner` | leave blank (static HTML) | `apps/partner/www` | Public |
| `taskbuddy-founder-private` | leave blank (static HTML) | `apps/founder/www` | Private |

Keep the repository root as the project root unless Cloudflare Pages requires a different monorepo setting. The output directories contain the respective `index.html` and local JavaScript assets. No npm build is currently defined for these static roots.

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

The current `bootstrap-founder-admin`, `taskbuddy-provision-app-role`, `saarthi-chat`, and `taskbuddy-phone-otp` Edge Function sources contain the legacy `taskbuddy-platform.pages.dev` origin allowlist. Before switching browser traffic to the three new Pages projects, update the appropriate function CORS allowlists with the exact Customer, Partner, and Admin production origins. Permit only Customer/Partner preview origins if required; do not broadly allow arbitrary `*.pages.dev` origins and do not allow public Admin preview hosts. Deploy the updated functions and verify OPTIONS preflight plus authenticated calls from each final origin. The exact Pages hostnames are intentionally not guessed before the projects are created.

## Deployment verification checklist

- Each Pages project is connected to the intended GitHub repository and `main` branch.
- The output directory matches the table above.
- Customer and Partner pages load their local JavaScript assets and connect only to the TaskBuddy Supabase project.
- Admin Access blocks anonymous visitors before the Admin application is served.
- Supabase role checks and RLS block cross-role data access.
- Login, logout, session refresh, redirect handling, and error states are tested on the real deployed hostnames.
- No service-role key, private secret, or privileged credential appears in client assets.
- The three Pages deployments are checked independently; a successful Worker build or Android workflow is not evidence that Pages deployments succeeded.

## Current known blockers

- The existing `taskbuddy-platform` Cloudflare Worker showed a failed build and no enabled public URL in the Cloudflare dashboard. It is not the same thing as the three Pages projects described here.
- The repository has no root Wrangler deployment configuration or web deployment script.
- No Cloudflare Pages deployment for all output directories has yet been verified; verify the Customer and Partner projects and set their `TASKBUDDY_SITE_KEY` environment variables before relying on the website switches.
- Cloudflare account settings, Pages project creation, Access policies, and production hostnames must be configured in the Cloudflare dashboard; they cannot be asserted from a GitHub commit alone.
