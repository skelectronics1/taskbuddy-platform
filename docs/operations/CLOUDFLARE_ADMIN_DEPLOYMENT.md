# Cloudflare Admin website deployment

## Target

The Cloudflare Pages project `taskbuddy-platform` (production hostname `taskbuddy-platform.pages.dev`) publishes only the private Founder/Admin website. Customer and Partner experiences remain Android apps and must not be published as public web routes.

## Pages build settings

- Git repository: `skelectronics1/taskbuddy-platform`
- Production branch: `main`
- Root directory: `/`
- Build command: `npm run build:admin`
- Build output directory: `dist`

## Build behavior

The `scripts/build-admin.mjs` script copies only `apps/admin-web` into `dist/admin`, creates a root redirect to `/admin/`, and adds a not-found page. It does not copy Customer or Partner app directories.

The Admin page uses Supabase Google sign-in and the server-side `bootstrap-founder-admin` function. The function must verify the signed-in user against the private Founder allowlist before assigning the trusted Admin role. Never treat the public Pages URL or a hidden URL as an authorization control.

## Release checks

- GitHub Actions validates the Admin build, Worker JavaScript, Wrangler configuration and Admin-only output.
- Cloudflare preview deployment must be checked before merging to `main`.
- Production deployment is complete only after the live `/admin/` route, Google OAuth redirect, Founder allowlist denial for other accounts, and SAARTHI widget asset have been verified.
- SAARTHI model replies remain unavailable until `OPENAI_API_KEY` is configured in Supabase Edge Function Secrets; do not claim live AI replies before an end-to-end test.
- Do not deploy Customer/Partner web surfaces or expose admin business data without tested server-side authorization and RLS.
