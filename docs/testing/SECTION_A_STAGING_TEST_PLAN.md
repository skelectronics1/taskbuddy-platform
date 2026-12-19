# TaskBuddy Section A — Customer Staging Test Plan

**Environment:** isolated Supabase Staging project `ikiwbynlobyyquiwwymp`  
**Release channel:** testing only; do not use production customer data or real payments. Staging APKs use separate `.staging` Android package IDs and launcher names, so they can be installed alongside Production apps.

## Test access

- Customer staging OTP numbers: `9999999999` and `8888888888`
- Staging OTP for those two numbers only: `246810`
- These test numbers use the staging test path; no SMS is sent.
- Use a real email inbox only if testing email verification deep links. Do not use a production Customer account.

## Staging identity availability

- The Staging Auth database starts empty; no Production Customer, Partner or Founder accounts or personal data were copied.
- Customer signup can be tested with the two fixed Staging OTP numbers above.
- Partner sign-in and assignment flows require a separately provisioned Staging Partner account that passes the mandatory KYC/onboarding flow. Do not use fabricated KYC data.
- Founder/Admin sign-in requires a separately provisioned Staging Founder identity. Production credentials do not authenticate against this isolated project.
- The APKs are installable and target Staging, but Partner/Admin authenticated workflows remain gated until their Staging identities are provisioned.

## Customer App

1. Sign up with a staging test number, verify OTP, and submit first name, last name, DOB, gender and email. Confirm no password or Google login is requested.
2. Sign out and sign in again using mobile OTP only.
3. Edit first name, last name, DOB and gender; save and reload to confirm Supabase persistence.
4. Change email. Open the newest verification email on the same Android device; confirm it opens TaskBuddy and displays successful verification. Also test Resend.
5. Change mobile from `9999999999` to `8888888888`: verify the current-number OTP first, then the new-number OTP, then confirm. Confirm the new number is primary and the profile/booking history remains on the same account.
6. Save a Home, Work or Other address with all optional building/flat/floor/block/street/locality/landmark/instructions fields.
7. In Saved Addresses, search a landmark/address, choose a result, open the map, drag the pin and tap another map location. Save and reload; verify coordinates persist. Separately test GPS permission granted and denied.
8. In the Booking Form itself, search a service location, select a result, move the map pin, submit a booking and confirm the Partner sees that exact service pin after assignment.
9. Submit a booking when the service category and service area are enabled in Staging. Confirm the Customer screen does not display the internal booking number.
10. Open Booking History. Verify Upcoming, Ongoing, Completed and Cancelled groups, open Booking Details, inspect activity and payment records, print a booking summary, and load older history.
11. Create a Support request, reply to it, and load older support requests. Use a Founder/Admin staging account to reply and confirm the Customer receives an in-app notification.
12. Open Settings and test all ten sections: My Profile, Saved Addresses, Payment & Wallet, Notifications, Language, Account Security, Privacy & Permissions, Help & Support, Delete Account and Logout.
13. Save notification preferences. Confirm in-app notification entries appear for booking status, linked payment status and Admin support replies; mark one as read.
14. Submit a Delete Account request. Confirm it appears as Pending and the account remains active; this is a review request, not immediate deletion.

## Partner App

1. Sign in using a Staging Partner account.
2. Confirm live offer cards and assigned jobs do not display the internal booking number.
3. After assignment, confirm the assigned service address and Customer-selected map pin link open correctly.
4. Confirm the Customer-facing booking reference remains Pending until its format is approved.

## Known limits in this staging build

- Customer-facing Booking Reference Number format is still Pending; no number is invented or substituted with the internal ID.
- Payment & Wallet displays payment history; a Customer wallet balance is not available in this build. Do not enable real payment gateways for this test.
- SMS, push, email and WhatsApp notification preferences are stored, but external delivery remains off until the corresponding provider is configured and Founder-enabled. In-app notifications are connected.
- Language preference is persisted (English/Hindi); full translation of every Customer screen is not yet complete.
- Delete Account submits a review request. It does not erase the Auth account or historical bookings.
- Email deep-link, GPS permission, map interaction, printing and Android navigation require physical-device verification.

## Release safety

All three APKs must point to Staging Supabase and use the Staging OTA endpoint. Automatic OTA bundle updates are disabled in this test build. No Production database migration, Edge Function deployment, Cloudflare production deployment or Play Store release is part of this Section A test.
