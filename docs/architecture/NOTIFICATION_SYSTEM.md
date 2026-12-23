# TaskBuddy Notification System

## Scope

One notification platform serves all four interfaces:
- Customer Android app
- Partner Android app
- Founder/Admin Android app
- Private Admin website

Supabase is the source of truth. GitHub owns the schema migration, Edge Function source and client integration. Cloudflare hosts only the Admin website. Android push delivery is provider-backed and must not depend on an app being open.

## Delivery layers

1. **Durable inbox** — every notification is first stored in `public.notifications`. The inbox supports unread/read state, priority, category, deep-link data, expiry and a per-user deduplication key.
2. **Foreground live updates** — clients subscribe to their own notification rows through Supabase Realtime. The inbox is fetched on sign-in/app resume so a dropped WebSocket event never loses a notification.
3. **Background Android push** — registered Android devices are stored in `public.push_devices`; Firebase Cloud Messaging (FCM) delivers when an app is backgrounded or closed.
4. **Delivery ledger and retry** — `public.notification_delivery_attempts` records each device attempt, provider message ID, errors, invalid tokens and retry scheduling. A server-side worker will retry transient failures with bounded exponential backoff and disable invalid tokens.
5. **Admin alerting** — operational alerts are delivered to the authorized Founder/Admin user(s), with severity and event category. Sensitive actions remain approval-gated; a notification never authorizes a payment, refund, KYC decision or suspension.

## Security requirements

- Notifications are inserted by trusted server-side code only. No client insert grant is provided.
- A user can read only rows where `user_id = auth.uid()`.
- A user can update only `read_at` on their own notification.
- Device registration is limited to the authenticated user and the role in `app_metadata.taskbuddy_role`; user-editable metadata must never authorize a role.
- Delivery attempts are server-only; FCM service-account credentials stay in Supabase Edge Function secrets.
- Never put service-role keys, Firebase private keys or FCM credentials in GitHub source, Android bundles or browser code.
- Admin notifications are addressed to explicit authorized Admin user IDs; no broad cross-user notification read policy.

## Notification event catalogue

| Event | Recipient | Priority |
|---|---|---|
| Booking created / accepted / partner assigned / status changed | Customer and relevant Partner | High |
| Partner new eligible job | Partner | High |
| Customer scope, time, price or Partner approval required | Customer | High |
| Payment received / payment failed / refund request update | Customer, Admin as applicable | High |
| Partner onboarding / KYC status change | Partner and Admin | High |
| Support ticket created / updated | Requester and Admin | Normal/High |
| New feedback or operational failure | Admin | Normal/High |
| Security, payment reconciliation or service outage | Admin | Critical |

Only events supported by verified backend state should be emitted. Do not send booking/payment success notifications before the corresponding transaction is confirmed.

## Reliability and UX

- Deduplicate with a stable event key per user and business event.
- Persist before attempting push; the inbox remains authoritative if FCM is unavailable.
- Retry transient provider/network errors with capped exponential backoff; do not retry invalid/unregistered tokens.
- Track queued, sent, failed and invalid-token outcomes separately. Provider acceptance is not the same as device display/read.
- Reconcile unread count from the database after reconnect/resume.
- Respect notification permission and user preferences; critical account/security notices cannot be silently converted into marketing.
- Keep payloads minimal: no Aadhaar, payment secrets, private documents or sensitive personal data in push text.
- Deep links must re-check authentication and RLS after opening.

## Current implementation boundary

The additive schema migration is prepared in this branch. It is not yet applied to production. Existing migration history in Supabase uses version identifiers that differ from several repository filenames, so the notification migration must be reviewed and applied as a single new migration after that history is reconciled.

The following are required before background push can be enabled:
- A Firebase project for TaskBuddy with Android apps registered using the final package IDs.
- FCM HTTP v1 service-account credentials stored only as Supabase Edge Function secrets.
- Capacitor Push Notifications plugin and native Android Firebase configuration in each Android app.
- A server-side dispatch worker, retry scheduler and database event producers.
- Real-device tests for foreground, background, killed-app, logout/token rotation, duplicate prevention and permission-denied cases.

The Admin website gets durable in-app notifications and realtime updates. Browser push is a separate opt-in enhancement; it must not be assumed merely because the Admin website is hosted on Cloudflare.

## Release gates

Do not mark the system production-ready until all four interfaces are connected, the push provider secrets are configured, the delivery worker is deployed, RLS and security advisors are clean, and end-to-end delivery has been verified on physical Android devices.


## Smart Partner Notification Experience

Partner notifications are a high-priority operational workflow, not a generic message feed.

### Job alert card
- Put the service/category name first in a strong, instantly scannable heading.
- Show only verified decision-making facts: pickup/service area, approximate distance or ETA only when location permission and fresh location data exist, task summary, customer-provided photos/documents indicator, expected time window, and estimated Partner net earning where the pricing record supports it.
- Clearly distinguish **New job**, **Action required**, **Booking changed**, **Customer waiting**, and **System notice**.
- Give a clear action and deadline (for example, review/accept/decline before expiry) only when the backend has actually opened that action window.
- Opening a push must deep-link to the exact booking/action and re-check current eligibility and booking state. If the job was already assigned or expired, show a calm “No longer available” state rather than a stale accept button.
- Never expose customer phone/address or sensitive details before the relevant booking/assignment authorization.

### Fairness and noise control
- Preserve fair job distribution. Do not use notification click speed, paid boosts or opaque engagement scores to unfairly rank Partners.
- Notify only Partners who meet the verified category, service-area, availability, capacity and required-document rules.
- Collapse repeated updates for the same booking into one updated card; do not send a separate push for every internal status write.
- Batch low-priority summaries; deliver genuinely time-sensitive job offers and customer approvals promptly.
- Let Partners control non-critical categories and quiet hours. Do not suppress booking-critical, safety or account-security events; queue and surface them at the next permitted opportunity where legally/product appropriate.
- Make sound/vibration behavior respectful and configurable. Avoid endless repeated alarms; escalation must have a real expiry and a server-side business reason.
- Show notification history, unread count, booking state, and the reason an alert was sent.

## Smart Founder/Admin Notification Command Center

Founder/Admin alerts should be intelligent, concise and actionable while remaining calm and visually clean.

### Priority and grouping
- **Critical:** confirmed security incident, payment reconciliation mismatch, service outage or a production delivery failure affecting users.
- **High:** booking stuck beyond its SLA, partner supply gap affecting launch readiness, repeated booking failures, payment/refund requiring Founder review, or KYC review awaiting authorized decision.
- **Normal:** new support/feedback, routine partner onboarding progress, daily operations summaries.
- **Info:** deployments, scheduled jobs and non-actionable system health summaries.
- Group related events into one incident/alert thread (same booking, payment, partner or outage) with a live event timeline and a count of affected records. Avoid flooding the Founder with duplicate alerts.

### Actionable alert design
- Every alert should answer: **What happened? Why does it matter? What needs attention? By when?**
- Include source module, affected record link, event time, severity, concise evidence, current owner/status and recommended next step.
- Use clear actions such as Open booking, Review KYC, View payment, Assign follow-up, Acknowledge or Snooze. Actions must be permission-checked server-side and should open the relevant module.
- Acknowledge/snooze changes alert workflow state only; they must never approve a refund, release money, verify identity, suspend a Partner or change a business rule.
- Money movement, refunds, Partner suspension/reactivation, KYC decisions, launch activation and policy changes remain explicitly Founder-approved.
- Critical incidents should escalate to the authorized Founder channel if unacknowledged after a configured SLA; escalation is logged and deduplicated.

### Clean and intelligent presentation
- One compact inbox with tabs/filters for All, Action required, Critical, Bookings, Partners, Payments, Support and System.
- Keep critical items visible at the top; use restrained severity indicators, readable typography, short summaries and consistent timestamps.
- Provide unread count, grouped timeline, search, mark-read, acknowledge, snooze and resolved history.
- Daily digest should summarize only meaningful changes, exceptions, unresolved items and launch readiness; do not repeat every routine event.
- SAARTHI may summarize evidence and recommend next steps, but must label AI-generated recommendations and never perform approval-gated actions autonomously.
- Admin Android and Admin website must show the same alert records, state, permissions and action history from Supabase.

## Notification preferences and observability

- Store preferences per user, role, channel and event category; server-side policy determines which critical/security events cannot be disabled.
- Record event creation, queue time, provider attempt, provider acceptance/failure, read/acknowledged time and resolution time.
- Provide operational metrics: queued backlog, delivery success/failure, retry age, invalid device tokens, unread critical alerts and time-to-acknowledge.
- Keep analytics aggregated; never expose one user's private notification content to another role.
