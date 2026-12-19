## Partner assigned-booking in-app map — implementation checkpoint (2026-12-19)

- Partner assigned-booking query already retrieves `address_snapshot`; Customer booking creation stores the selected map pin as `address_snapshot.latitude` and `address_snapshot.longitude`. The Partner UI now exposes an in-app map action only when both finite coordinates are present.
- The map uses the existing Capacitor Google Maps plugin, centers on the persisted booking pin, and shows the assigned service location. It does not fabricate a road route, distance, travel time or ETA.
- The optional “Show my location” action requests/uses device location only after a Partner tap, adds a one-time position to the map, and explicitly does not start background tracking or share coordinates with Customer/Admin.
- The existing `maps_provider` Admin feature control is checked before opening the map. Missing coordinates, disabled feature control, missing key, denied permission or map SDK failure retain the textual assigned-address fallback.
- Android build workflow now supports a separate Android-restricted `TASKBUDDY_MAPS_ANDROID_PARTNER` secret; it is injected into the generated Partner manifest and runtime config without committing the key.
- Release gate: add/verify a Google Maps Android key restricted to package `com.taskbuddy.partner` and the Partner signing certificate fingerprint, then rerun CI and verify map rendering on a physical Android device. Until that secret is configured, the Partner map intentionally reports that Maps is unavailable.
- Live road routing/ETA, navigation guidance, and Rule 198 live sharing remain separate unimplemented/disabled capabilities; do not represent the two-pin map as live tracking.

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
| Customer Android + public Website | `apps/customer/` + generated `apps/customer/www/` | Android APK/AAB + public Cloudflare Pages | Supabase |
| Partner | `apps/partner/` | Android APK/AAB only; no public Partner Website | Supabase |
| Founder/Admin Android | `apps/founder/` | Restricted Android APK/AAB | Supabase |
| Founder/Admin Website | `apps/founder/www/` | Private Cloudflare Pages behind Cloudflare Access | Supabase |

Customer Website and APK use one canonical Customer source and the same backend. Partner has no public website. Founder/Admin Website is private and is not a public dashboard.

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
- `apps/founder`: private Founder/Admin Android client and private Website output; both use the same role-secured backend.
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

- **Website hosting:** Customer Website is owner-approved for public Cloudflare Pages; Founder/Admin Website is owner-approved only behind Cloudflare Access. Public Partner Website is not approved.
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


## 9. Customer location and booking-confirmation flow (2026-12-18)

The native GPS permission path is separate from embedded Maps-provider availability. The Customer and Partner apps inspect permission status on app open without triggering the Android OS prompt. GPS permission is requested only after the user taps the explicit location action.

```mermaid
flowchart TD
  CH[Customer Home] --> PS[Check location permission status]
  PS -->|Already granted| GCTA[Show GPS-ready state]
  PS -->|Denied or not requested| MAN[Keep manual address entry available]
  GCTA --> TAP[Customer taps Use current location]
  MAN -->|Manual area or full address| ADDR[Confirm complete service address]
  TAP --> GPS[Native Geolocation one-time foreground fix]
  GPS --> COORD[Selected GPS coordinates]
  COORD --> ADDR
  ADDR --> REVIEW[Review service, work, address, date and time]
  REVIEW -->|Customer explicitly confirms| API[Existing booking API and server-side validation]
  API --> BOOK[Booking created or truthful validation error]

  PH[Partner Home] --> PPS[Check permission status on app open]
  PPS -->|Partner taps Check GPS| PGPS[One-time foreground GPS check]
  PGPS --> LOCAL[Show local readiness only; no transmission or persistence]
```

- A GPS coordinate is not a postal address. A new GPS selection clears previously entered address text; the Customer must enter/confirm the matching full address and PIN before booking.
- Customer bottom navigation routes to Home, Bookings, Support and Profile. Partner bottom navigation routes to its existing job, booking, earnings, profile and support sections.
- The external Google Maps URL is a handoff only. It is not embedded map rendering, pin selection, Places autocomplete, reverse geocoding or Routes/ETA.
- Partner GPS readiness is not Rule 198 mutual active-booking tracking. Rule 198 remains a separate booking-scoped, explicitly consented flow.
- The generated apps/*/www/index.html entry points are packaging mirrors of the canonical apps/*/index.html source and must remain byte-for-byte synchronized.


## Shared app navigation and lifecycle bridge (2026-12-18)

```mermaid
flowchart TD
  NAV[Role bottom navigation or module selection] --> ROUTE[Role-specific screen router]
  ROUTE --> HIST[History state / active screen]
  BACK[Android system Back] --> APP[Capacitor App bridge]
  APP --> HANDLER[Role-specific Back handler]
  HANDLER -->|Nested route exists| PREV[Return to previous screen]
  HANDLER -->|Root screen| EXIT[Explicit root exit policy]
  HOME[Android Home / minimize] --> OS[Android backgrounds app]
  OS --> SNAP[Save safe route and scroll offsets]
  SNAP --> RESUME[Recent Apps / app resume]
  RESUME --> RESTORE[Restore route and scroll; keep in-memory form state]
  RESTORE --> REFRESH[Dispatch taskbuddy:resume]
  REFRESH --> DATA[Refresh authorized live data without screen reset]
```

- Shared runtime source: `packages/app-lifecycle/app-lifecycle.js`; generated copies live under each role's `www/packages/app-lifecycle/` directory and are copied by `scripts/write-web-version.mjs`.
- Role-specific routing remains in the Customer, Partner and Founder/Admin app sources. The shared bridge must not bypass role authorization or change business workflows.
- The bridge stores only the active safe route and scroll offsets in session-scoped storage. It does not persist credentials, OTPs, payment secrets or file contents.
- Android Home/minimize is an OS action. App-state resume must not trigger logout, route rollback, screen recreation or background location tracking.
