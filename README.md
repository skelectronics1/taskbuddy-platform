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
- Founder/Admin: private Android app only; no website/dashboard is part of the product.
- AI assists operations but does not autonomously make high-impact decisions.

## Planned repository structure

- `apps/customer` — Customer application
- `apps/partner` — Partner application
- `apps/founder` — private Founder/Admin Android application
- `packages/domain` — shared domain contracts and validation
- `packages/ui` — neutral reusable UI primitives
- `supabase/migrations` — database migrations
- `supabase/functions` — Edge Functions
- `supabase/tests` — database and policy tests
- `docs` — product specification, architecture, security, and roadmap

## Current status

Capacitor workspace foundation has been started for the three Android apps. The existing Customer HTML has been preserved and copied into its Capacitor web-assets folder. Partner and private Founder/Admin Android shells exist; the Admin website surface has been removed by Owner direction. Native Android projects have not yet been generated; dependencies have not been installed or built; no APK/AAB, app-store release, production backend expansion or deployment is claimed. Secrets and service-role keys must never be committed to Git.


## Confirmed delivery model

All three experiences are Android apps only: Customer, Partner, and private Founder/Admin. Do not create, host, deploy, or maintain any website or web dashboard. All three apps use the same TaskBuddy Supabase backend with strict role-based access. See [Platform Delivery Decision](docs/product/PLATFORM_DELIVERY_DECISION.md).
