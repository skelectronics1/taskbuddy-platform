# TaskBuddy connection map

**Source of truth:** this file describes intended and currently configured wiring. A green static check does not prove a live user journey works. Update this file whenever a connection, owner, endpoint or deployment changes.

## 1. One backend

- Supabase project ref: `pmfsdxdtaeoahibvcqnx`
- Supabase URL: `https://pmfsdxdtaeoahibvcqnx.supabase.co`
- Project config: `supabase/config.toml`
- Database changes: ordered SQL in `supabase/migrations/`
- Authorization: Postgres RLS policies + server-side Edge Function checks.
- Android app clients use only the publishable key. Never put service-role keys, provider secrets or private credentials in app bundles.

## 2. Product surfaces and deployment owner

| Surface | Source of truth | Delivery | Backend |
|---|---|---|---|
| Customer | `apps/customer/` | Android APK/AAB via GitHub Actions / Play distribution | Supabase |
| Partner | `apps/partner/` | Android APK/AAB via GitHub Actions / Play distribution | Supabase |
| Founder/Admin Android | `apps/founder/` | Restricted Android APK/AAB via GitHub Actions | Supabase |
| Private Founder/Admin website | `apps/founder/www/` | Private Cloudflare Pages behind Cloudflare Access; later/manual delivery after explicit Owner approval | Same Supabase |


TaskBuddy has three Android apps plus one private Founder/Admin website. Customer and Partner public websites are out of scope. The private Admin website shares the same Supabase backend, roles, modules and server-side authorization as the Admin Android app.

## 3. Runtime dependency flow

```
Customer Android ─┐
Partner Android ──┼──> Supabase Auth / PostgREST / Realtime / Storage
Founder/Admin Android ──┤       │
Private Admin website ──┘       │
                       ├── Postgres + RLS + migrations
                                └── Edge Functions
                                      ├── bootstrap-founder-admin
                                      ├── saarthi-chat
                                      ├── saarthi-alert-ingest (source present; deployment pending)
                                      └── partner-kyc-review (source present; deployment pending)
```

The app-specific Supabase client configuration is in each app's source HTML/JS. Check exact values before changing them; never paste secrets into diagnostics or logs.

## 4. Repository ownership

- `apps/customer`: Customer screens and client flows.
- `apps/partner`: Partner screens and client flows.
- `apps/founder`: private Founder/Admin Android client plus private website static assets under `apps/founder/www/`.
- `packages/saarthi-widget`: canonical shared SAARTHI widget source; app copies must be synced and checked.
- `supabase/migrations`: schema, RLS, storage policy changes; never edit production schema manually without a migration.
- `supabase/functions`: trusted server-side operations.


- `apps/app-versions.json` + app package manifests: version register.

## 5. Build and release ownership

| Workflow | Sole responsibility | Trigger |
|---|---|---|
| Android Debug APKs | Build three Android debug APK artifacts | Android app/shared package/version changes or manual run |

| Security checks | CodeQL, secret scan, npm audit | PR, main push, manual run |

Production is not updated by a preview build. Merge/release is a separate controlled step with checks and rollback plan.


## 5A. Automation status and safe change flow

- **Public Customer/Partner website hosting:** Out of scope and must remain disabled; their availability switches are currently ON in both inspected Supabase environments and require reconciliation before any public website deployment.
- **Private Founder/Admin website:** Remains an approved delivery surface using `apps/founder/www/` and the private `taskbuddy-founder-private` Cloudflare Pages project behind Cloudflare Access. Deployment and signed-out default-deny verification remain unverified; deploy only after explicit Owner approval.
- **Production app clients → Supabase:** Production target is `pmfsdxdtaeoahibvcqnx`.
- **Branch test APKs → Supabase staging:** The `rules-alignment-implementation` Android workflow rewrites Customer, Partner and Founder/Admin assets to isolated staging project `ikiwbynlobyyquiwwymp`. Verify `apps/app-versions.json` and the installed build label before testing; do not assume a branch APK uses production.
- **Supabase schema → TypeScript:** Generated snapshot is stored at packages/supabase-types/database.types.ts. A GitHub workflow now generates a review PR daily or after migration/config changes. It requires repository Actions secrets SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_ID.
- **Supabase migrations → production:** Not yet automated. The live migration history and repository migration filename versions are not fully aligned. Do not run Supabase CLI db push until migration history is reconciled and a dry-run confirms no already-applied schema is replayed.
- **Supabase Edge Functions → environments:** Production and staging have different deployed function sets and versions. The staging project used by branch APKs is missing nine functions invoked by the three apps. Production has the invoked function names, but its Auth source differs from branch. Reconcile each environment's function inventory, source and JWT settings before release; KYC/payment providers remain gated.


### Intended one-change flow

1. Edit shared UI/business logic in its canonical repository source, or add a reviewed SQL migration for database changes.
2. CI checks the change and generates the relevant app builds.
3. Merge only after checks and security review.
4. GitHub Actions builds Customer, Partner and Founder Android APK artifacts.
5. Database schema changes use migrations; generated DB types are refreshed from Supabase and opened as a review PR.
6. Production workflows never copy privileged keys into Android APKs. RLS and Edge Functions remain the authorization boundary.

## 6. Where to investigate a feature

1. Find the UI in the owning `apps/<surface>/` folder.
2. Find client calls and Supabase project configuration in that same app.
3. Find database tables, constraints and RLS in `supabase/migrations/`.
4. Find privileged business logic in `supabase/functions/<function>/index.ts`.
5. Find feature acceptance criteria and business rule in `docs/product/`.
6. Find the build/release owner in `.github/workflows/`.
7. Follow `docs/operations/DEBUGGING_PLAYBOOK.md` and run `npm run doctor`.

## 7. Connection status discipline

Use only these labels in issues and this map:
- **Configured**: source contains the intended endpoint/project reference.
- **Deployed**: provider confirms the exact function/site version is live.
- **Verified**: a real authenticated test completed successfully.
- **Pending**: external credentials, provider approval, user action or implementation is missing.
- **Failed**: reproducible failure with an error ID and evidence.

Never call a connection "working" based only on a URL or a successful build.

## 8. Central error diagnostics

- **Client capture:** `apps/customer/diagnostics.js`, `apps/partner/diagnostics.js`, and `apps/founder/diagnostics.js` capture uncaught browser errors, unhandled promise rejections, and HTTP 5xx responses. Matching `www/diagnostics.js` copies are bundled for Android WebView and static web output.
- **Ingestion:** `taskbuddy-error-ingest` is deployed to the production Supabase project with JWT verification enabled; it is absent from the staging function inventory audited on 16 December 2026. It independently validates the user session and trusted `app_metadata.taskbuddy_roles` / `taskbuddy_role` before accepting events.
- **Storage:** `public.taskbuddy_error_events` stores sanitized error details and request IDs. Client INSERT is prohibited; the Edge Function writes with server credentials. RLS limits read/update to trusted Admin app metadata. Ingestion is rate-limited to 30 events per authenticated user per minute.
- **Admin:** Founder/Admin navigation includes a private Diagnostics module showing recent events, app/version, severity, error code/message, request ID, screen/feature, route, HTTP status, stack trace and Admin resolution status.
- **Privacy:** Do not store access tokens, passwords, OTP values, full phone numbers, emails, request/response bodies, query strings or raw identity documents. The server redacts common sensitive patterns before insert.
- **Verification boundary:** Backend table and Edge Function are deployed. End-to-end event submission and the merged production web/Android rollout remain pending CI and authenticated role tests. Events require a valid signed-in app session; unauthenticated signup errors remain visible in Supabase Edge Function logs until a safe anonymous diagnostic channel is implemented.

## 9. Feature ownership and fault isolation

- Feature ownership index: `docs/architecture/FEATURE_MODULE_INDEX.json`.
- Isolation contract and acceptance checklist: `docs/architecture/MODULE_ISOLATION_STANDARD.md`.
- A feature must be independently diagnosable and, where optional, independently disableable without blocking app startup or unrelated core workflows.
- Use `npm run doctor -- --feature <feature-key>` to resolve a feature key to its owning source files and backend functions. The stack trace line/column must be interpreted against the same app version and commit.
- This index is an initial ownership map, not proof that every listed feature is already independently isolated. Update it as modules are extracted or ownership changes.


### Staging app-invoked Edge Function inventory — 16 December 2026
- Branch APK workflow rewrites all three app assets to staging project `ikiwbynlobyyquiwwymp`.
- Seven core app-invoked functions are absent from staging: `taskbuddy-provision-app-role`, `taskbuddy-booking-start-v2`, `taskbuddy-booking-completion-v2`, `taskbuddy-booking-dispatch`, `bootstrap-founder-admin`, `founder-admin-auth`, `taskbuddy-scanner-control`. Two additional app-invoked functions, `taskbuddy-cashfree-payments` and `taskbuddy-kyc-rc-verify`, are provider-gated and must remain OFF pending separate approval. All nine slugs are present in production. Staging inventory: 8 functions; production: 20.
- This is a read-only slug inventory and source-level invocation comparison, not runtime validation. Do not deploy these functions until source, secrets, JWT settings, migration dependencies and staging-only rollback have been reviewed and deployment explicitly approved. See GAP-061.
