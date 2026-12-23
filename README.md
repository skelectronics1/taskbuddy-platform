# TaskBuddy

**Everyday help. Trusted local partners.**

TaskBuddy is delivered as three distinct Android apps with two approved website experiences:

- Customer Android app + public Customer website, sharing one canonical Customer source
- Partner Android app only; no public Partner website is approved
- Private Founder/Admin Android app + private Founder/Admin website protected by Cloudflare Access

## Architecture principles

- One approved TaskBuddy Supabase backend: `pmfsdxdtaeoahibvcqnx`. Never connect MAHADEV/DRAGON, VALMO, or the previous Apper backend.
- Separate Customer, Partner, and Founder/Admin experiences, navigation, design, and role-scoped workflows.
- Customer Website is public-facing; Partner is Android-only with no public Partner Website; Founder/Admin website must remain private.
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

Use only the two approved Cloudflare Pages projects connected to this repository:

| Site | Pages output directory | Access |
|---|---|---|
| Customer | `apps/customer/www` | Public |
| Founder/Admin | `apps/founder/www` | Private; Cloudflare Access plus Supabase authorization |

Partner remains Android-only. Do not create or publish a Partner Pages project.

These are static web roots already present in the repository; they are not proof that all app features have web parity. The existing `taskbuddy-platform` Cloudflare Worker is a separate service and is not automatically the deployment target for these Pages projects. See [Cloudflare web delivery plan](docs/deployment/CLOUDFLARE_WEB_DELIVERY.md).

Temporary `pages.dev` hostnames can be used for early testing. An owned domain and Google OAuth domain verification are still required before a fully public, verified Google Sign-In launch.

## Current implementation status

- The three Android package identities are `com.taskbuddy.customer`, `com.taskbuddy.partner`, and `com.taskbuddy.admin`.
- Each app has a Capacitor `www/` directory. Customer and Partner have signup/login web shells; Founder/Admin has a login shell and initial live-data modules. These are starting implementations, not a claim of complete app/web feature parity.
- At integration head `86082bfccd6bea2d4c02de4449bafc43efd79dc5` (2026-12-20), Customer, Partner and Founder/Admin debug APK builds passed; mobile-browser smoke and TaskBuddy Doctor passed; secret scan, dependency audit, CodeQL workflow, and booking OTP validation passed.
- The separate PR CodeQL check reports no new alerts in code changed by the PR. This is not a complete statement that all open branch alerts are resolved.
- Customer and private Founder/Admin Cloudflare Pages preview deployments passed. These are preview deployments, not production releases.
- The separate `taskbuddy-platform` Cloudflare Worker build remains failed because its configured `npx wrangler preview` command is not valid without preview configuration. The repository documents this Worker as a separate target; do not change or remove it until its routes and consumers are verified.
- Android emulator install/launch was skipped. Physical Android acceptance, signed release builds, and production website deployment remain pending.
- Google OAuth production branding/domain verification remains pending until an owned domain is available and verified.
- Do not claim a release or deployment until build, authentication, role-isolation, RLS, workflow, and rollback checks pass.

## Security remediation test gate

The isolated development branch `security-remediation/2026-12-18` is used for security and regression preparation. Do not apply remediation migrations to the production Supabase project as part of this work.

- Read-only database catalog audit: `supabase/tests/security_readiness_audit.sql`
- Run this audit against an isolated test database first. It reports client-role `TRUNCATE`/`TRIGGER` grants, RLS gaps, permissive-policy overlaps, foreign-key index candidates, and SECURITY DEFINER function inventory.
- Audit output is diagnostic: each finding requires table/function-specific review. The versioned migration `supabase/migrations/20261218120000_revoke_client_truncate_trigger_privileges.sql` narrowly revokes `TRUNCATE`/`TRIGGER` from `anon` and `authenticated` on existing public tables and future tables created by the migration owner; it does not revoke these privileges from `PUBLIC` or `service_role`. Do not automatically add indexes or change RLS based only on aggregate findings.
- Supabase-managed `supabase_admin` default privileges are reported separately by the audit and are not modified by this application migration; review them with the platform owner before any broader change.
- Test payment flows with provider sandbox/test credentials only; never replay production webhooks or initiate real payments/refunds/payouts.
- Do not inspect or export KYC documents, personal records, authentication secrets, or payment payloads during security readiness checks.
- Production deployment, production migrations, live payment activation, and Auth configuration changes remain separately approval-gated.
- Update the existing Master Control Blueprint registers and version history with every approved rule, finding, root cause, fix, and regression result before release.

