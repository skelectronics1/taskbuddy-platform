# TaskBuddy

**Everyday help. Trusted local partners.**

A fresh rebuild of TaskBuddy as three distinct applications:

- Customer App
- Partner App
- Founder/Admin App

## Architecture principles

- Independent new Supabase backend; no reuse or connection to MAHADEV/DRAGON, VALMO, or the previous Apper backend.
- Separate app experiences, navigation, design systems, and role-specific workflows.
- Product rules remain the source of truth; Final, Pending, and Future statuses must not be conflated.
- Security, server-side authorization, database Row Level Security, auditability, and privacy are foundational.
- Customer and Partner: Android apps distributed through Google Play Store and direct APK.
- Founder/Admin: private Android app plus private Admin-only website; both use one unified private Admin system.
- AI assists operations but does not autonomously make high-impact decisions.

## Planned repository structure

- `apps/customer` — Customer application
- `apps/partner` — Partner application
- `apps/founder` — private Founder/Admin Android application
- `apps/admin-web` — private Admin-only website
- `packages/domain` — shared domain contracts and validation
- `packages/ui` — neutral reusable UI primitives
- `supabase/migrations` — database migrations
- `supabase/functions` — Edge Functions
- `supabase/tests` — database and policy tests
- `docs` — product specification, architecture, security, and roadmap

## Current status

Capacitor workspace foundation has been started for the three Android apps. The existing Customer HTML has been preserved and copied into its Capacitor web-assets folder. Partner and private Admin Android shells plus a private Admin website shell exist, but they are placeholders—not functional authenticated apps. Native Android projects have not yet been generated; dependencies have not been installed or built; no APK/AAB, app-store release, production backend expansion or deployment is claimed. Secrets and service-role keys must never be committed to Git.


## Confirmed delivery model

Customer and Partner are Android apps (Google Play Store + direct APK); do not build separate public websites for them. Founder/Admin has a private Android app and a private Admin-only website. Both Admin interfaces must provide the same authorized modules and use the same backend, permissions, reports and SAARTHI AI Business Manager. The Admin app must not be publicly discoverable. See [Platform Delivery Decision](docs/product/PLATFORM_DELIVERY_DECISION.md).
