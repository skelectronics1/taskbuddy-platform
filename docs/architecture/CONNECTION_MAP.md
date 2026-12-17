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


Customer, Partner, and Founder/Admin are Android apps only and connect to the same authorized Supabase backend.

## 3. Runtime dependency flow

```
Customer Android ─┐
Partner Android ──┼──> Supabase Auth / PostgREST / Realtime / Storage
Founder Android ──┤              │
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
- `apps/founder`: private Founder/Admin Android client only; no web client.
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

- **Website hosting:** Removed by Owner direction. No production website URL is part of TaskBuddy delivery.
- **All app clients → Supabase:** Configured to use the same Supabase project ref pmfsdxdtaeoahibvcqnx; this is runtime backend sharing, not automatic UI/code generation.
- **Supabase schema → TypeScript:** Generated snapshot is stored at packages/supabase-types/database.types.ts. A GitHub workflow now generates a review PR daily or after migration/config changes. It requires repository Actions secrets SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_ID.
- **Supabase migrations → production:** Not yet automated. The live migration history and repository migration filename versions are not fully aligned. Do not run Supabase CLI db push until migration history is reconciled and a dry-run confirms no already-applied schema is replayed.
- **Supabase Edge Functions → production:** Not yet automatically deployed. Deploy only after per-function authorization and required provider secrets are verified; KYC and alert-ingest functions remain gated.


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
- **Ingestion:** `taskbuddy-error-ingest` is deployed to the shared Supabase project with JWT verification enabled. It independently validates the user session and trusted `app_metadata.taskbuddy_roles` / `taskbuddy_role` before accepting events.
- **Storage:** `public.taskbuddy_error_events` stores sanitized error details and request IDs. Client INSERT is prohibited; the Edge Function writes with server credentials. RLS limits read/update to trusted Admin app metadata. Ingestion is rate-limited to 30 events per authenticated user per minute.
- **Admin:** Founder/Admin navigation includes a private Diagnostics module showing recent events, app/version, severity, error code/message, request ID, screen/feature, route, HTTP status, stack trace and Admin resolution status.
- **Privacy:** Do not store access tokens, passwords, OTP values, full phone numbers, emails, request/response bodies, query strings or raw identity documents. The server redacts common sensitive patterns before insert.
- **Verification boundary:** Backend table and Edge Function are deployed. End-to-end event submission and the merged production web/Android rollout remain pending CI and authenticated role tests. Events require a valid signed-in app session; unauthenticated signup errors remain visible in Supabase Edge Function logs until a safe anonymous diagnostic channel is implemented.


## 17 December 2026 — SAARTHI, Support and Maps Staging connection update

### SAARTHI read-only data flow

```text
Customer app JWT ──> saarthi-chat v8 ──> Customer own profile/bookings/support/wallet/catalog context ──> Gemini
Partner app JWT ───> saarthi-chat v8 ──> Partner own profile/assigned bookings/support/ledger/payout/cash/KYC context ──> Gemini
Founder JWT + TASKBUDDY_ADMIN_USER_ID allowlist ──> saarthi-chat v8 ──> company summaries + topic-relevant support/booking/finance/KYC/system context ──> Gemini

Model response ──> role-specific SAARTHI UI
No model mutation tools ──> no ticket edits/refunds/payouts/approvals/settings changes
```

- Edge Function v8 is ACTIVE with `verify_jwt=true`; Gemini key is sent in `x-goog-api-key` header. The secret presence is not independently verified and no live response has been tested.
- Reads are performed server-side with explicit user/role filters. The model receives curated context only; it does not receive a service-role credential or unrestricted SQL access.
- Customer/Partner support-ticket reads and messages are limited to their own ticket IDs and requester role. Partner booking reads are filtered to the assigned `partner_user_id`. Founder company-wide access is limited by the existing allowlist.
- Coverage remains PARTIAL: the full A–Z schema/source inventory, independent least-privilege database views, access-audit events and cross-role negative tests are outstanding.

### Support connection flow

```text
Customer / Partner Help & Support form
  └─> support_tickets + support_ticket_messages (RLS: requester owns ticket/thread)
       └─> Founder/Admin Support Desk (authorized support.read / admin)
            └─> priority-sorted unresolved queue (urgent/high before normal/low)

SAARTHI reads permitted ticket context only; it cannot create/update tickets or send replies.
```

Staging `customer_support` and `partner_support` switches are ON; `saarthi_support_drafts` is OFF. Rule 174 remains Pending for full Help Centre scope/SLA. P0–P3 language is advisory triage only, not a committed SLA.

### Maps and live-location flow

```text
Customer booking address ──> maps.js + Places Autocomplete ──> selected address/coordinates
Partner assigned booking ──> Google Maps directions URL
Customer consent ─┐
                  ├─> taskbuddy-booking-live-location v5 (JWT + booking participant + both feature switches + mutual consent)
Partner consent ──┘       └─> booking_location_sessions / booking_live_locations
                             └─> participant-only read/update/stop
Admin booking address ──> Google Maps search link (no participant GPS read)
```

Maps/Live Location switches remain OFF and `maps-config.js` keys remain blank. Live-location table RLS denies direct client access; the Edge Function is the controlled path. Auto-cleanup after an inactive booking depends on the next status check; background/closed-app guarantee is not verified.

### Current release boundary

- PR #42: `feat/staging-saarthi-maps-test-ready-20261217` → `staging/customer-apk-isolation`; OPEN, UNMERGED. Latest CI must be read by exact head SHA before marking build status.
- No Production changes, DB migrations, RLS policy changes, paid billing, live payments or feature-switch activation were performed.


## 17 December 2026 — Staging APK environment-isolation flow

```text
PR targeting staging/customer-apk-isolation
  ├─ generic android-debug-build.yml: SKIPPED (Production builds restricted to main)
  ├─ customer-staging-android.yml
  │    └─ checkout PR head → TASKBUDDY_STAGING_BUILD=1 → Staging URL + publishable key
  │       → prepare-customer-staging.mjs → write-web-version → verify no Production URL
  │       → build com.taskbuddy.customer.staging APK
  └─ role-staging-android.yml
       └─ checkout PR head → TASKBUDDY_STAGING_BUILD=1 → Staging URL + publishable key
          → prepare-role-staging.mjs → write-web-version → verify no Production URL
          → build com.taskbuddy.partner.staging / com.taskbuddy.admin.staging APKs
```

A previous generic debug artifact contained the Production Supabase project ref and Production OTA URL because the PR workflow did not set the Staging build flag. It was not installed or used and is not an acceptable test artifact. The generic workflow is now restricted to `main`; dedicated Staging workflows build PR-head code with Staging configuration and fail closed if a Production URL remains. Verify each APK itself before release; no build artifact is accepted without package/backend isolation checks.
