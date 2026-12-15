# TaskBuddy

**Everyday help. Trusted local partners.**

TaskBuddy is delivered as three distinct Android apps plus three corresponding web experiences:

- Customer Android app + Customer website
- Partner Android app + Partner website
- Private Founder/Admin Android app + private Founder/Admin website

## Architecture principles

- One approved TaskBuddy Supabase backend: `pmfsdxdtaeoahibvcqnx`. Never connect MAHADEV/DRAGON, VALMO, or the previous Apper backend.
- Separate Customer, Partner, and Founder/Admin experiences, navigation, design, and role-scoped workflows.
- Customer and Partner websites are public-facing; Founder/Admin website must remain private.
- All web and Android clients use the same backend with server-side role authorization and Supabase Row Level Security.
- Admin access requires server-validated roles, resource-level permissions, secure sessions, audit logging, least privilege, and Cloudflare Access in front of the private website.
- Product rules remain the source of truth; Final, Pending, and Future statuses must not be conflated.
- SAARTHI assists operations but cannot autonomously approve high-impact financial, safety, dispute, suspension, policy, or production-release decisions.
- Secrets and service-role keys must never be committed to Git or exposed in browser code.

## Repository layout

- `apps/customer` — Customer Android app and web assets in `www/`
- `apps/partner` — Partner Android app and web assets in `www/`
- `apps/founder` — private Founder/Admin Android app and web assets in `www/`
- `supabase/migrations` — database migrations
- `supabase/functions` — Edge Functions
- `supabase/tests` — database and policy tests
- `docs` — product specification, architecture, security, and deployment plan

## Web hosting plan

Use three separate Cloudflare Pages projects connected to this repository:

| Site | Pages output directory | Access |
|---|---|---|
| Customer | `apps/customer/www` | Public |
| Partner | `apps/partner/www` | Public |
| Founder/Admin | `apps/founder/www` | Private; Cloudflare Access plus Supabase authorization |

These are static web roots already present in the repository; they are not proof that all app features have web parity. The existing `taskbuddy-platform` Cloudflare Worker is a separate service and is not automatically the deployment target for these Pages projects. See [Cloudflare web delivery plan](docs/deployment/CLOUDFLARE_WEB_DELIVERY.md).

Temporary `pages.dev` hostnames can be used for early testing. An owned domain and Google OAuth domain verification are still required before a fully public, verified Google Sign-In launch.

## Current implementation status

- The three Android package identities are `com.taskbuddy.customer`, `com.taskbuddy.partner`, and `com.taskbuddy.admin`.
- Each app has a Capacitor `www/` directory. Customer and Partner have signup/login web shells; Founder/Admin has a login shell and initial live-data modules. These are starting implementations, not a claim of complete app/web feature parity.
- The latest observed GitHub Actions runs for Android APKs, OTA release, security checks, and source backup completed successfully. This does not by itself prove device testing, Play Store release, or Cloudflare website deployment.
- Cloudflare Worker deployment was observed in a failed state with no enabled public URL. Three Pages projects have not yet been confirmed as created or deployed.
- Google OAuth production branding/domain verification remains pending until an owned domain is available and verified.
- Do not claim a release or deployment until build, authentication, role-isolation, RLS, workflow, and rollback checks pass.

## Change and release governance

All code, rule, database, Edge Function and app releases follow the [TaskBuddy Change Management & Release Management procedure](docs/governance/CHANGE_AND_RELEASE_MANAGEMENT.md). Staging verification is not Production approval; Production merge and deployment require separate explicit Founder approval.
