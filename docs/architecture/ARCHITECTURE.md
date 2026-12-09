# TaskBuddy Technical Architecture

**Status:** Proposed foundation; implementation decisions are recorded as Architecture Decision Records (ADRs) when validated.

## 1. System shape

One Git monorepo hosts three independently deployable frontend applications and shared domain packages. They are distinct products at the presentation and navigation layer, backed by one new TaskBuddy Supabase project with strict role- and resource-level authorization.

```
Customer PWA      Partner PWA      Founder/Admin PWA
     |                 |                    |
     +-----------------+--------------------+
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
- web push subscriptions and delivery;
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

## 9. Quality gates

Every release must pass type/lint/build checks, automated unit/integration tests, RLS negative tests, critical workflow tests, dependency/security review and responsive Android browser checks. Production deployment requires an explicit release checklist and rollback plan.
