# TaskBuddy Customer App Architecture

This app uses one Supabase project/backend for the Customer, Partner and Founder/Admin experiences. The Customer client must not implement authoritative booking, partner selection, pricing, payment or OTP security rules.

## Folder ownership

- `index.html`: document shell, auth bootstrap and temporary legacy integration point. Keep new feature logic out of this file.
- `styles/`: visual tokens and page/component styles. Do not place business logic here.
- `modules/dashboard/`: Customer home composition, navigation and dashboard-only presentation.
- `modules/services/`: service catalogue rendering and service-specific guidance. Service definitions are keyed by the database category `slug`/name; the database remains the source of truth for which services are active.
- `modules/booking/`: booking form state, client-side validation and status presentation. The database constraints and Edge Functions remain authoritative.
- `modules/matching/`: thin client adapter for the server-side booking dispatch function. Never choose or rank Partners in the browser.
- `modules/auth/`: auth screens and OTP client adapter. OTP generation, rate limits, expiry, verification and account provisioning remain server-side.
- `modules/profile/`: profile, addresses, payment history and account settings.

## Booking and matching contract

1. Customer selects a service from the active Supabase catalogue.
2. The service module shows guidance and service-specific information before the booking form.
3. Client validation checks completeness only; it is not a security boundary.
4. The app inserts a requested booking using the authenticated Customer identity and server-governed area/service controls.
5. The app invokes `taskbuddy-booking-dispatch`. Partner eligibility, availability, fairness and offer creation must be enforced by the server function and database.
6. The app shows the server response and reads booking status from Supabase Realtime/poll fallback.
7. Booking start OTP must be generated and verified by `taskbuddy-booking-start`; never generate or compare OTPs in the browser.

## Safe change rules

- Add or modify a service guide in `modules/services/service-guides.js`; do not change booking/auth code for copy or presentation-only edits.
- Service availability is controlled by Supabase catalogue + area/service controls, not hard-coded client flags.
- Add new UI in its owning module and expose a small function contract. Avoid global DOM handlers and duplicate event listeners.
- Keep root and `www/` entrypoints in parity until the build pipeline is changed to generate one from the other.
- Do not activate services, change prices, alter matching rules, or deploy provider credentials as part of a UI-only change without explicit approval.
