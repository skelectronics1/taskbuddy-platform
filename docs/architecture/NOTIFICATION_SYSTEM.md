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
