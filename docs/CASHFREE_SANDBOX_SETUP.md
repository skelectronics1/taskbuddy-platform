# TaskBuddy Cashfree Sandbox Setup

Deployed Edge Function: `taskbuddy-cashfree-payments`.

- Sandbox API host: `https://sandbox.cashfree.com/pg`
- API version: `2025-01-01`
- Test amount: INR 1.00, fixed on the server
- Webhook: `https://pmfsdxdtaeoahibvcqnx.supabase.co/functions/v1/taskbuddy-cashfree-payments?hook=1`

## Required Supabase Edge Function secrets

Open Supabase Dashboard → Project Settings → Edge Functions → Secrets. Add these two values from your Cashfree TEST/Sandbox credentials:

- `CASHFREE_CLIENT_ID`
- `CASHFREE_CLIENT_SECRET`

Never put these secrets in the Customer App, Android APK, GitHub, or chat. The function uses Supabase's standard server environment variables `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

After adding both secrets, open Customer App → Payments → Run ₹1 Sandbox Test Payment. Complete checkout using Cashfree's official sandbox test instruments. The app verifies the final state against Cashfree's server API; it does not trust the browser redirect alone. Webhook signature validation checks the raw request body and Cashfree signature/timestamp headers.

This is sandbox-only, not live payment activation. Do not use production keys or switch the API host until production readiness, live webhook, legal/compliance, refunds and end-to-end checks are separately completed. Booking payments require a Founder/Admin-confirmed final quote. The ₹1 gateway test is not linked to a booking and is not a real invoice. Refunds remain Admin-reviewed.
