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
- Android-first responsive web/PWA delivery.
- AI assists operations but does not autonomously make high-impact decisions.

## Planned repository structure

- `apps/customer` — Customer application
- `apps/partner` — Partner application
- `apps/founder` — Founder/Admin application
- `packages/domain` — shared domain contracts and validation
- `packages/ui` — neutral reusable UI primitives
- `supabase/migrations` — database migrations
- `supabase/functions` — Edge Functions
- `supabase/tests` — database and policy tests
- `docs` — product specification, architecture, security, and roadmap

## Current status

Repository foundation only. No production backend, live app, payment integration, or deployment is claimed to exist yet. Secrets and service-role keys must never be committed to Git.
