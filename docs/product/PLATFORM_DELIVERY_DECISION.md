# TaskBuddy Platform Delivery Decision

**Owner-confirmed:** 2026-12-13  
**Status:** Approved product direction; implementation and deployment remain in progress.

## 1. Customer and Partner
- Customer experience is an Android app distributed through Google Play Store/direct APK, plus a public Customer website.
- Partner experience is an Android app distributed through Google Play Store/direct APK, plus a public Partner website.
- The web experiences should use the same role-specific workflows and shared TaskBuddy Supabase backend as their corresponding Android apps; do not create disconnected demo products.
- Each app has its own role-scoped personal SAARTHI AI assistant.

## 2. Founder/Admin
- Founder/Admin has a dedicated private Android app and a private browser-based Admin website.
- The Admin website must not be publicly accessible. Put Cloudflare Access in front of its Pages hostname, allow only the Founder/explicitly authorized identities, and retain Supabase authentication and server-side role authorization inside the app.
- Never rely on an obscure URL, hidden navigation, client-side checks, or Cloudflare Access alone as authorization.
- Every protected database row and action must also be protected by Supabase RLS/Edge Function authorization, resource-level permissions, secure session handling, audit logging, and least privilege.
- Admin website and Admin Android app must use the same backend, roles, data, reports, and authorized capabilities.
- Admin app distribution remains private/restricted; do not publish it as a publicly discoverable consumer app.

## 3. Web hosting
- Use three separate Cloudflare Pages projects connected to the same GitHub repository:
  - Customer output directory: `apps/customer/www` (public)
  - Partner output directory: `apps/partner/www` (public)
  - Founder/Admin output directory: `apps/founder/www` (private behind Cloudflare Access)
- No custom domain is required for initial Pages testing; use the assigned `pages.dev` hostnames. Connect an owned domain later.
- The existing `taskbuddy-platform` Cloudflare Worker is a separate deployment target; do not assume it automatically publishes the three Pages sites.
- A directory being deployable as static files does not mean its features are complete. Verify parity with the Android apps before claiming completion.
- Google OAuth can be tested with authorized test users before domain ownership, but public production verification/branding must wait for an owned and verified domain.

## 4. Unified Admin capabilities
The same Admin backend and authorization model powers the private Android app and website. The system includes Customer/Partner management, services, bookings, operations, Finance, Support, Safety, Technology, notifications, reports, audit records and the proactive SAARTHI AI Business Manager as those modules become implemented and connected to authoritative data.

## 5. SAARTHI AI
- Every Customer and Partner has an individual role-scoped personal assistant.
- Founder/Admin SAARTHI AI acts as a proactive AI Business Manager: monitors authorized business and app-health signals, prepares evidence-backed reports, identifies problems before complaints where telemetry permits, recommends improvements, tracks authorized work and verifies outcomes.
- AI must state coverage gaps and uncertainty. It must not fabricate health or business reports.
- High-impact financial, safety, dispute, suspension, policy and production-release decisions require authorized human approval.
- New rules, features, telemetry categories and personal-data collection require explicit Owner approval before production activation.

## 6. Delivery and release boundaries
- Android apps must be built, signed, tested on real devices and prepared for Play Store and direct APK distribution.
- All three web projects must be deployed and checked independently; Admin privacy must be verified from a signed-out/incognito session.
- Customer/Partner apps and Admin interfaces use the approved TaskBuddy backend only; never connect MAHADEV/DRAGON or VALMO.
- Do not claim deployment or release until build, security, role-isolation, RLS, workflow and rollback checks pass.

## Latest owner-confirmed correction (2026-12-27)

This addendum supersedes conflicting parts of the 2026-12-13 delivery direction above:

- **Customer:** Android app plus public Customer Website. Both must use one canonical Customer source and share UI, business logic, API clients, configuration and modules. Do not build a separate duplicate Customer web-app implementation.
- **Partner:** Android app only. Do not create or maintain a separate public Partner website/web app.
- **Founder/Admin:** dedicated private Android app plus private browser-based Admin website behind Cloudflare Access, with Supabase role/RLS and server-side authorization still enforced.
- All clients use the same unified Supabase backend. Customer/Partner public app access and Founder/Admin private access remain separate security boundaries.
- The existing three Cloudflare Pages projects are not proof that all three web products should be public: Customer is public, Partner public web is excluded, Founder/Admin Pages remains private behind Cloudflare Access.
