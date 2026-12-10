# TaskBuddy Platform Delivery Decision

**Owner-confirmed:** 2026-12-10  
**Status:** Approved product direction; implementation not yet complete.

## 1. Customer and Partner
- Customer experience is an Android app distributed through Google Play Store and direct APK.
- Partner experience is an Android app distributed through Google Play Store and direct APK.
- Do not create separate public Customer or Partner websites.
- Each app has its own role-scoped personal SAARTHI AI assistant.

## 2. Founder/Admin
- Founder/Admin has a dedicated Android app and a dedicated Admin-only website.
- Both are private/restricted-access interfaces to one unified Admin system.
- The Android app and Admin website must expose the same authorized business modules, records, reports, controls, alerts and SAARTHI AI Business Manager capabilities, subject to responsive UX and role permissions.
- Neither Admin interface is public. Access is limited to the Founder and explicitly authorized Admin staff.
- Admin access requires server-validated roles and resource-level permissions, secure authentication/session handling, audit logging and least-privilege access.
- Admin app distribution must remain private/restricted; do not publish it as a publicly discoverable consumer app. Evaluate a suitable private Play distribution route and a controlled direct APK route before release.
- The Admin website is not a public marketing/customer/partner website.

## 3. Unified Admin capabilities
The same Admin backend and authorization model powers both interfaces. The system includes Customer/Partner management, services, bookings, operations, Finance, Support, Safety, Technology, notifications, reports, audit records and the proactive SAARTHI AI Business Manager as those modules become implemented and connected to authoritative data.

## 4. SAARTHI AI
- Every Customer and Partner has an individual role-scoped personal assistant.
- Founder/Admin SAARTHI AI acts as a proactive AI Business Manager: monitors authorized business and app-health signals, prepares A-to-Z evidence-backed reports, identifies problems before complaints where telemetry permits, recommends improvements, tracks authorized work and verifies outcomes.
- AI must state coverage gaps and uncertainty. It must not fabricate health or business reports.
- High-impact financial, safety, dispute, suspension, policy and production-release decisions require authorized human approval.
- New rules, features, telemetry categories and personal-data collection require explicit Owner approval before production activation.

## 5. Delivery and release boundaries
- Android apps must be built, signed, tested on real devices and prepared for Play Store and direct APK distribution.
- Admin website must be access-restricted at both UI and backend layers; hiding a URL or login screen alone is not security.
- Customer/Partner apps and Admin interfaces use the approved TaskBuddy backend only; never connect MAHADEV/DRAGON or VALMO.
- Do not claim deployment or release until build, security, role-isolation, workflow and rollback checks pass.
- Existing Customer PWA/web shell is a legacy starting point, not proof of Android app completion.
- Cloudflare production deployment remains under Owner control.
