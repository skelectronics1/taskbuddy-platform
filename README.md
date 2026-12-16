# TaskBuddy

**Everyday help. Trusted local partners.**

TaskBuddy is delivered as three distinct Android apps and one private Founder/Admin website:

- Customer Android app — no separate public Customer website
- Partner Android app — no separate public Partner website
- Private Founder/Admin Android app
- Private Founder/Admin website — Founder and explicitly authorized Department Admin access only

## Architecture principles

- Supabase is the central backend. Production and Staging are separate projects and must never be mixed.
- Production Supabase project: `pmfsdxdtaeoahibvcqnx`.
- Staging Supabase project: `ikiwbynlobyyquiwwymp`.
- Separate Customer, Partner, and Founder/Admin experiences, navigation, design, and role-scoped workflows.
- Customer and Partner `www/` directories are embedded app assets; they are not independent public website deployment targets.
- The Founder/Admin website must remain private behind Cloudflare Access and server-side Supabase authorization.
- All Android clients and the private Admin website use server-side role authorization and Supabase Row Level Security.
- Admin access requires server-validated roles, resource-level permissions, secure sessions, audit logging, and least privilege.
- Customer/Partner login baseline is Email + Password + Mobile OTP; Google sign-in is disabled.
- Product rules remain the source of truth; Confirmed, Proposed, Pending, Implemented, Verified and Released statuses must not be conflated.
- SAARTHI assists operations but cannot autonomously approve high-impact financial, safety, dispute, suspension, policy, or production-release decisions.
- Secrets and service-role keys must never be committed to Git or exposed in browser/app code.

## Repository layout

- `apps/customer` — Customer Android app and embedded web assets in `www/`
- `apps/partner` — Partner Android app and embedded web assets in `www/`
- `apps/founder` — private Founder/Admin Android app and private Admin website assets in `www/`
- `supabase/migrations` — database migrations
- `supabase/functions` — Edge Functions
- `supabase/tests` — database and policy tests
- `docs` — product specification, architecture, security, governance and deployment records

## Web delivery

Only the private Founder/Admin website is a standalone website deployment target. It must use a private Cloudflare Pages project with Cloudflare Access plus application-level Supabase authorization. Do not create or publish separate public Customer or Partner websites.

Customer and Partner `www/` bundles are packaged into their Android apps. Their presence in the repository does not establish public web parity or authorize public website deployment.

## Android application identities

- Customer: `com.taskbuddy.customer`
- Partner: `com.taskbuddy.partner`
- Founder/Admin: `com.taskbuddy.admin`

Staging builds must use isolated Staging application IDs, Staging Supabase URL and publishable key, Staging OTA channel, and non-production telemetry. Verify packaged artifacts contain no Production project URL, Production secret, Live gateway credential or Production OTA endpoint.

## Current implementation status

- Existing Staging APK artifacts have been built for Customer, Partner and Founder/Admin. Build/package verification is not physical-device runtime acceptance.
- The Staging Supabase project is active. Its current deployed schema, migrations, Edge Functions and security/performance advisories are tracked in the Master Control Blueprint and Staging integration work register.
- Some feature branches and PRs remain open or draft. An open PR, committed migration or active function is not proof that the full end-to-end workflow is complete.
- Physical-device login, role-isolation, booking, KYC, notifications, SAARTHI, location, wallet/payment and recovery testing remain separate acceptance gates where not evidenced.
- Do not claim a release or deployment until build, authentication, role-isolation, RLS, workflow, integration and rollback checks pass.

## Change and release governance

All code, rules, database, Edge Function and app releases follow the [TaskBuddy Change Management & Release Management procedure](docs/governance/CHANGE_AND_RELEASE_MANAGEMENT.md). Changes flow through Development and Staging first. Staging verification is not Production approval; Production merge and deployment require separate explicit Founder approval.
