## Partner assigned-booking in-app map — implementation checkpoint (2026-12-19)

- Partner assigned-booking query already retrieves `address_snapshot`; Customer booking creation stores the selected map pin as `address_snapshot.latitude` and `address_snapshot.longitude`. The Partner UI now exposes an in-app map action only when both finite coordinates are present.
- The map uses the existing Capacitor Google Maps plugin, centers on the persisted booking pin, and shows the assigned service location. It does not fabricate a road route, distance, travel time or ETA.
- The optional “Show my location” action requests/uses device location only after a Partner tap, adds a one-time position to the map, and explicitly does not start background tracking or share coordinates with Customer/Admin.
- The existing `maps_provider` Admin feature control is checked before opening the map. Missing coordinates, disabled feature control, missing key, denied permission or map SDK failure retain the textual assigned-address fallback.
- Android build workflow now supports a separate Android-restricted `TASKBUDDY_MAPS_ANDROID_PARTNER` secret; it is injected into the generated Partner manifest and runtime config without committing the key.
- Release gate: add/verify a Google Maps Android key restricted to package `com.taskbuddy.partner` and the Partner signing certificate fingerprint, then rerun CI and verify map rendering on a physical Android device. Until that secret is configured, the Partner map intentionally reports that Maps is unavailable.
- Live road routing/ETA, navigation guidance, and Rule 198 live sharing remain separate unimplemented/disabled capabilities; do not represent the two-pin map as live tracking.

# TaskBuddy Technical Architecture

**Status:** Proposed foundation; implementation decisions are recorded as Architecture Decision Records (ADRs) when validated.

## 1. System shape

One Git monorepo hosts Customer Android + the owner-approved public Customer Website, Partner Android only, and private Founder/Admin Android + private Admin Website, plus shared domain packages. There is no public Partner Website. The Customer Website and APK share one canonical Customer source wherever technically possible. All apps use one TaskBuddy Supabase project with strict role- and resource-level authorization. Customer and Partner distribution is Google Play Store + direct APK; Admin app distribution remains private/restricted.

```
Customer Android   Customer Website   Partner Android   Private Founder/Admin Android + Admin Website
      App              Public             App                  Private
       |                 |                 |                       |
       +-----------------+-----------------+-----------------------+
                       |
             Supabase Auth / API
                       |
        Postgres + Row Level Security
                       |
    Storage | Edge Functions | Realtime
                       |
       Notification and external providers
```

## 2. Repository layout

- `apps/customer` — Customer experience
- `apps/partner` — Partner experience
- `apps/founder` — Founder/Admin experience
- `packages/domain` — domain types, state machines and shared business validation
- `packages/ui` — neutral accessible primitives only; each app owns its design system
- `supabase/migrations` — ordered SQL migrations
- `supabase/functions` — server-side Edge Functions
- `supabase/tests` — database, RLS and workflow tests
- `docs` — approved product, architecture, security and operational documentation

## 3. Backend boundaries

The new Supabase project is independent. No production credentials are stored in source control. Browser clients use only the public/anon key with RLS; service-role access is server-side only and never exposed to a browser.

Critical business transitions must be validated server-side. Client-side checks are UX only and are never security boundaries.

## 4. Identity and authorization

- Authentication identity is separate from application role/profile data.
- Roles and privileges are granted server-side through controlled workflows.
- A user must not be able to self-promote to Partner/Admin or edit verification outcomes.
- Founder/Admin routes require explicit authorization in both UI and backend.
- RLS is enabled for every exposed table; policies are least-privilege and tested for both allowed and denied access.
- Admin actions are auditable; privileged operations use server-side functions with explicit authorization.

## 5. Data design principles

- Use normalized relational data for core entities and explicit foreign keys.
- Use constrained status values/state machines for bookings, payments, verification and disputes.
- Store money as integer minor units or fixed-precision numeric with explicit currency; never use floating-point arithmetic for financial amounts.
- Store timestamps in UTC; render in the user's local timezone.
- Keep sensitive documents in private storage buckets with short-lived signed access and authorization checks.
- Define retention, deletion and export rules before launch.

## 6. Notifications

Notifications are event-driven and role-aware:
- in-app notification records;
- push notification subscriptions and delivery;
- email/SMS/WhatsApp integrations only after provider selection and consent/compliance review.

Notification delivery is not the source of truth. The underlying booking/payment/verification state remains authoritative. Use idempotency, retry limits, delivery status and audit-safe event identifiers. Avoid putting sensitive personal/payment details in push payloads.

## 7. AI and automation

AI features operate through bounded tools and explicit permission checks. Recommendations and classifications are distinguishable from completed actions. High-impact actions require human approval and audit trails.

## 8. Reliability and observability

- Structured server logs with secrets and sensitive data redacted.
- Error monitoring and operational health checks.
- Idempotent handling of payment and booking webhooks.
- Backups and tested restore procedure.
- Rate limits and abuse controls for authentication, booking, messaging and uploads.
- Clear incident response and access revocation procedure.

## 9. Proactive monitoring and AI Business Manager

The Founder/Admin SAARTHI AI is a proactive business manager. It consumes authorized, minimized event and telemetry streams from Customer App, Partner App and backend modules; reports on business performance; detects technical and operational anomalies; identifies gaps and improvement opportunities; prepares/follows up authorized work items; escalates critical issues; and verifies recovery. It must expose evidence, time window, coverage, severity, confidence, impact and action status. Monitoring must not use covert screen/keystroke capture or unrestricted private-message access. No report may be fabricated for a module without authoritative data.

## 10. Quality gates

Every release must pass type/lint/build checks, automated unit/integration tests, RLS negative tests, critical workflow tests, dependency/security review and real Android app/device checks for the selected packaging and distribution target. Production deployment requires an explicit release checklist and rollback plan.


## 11. Private Founder/Admin Android delivery

- Founder/Admin has a private Android app and a private browser-based Admin Website behind Cloudflare Access; both use the same backend, data, reports and authorization model.
- Every protected resource and action must be authorized server-side. Client-side screen hiding is not an access-control mechanism.
- Admin staff receive only explicitly granted role/resource permissions; Founder/Super Admin privileges are separately protected and auditable.
- Admin distribution is restricted. Do not publish the Admin app as a publicly discoverable consumer app; validate private Play distribution and controlled APK release options before release.


## 12. Shared Android navigation and app lifecycle

All three installed Android roles use the canonical `packages/app-lifecycle/app-lifecycle.js` bridge. Role-specific screen routers remain the source of truth for Customer Home/Bookings/Support/Profile, Partner Home/Jobs/Bookings/Earnings/Profile/Support, and authorized Founder/Admin modules. The shared bridge connects native Back and app-state events to those routers, snapshots the safe current route and scroll offsets on background/pagehide, restores them on resume, and emits a foreground-resume event so each role can refresh authorized live data without replacing the current screen.

Android Home/minimize is intentionally left to the operating system. When Android retains the process, in-memory forms and drafts remain intact. A process-restart restoration may recover only the safe route and scroll position; passwords, OTPs, payment secrets and file contents must never be persisted by this convenience layer. Native Back, Home/minimize, Recent Apps resume, keyboard/safe-area handling and form retention remain release acceptance tests on emulator and physical devices.
