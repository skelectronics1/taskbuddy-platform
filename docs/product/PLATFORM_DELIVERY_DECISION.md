# TaskBuddy Platform Delivery Decision

**Owner-confirmed:** 2026-12-13  
**Status:** Approved product direction; implementation and deployment remain in progress.

## 1. Customer and Partner
- Customer experience is an Android app distributed through Google Play Store/direct APK. No public Customer website.
- Partner experience is an Android app distributed through Google Play Store/direct APK. No public Partner website.
- Both apps use the shared TaskBuddy Supabase backend and role-specific workflows; do not create disconnected demo products.
- Each app has its own role-scoped personal SAARTHI AI assistant.

## 2. Founder/Admin
- Founder/Admin has a dedicated private Android app and a private browser-based Admin website.
- The Admin website must not be publicly accessible. Put Cloudflare Access in front of its Pages hostname, allow only the Founder/explicitly authorized identities, and retain Supabase authentication and server-side role authorization inside the app.
- Never rely on an obscure URL, hidden navigation, client-side checks, or Cloudflare Access alone as authorization.
- Every protected database row and action must also be protected by Supabase RLS/Edge Function authorization, resource-level permissions, secure session handling, audit logging, and least privilege.
- Admin website and Admin Android app must use the same backend, roles, data, reports, and authorized capabilities.
- Admin app distribution remains private/restricted; do not publish it as a publicly discoverable consumer app.

## 3. Web hosting
- Only the Founder/Admin website is in scope for Cloudflare Pages; it must remain private behind Cloudflare Access and also enforce Supabase authentication, server-side role authorization and resource-level permissions.
- Customer and Partner web output directories are app-bundled Android resources, not public websites; do not create or deploy public Pages projects for them.
- The private Admin website is a later/manual delivery phase after Android APKs. Do not auto-publish it as a production deployment without explicit Owner approval.
- The existing `taskbuddy-platform` Cloudflare Worker is a separate deployment target; do not assume it automatically publishes the private Admin Pages site.
- A directory being deployable as static files does not mean its features are complete. Verify parity with the private Admin Android app before claiming completion.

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
- The private Admin website must be deployed only after explicit Owner approval and checked from a signed-out/incognito session; verify Cloudflare Access default-deny and Supabase/server-side authorization. No Customer/Partner public website deployments.
- Customer/Partner apps and Admin interfaces use the approved TaskBuddy backend only; never connect MAHADEV/DRAGON or VALMO.
- Do not claim deployment or release until build, security, role-isolation, RLS, workflow and rollback checks pass.


## Superseding delivery clarification — 15 December 2026

The 14 December 2026 consolidated Master Rule Register (page 12) is later than the 13 December 2026 direction recorded above. It supersedes the earlier public Customer/Partner website scope. The current four deliverables are Customer Android, Partner Android, private Founder/Admin Android, and private Founder/Admin website. Customer/Partner public websites are excluded. Current priority is Android APKs first; private Admin website later/manual. This document's earlier public Customer/Partner website statements and three-public-website hosting plan are obsolete and must not trigger deployments.
