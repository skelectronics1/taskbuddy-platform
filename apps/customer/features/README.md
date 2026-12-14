# Customer app feature map

Customer UI is organized by responsibility. Backend workflows and existing element IDs remain unchanged during the visual migration.

- `auth/`: signup, OTP, login, password recovery and session restoration.
- `dashboard/`: Customer home, service discovery entry point, marketplace layout and visual theme.
- `services/`: service catalogue, search, category selection and availability messaging.
- `bookings/`: booking request form, validation, booking history and status tracking.
- `support/`: support request form and support history.
- `profile/`: customer profile, addresses, payments, updates, preferences and account security.
- `notifications/`: in-app notification centre.
- `assistant/`: SAARTHI chat interface.
- `shared/`: design tokens, diagnostics and shared UI helpers.

## Migration rule

Move one feature at a time, keep root web and Capacitor `www/` copies in parity, and retain the existing Supabase/RLS contracts. Do not duplicate business logic or create parallel data stores.
