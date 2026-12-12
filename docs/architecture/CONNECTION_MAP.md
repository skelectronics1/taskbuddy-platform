# TaskBuddy connection map

**Source of truth:** this file describes intended and currently configured wiring. A green static check does not prove a live user journey works. Update this file whenever a connection, owner, endpoint or deployment changes.

## 1. One backend

- Supabase project ref: `pmfsdxdtaeoahibvcqnx`
- Supabase URL: `https://pmfsdxdtaeoahibvcqnx.supabase.co`
- Project config: `supabase/config.toml`
- Database changes: ordered SQL in `supabase/migrations/`
- Authorization: Postgres RLS policies + server-side Edge Function checks.
- Browser/mobile clients use only the publishable/anon key. Never put service-role keys, provider secrets or private credentials in app bundles.

## 2. Product surfaces and deployment owner

| Surface | Source of truth | Delivery | Backend |
|---|---|---|---|
| Customer | `apps/customer/` | Android APK/AAB via GitHub Actions / Play distribution | Supabase |
| Partner | `apps/partner/` | Android APK/AAB via GitHub Actions / Play distribution | Supabase |
| Founder/Admin Android | `apps/founder/` | Restricted Android APK/AAB via GitHub Actions | Supabase |
| Founder/Admin website | `apps/admin-web/` | Cloudflare Pages only | Supabase |

Customer and Partner have no Cloudflare Pages website deployment. The Admin Android app and Admin website are separate clients of the same authorized backend, not separate databases.

## 3. Runtime dependency flow

```
Customer Android ─┐
Partner Android ──┼──> Supabase Auth / PostgREST / Realtime / Storage
Founder Android ──┤              │
Admin Website ────┘              ├── Postgres + RLS + migrations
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
- `apps/founder`: private Founder/Admin Android client.
- `apps/admin-web`: private Admin web client.
- `packages/saarthi-widget`: canonical shared SAARTHI widget source; app copies must be synced and checked.
- `supabase/migrations`: schema, RLS, storage policy changes; never edit production schema manually without a migration.
- `supabase/functions`: trusted server-side operations.
- `worker/index.js` + `wrangler.worker.toml`: Cloudflare Worker configuration. Deploy only if the Admin site actually requires it; dry-run is not a production deploy.
- `scripts/build-admin.mjs`: creates the Admin-only Cloudflare Pages output in `dist/`.
- `apps/app-versions.json` + app package manifests: version register.

## 5. Build and release ownership

| Workflow | Sole responsibility | Trigger |
|---|---|---|
| Android Debug APKs | Build three Android debug APK artifacts | Android app/shared package/version changes or manual run |
| Cloudflare Admin website build | Build and validate Admin-only static site + Worker dry-run | Admin website/Worker/deployment config changes or manual run |
| Security checks | CodeQL, secret scan, npm audit | PR, main push, manual run |

Production is not updated by a preview build. Merge/release is a separate controlled step with checks and rollback plan.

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
