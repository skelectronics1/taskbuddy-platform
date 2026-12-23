# Cloudflare Web Delivery Plan

**Approved delivery boundary (2026-12-19):**
- Customer: Android app + public Customer Website, using one canonical Customer source and the same Supabase backend.
- Partner: Android app only. No public Partner Website or Partner Pages project is approved.
- Founder/Admin: restricted private Android app + private Admin Website behind Cloudflare Access. Both use the same Admin backend and authorization model.

## Target Cloudflare Pages projects

| Project name | Build command | Build output directory | Visibility |
|---|---|---|---|
| `taskbuddy-customer` | `npm run build:customer` | `apps/customer/www` | Public Customer Website |
| `taskbuddy-founder-private` | `npm run build:admin` | `apps/founder/www` | Private — Cloudflare Access default-deny |

Do not create or deploy a public Partner Pages project. Keep the repository root as the project root so any approved Pages Functions are discovered. A successful static build does not prove the app's authenticated flows or backend authorization work.

## Existing Customer Pages integration

- Preserve the existing `taskbuddy-customer` Cloudflare Pages project and its Git integration. Do not disconnect it, replace it with a competing automatic deployment workflow, or change its production branch without explicit Owner approval.
- Customer canonical source is `apps/customer/`; the generated Website bundle is `apps/customer/www/`. The build script copies maintained source files into the generated output and stamps the build version.
- The public Customer Website is `https://taskbuddy-customer.pages.dev/`. Its current live deployment/configuration was not changed by this integration.
- If the existing root-level Pages middleware is used, configure its Customer site key as `TASKBUDDY_SITE_KEY=customer`. Do not configure a Partner site key or publish a Partner site.
- Customer Website Maps/Places reads the restricted build-time variable `TASKBUDDY_MAPS_WEB_CUSTOMER`. Keep its value in the existing protected Pages environment, never in Git. If absent, the Website must retain manual address entry and fail the map feature gracefully. Verify the key is restricted to the exact Customer Website hostname and only the required Maps JavaScript/Places APIs.
- The Customer Website and Android app share canonical source and the same Supabase backend. The Website browser key is never reused in Android; Android keeps its separate application-restricted Maps key.

## Private Admin protection — mandatory before publishing

1. Keep the Admin Pages project private and do not share its hostname publicly before Access protection is active.
2. Configure a Cloudflare Access self-hosted application for the exact Admin Pages hostname.
3. Default-deny access. Add an allow policy only for the Founder identity and explicitly authorized Admin identities.
4. Verify Access enforcement in a signed-out/incognito browser; the Admin HTML must not be reachable without the Access gate.
5. Keep the existing Supabase password authentication and trusted `app_metadata.taskbuddy_role === "admin"` check.
6. Verify RLS and Edge Function authorization independently. A Customer or Partner account must not read Admin records or invoke Admin actions even if it reaches the HTML.
7. Confirm Pages preview/deployment hostnames are not an unprotected alternate route to the Admin app. Restrict preview deployments or protect their hostnames too.

Cloudflare Access is an additional perimeter control, not a replacement for Supabase RLS or server-side authorization.

## Authentication and browser-origin allowlists

- Add only the exact Customer Website origin to Supabase Auth redirect/CORS allowlists where a browser callback requires it. Android deep links remain separately configured.
- Add the exact private Admin Website origin to the relevant Edge Function CORS allowlists only after its hostname is confirmed and Cloudflare Access is active.
- Do not add Partner Pages origins; Partner has no public website.
- Use exact HTTPS origins and callback paths; do not use wildcard redirect URLs or broadly allow arbitrary `*.pages.dev` origins.
- Admin continues to use its Founder email/password flow unless the Owner explicitly changes that policy.
- Do not claim public production OAuth verification until an owned domain is registered, verified, added to the OAuth authorized domains, and the homepage/Privacy Policy/Terms are available on that verified domain.

## Deployment verification checklist

- The existing Customer Pages Git integration remains connected to the approved repository/branch and builds `apps/customer/www`.
- Customer Website build/version output and generated-source parity pass.
- The Customer Website is checked in a real browser for login/redirect, manual address fallback, in-app map picker, Places search, booking review and responsive layout.
- No public Partner Pages project or hostname is created or exposed.
- Admin Access blocks anonymous visitors before the Admin application is served.
- Supabase role checks and RLS block cross-role data access.
- Login, logout, session refresh, redirect handling and error states are tested on the real deployed hostnames.
- No service-role key, private secret or privileged credential appears in client assets.
- Customer Pages and private Admin Pages are checked independently; a successful Worker build or Android workflow is not evidence that Pages deployments succeeded.

## Current known blockers

- Cloudflare account settings for the existing Customer Pages Git integration, production branch and build environment have not been inspected or changed in this integration.
- Availability of `TASKBUDDY_MAPS_WEB_CUSTOMER` in the existing Customer Pages environment and its exact key restrictions remain unverified.
- The exact private Admin Pages hostname, Cloudflare Access policy and required Supabase CORS origin remain unverified/configuration-pending. Do not publish the Admin Website until those controls are confirmed.
- The existing `taskbuddy-platform` Cloudflare Worker is a separate deployment target; do not assume it automatically publishes the Customer or private Admin Pages sites.
- Do not claim a website deployment or live feature acceptance based only on a GitHub source change or successful build.


## Separate `taskbuddy-platform` Worker — quarantine status (2026-12-21)

The Owner confirmed that automatic Builds have been disabled for the existing `taskbuddy-platform` Worker in Cloudflare Settings. This is a temporary containment measure, not a Worker code fix or a new deployment. The currently deployed Worker is not deleted or disabled by this action.

The Cloudflare dashboard showed no Custom Domains or Zone Routes; only the Worker `workers.dev` URL was listed. The dashboard Build configuration showed `npm run build:admin` as the build command and `npx wrangler deploy --config wrangler.worker.toml` as the deploy command. The candidate repository branch does not contain `wrangler.worker.toml` or a dedicated Worker entrypoint, and the Admin build script builds the Admin website rather than a Worker runtime. Do not re-enable automatic Worker builds, invent a Worker entrypoint, or deploy until the intended Worker purpose, source, bindings, routes and consumers are identified.

This Worker is independent of the two approved Pages projects above. Keep the existing Customer Pages and private Admin Pages Git integrations unchanged. A Worker build status is not a Pages deployment status.
