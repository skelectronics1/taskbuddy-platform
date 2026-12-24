# TaskBuddy Master Rule Traceability — Complete 14 December 2026 Baseline

**Source:** `TaskBuddy_Master_Rule_Register_Complete.pdf` (12-page consolidated requirements baseline plus 2-page Rule 198 location-sharing addendum; discussion snapshot dated 14 December 2026, addendum dated 16 December 2026).
**Extraction integrity:** 268 numbered clauses transcribed, preserving source page, section-local number and wording. Stable IDs below are indexing IDs only; they do not replace or renumber the original rule references.
**Purpose:** One-by-one reconciliation of every baseline clause with later approved amendments, implementation evidence and acceptance tests.

## Status and evidence rules

- `Recorded baseline requirement — approval label not explicit`: present in the baseline PDF, but the PDF does not attach a separate Confirmed/Proposed/Pending label to that individual item.
- `Pending — do not implement`: explicitly listed in the PDF's Pending Decisions section.
- `Confirmed principle; parameters pending`: the base behavior is recorded, but the clause itself leaves one or more exact parameters unresolved.
- `Proposed/Pending`: explicitly described as proposed or pending in the source.
- `Not individually audited`: no rule-specific code-to-backend-to-test evidence has yet been attached in this traceability pass. A feature's mere presence in the app is not proof of completion.
- Later user-approved amendments supersede only the exact baseline point they explicitly change. The baseline text remains preserved.

## Baseline inventory

| Stable ID | Source page | Original section | Original local no. | Decision classification | Implementation/test status |
|---|---:|---|---:|---|---|
| MB-CUST-01 | User-approved amendment | Registration & Account Creation Rule 1 | N/A | Approved preference: verified mobile OTP, name, DOB and user-entered password before permanent account creation; no passwordless amendment. | Corrected in PR #26 branch: Customer and Partner signup forms now collect a user-chosen 12–128 character password; account Edge Function validates and persists it only after app-bound signup OTP/profile checks. CI and real Auth/session E2E still pending. |
| MB-CUST-02 | User-approved preference | Registration & Account Creation Rule 2 | N/A | Approved preference: Email/mobile + Password login; mobile OTP verifies phone ownership during signup; no Google sign-in. | Corrected in PR #26 branch: Customer and Partner login forms use Supabase password sign-in with email or verified mobile; OTP login/password-rotation path removed from the phone OTP function. CI and existing-account Auth E2E still pending. |
| MB-CUST-03 | 1 | Customer Profile, Signup, Address & Booking History | 3 | Confirmed principle; parameters pending | Audited — see Customer first-section audit |
| MB-CUST-04 | 1 | Customer Profile, Signup, Address & Booking History | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-05 | 1 | Customer Profile, Signup, Address & Booking History | 5 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-06 | 1 | Customer Profile, Signup, Address & Booking History | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-07 | 1 | Customer Profile, Signup, Address & Booking History | 7 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-08 | 1 | Customer Profile, Signup, Address & Booking History | 8 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-09 | 1 | Customer Profile, Signup, Address & Booking History | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-10 | 1 | Customer Profile, Signup, Address & Booking History | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-11 | 1 | Customer Profile, Signup, Address & Booking History | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-12 | 1 | Customer Profile, Signup, Address & Booking History | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-13 | 1 | Customer Profile, Signup, Address & Booking History | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-14 | 1 | Customer Profile, Signup, Address & Booking History | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-15 | 1 | Customer Profile, Signup, Address & Booking History | 15 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-CUST-16 | 1 | Customer Profile, Signup, Address & Booking History | 16 | Confirmed principle; parameters pending | Audited — see Customer first-section audit |
| MB-CUST-17 | 1 | Customer Profile, Signup, Address & Booking History | 17 | Recorded baseline requirement — approval label not explicit | Audited — see Customer first-section audit |
| MB-REWARD-01 | 1 | Customer Rewards, Membership, Referral & Campaigns | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-02 | 1 | Customer Rewards, Membership, Referral & Campaigns | 2 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-03 | 2 | Customer Rewards, Membership, Referral & Campaigns | 3 | Confirmed principle; parameters pending | Audited — see Customer Rewards audit |
| MB-REWARD-04 | 2 | Customer Rewards, Membership, Referral & Campaigns | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-05 | 2 | Customer Rewards, Membership, Referral & Campaigns | 5 | Confirmed principle; parameters pending | Audited — see Customer Rewards audit |
| MB-REWARD-06 | 2 | Customer Rewards, Membership, Referral & Campaigns | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-07 | 2 | Customer Rewards, Membership, Referral & Campaigns | 7 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-08 | 2 | Customer Rewards, Membership, Referral & Campaigns | 8 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-09 | 2 | Customer Rewards, Membership, Referral & Campaigns | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-10 | 2 | Customer Rewards, Membership, Referral & Campaigns | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-11 | 2 | Customer Rewards, Membership, Referral & Campaigns | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-12 | 2 | Customer Rewards, Membership, Referral & Campaigns | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-13 | 2 | Customer Rewards, Membership, Referral & Campaigns | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-14 | 2 | Customer Rewards, Membership, Referral & Campaigns | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-15 | 2 | Customer Rewards, Membership, Referral & Campaigns | 15 | Confirmed principle; parameters pending | Audited — see Customer Rewards audit |
| MB-REWARD-16 | 2 | Customer Rewards, Membership, Referral & Campaigns | 16 | Confirmed principle; parameters pending | Audited — see Customer Rewards audit |
| MB-REWARD-17 | 2 | Customer Rewards, Membership, Referral & Campaigns | 17 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-18 | 2 | Customer Rewards, Membership, Referral & Campaigns | 18 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-REWARD-19 | 2 | Customer Rewards, Membership, Referral & Campaigns | 19 | Recorded baseline requirement — approval label not explicit | Audited — see Customer Rewards audit |
| MB-PAY-01 | 2 | Payments, Wallet, Refunds & Receipts | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-02 | 2 | Payments, Wallet, Refunds & Receipts | 2 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-03 | 2 | Payments, Wallet, Refunds & Receipts | 3 | Confirmed principle; parameters pending | Audited — see Payment/Wallet audit |
| MB-PAY-04 | 3 | Payments, Wallet, Refunds & Receipts | 4 | Confirmed principle; parameters pending | Audited — see Payment/Wallet audit |
| MB-PAY-05 | 3 | Payments, Wallet, Refunds & Receipts | 5 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-06 | 3 | Payments, Wallet, Refunds & Receipts | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-07 | 3 | Payments, Wallet, Refunds & Receipts | 7 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-08 | 3 | Payments, Wallet, Refunds & Receipts | 8 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-09 | 3 | Payments, Wallet, Refunds & Receipts | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-10 | 3 | Payments, Wallet, Refunds & Receipts | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-11 | 3 | Payments, Wallet, Refunds & Receipts | 11 | Confirmed principle; parameters pending | Audited — see Payment/Wallet audit |
| MB-PAY-12 | 3 | Payments, Wallet, Refunds & Receipts | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-13 | 3 | Payments, Wallet, Refunds & Receipts | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-14 | 3 | Payments, Wallet, Refunds & Receipts | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-PAY-15 | 3 | Payments, Wallet, Refunds & Receipts | 15 | Recorded baseline requirement — approval label not explicit | Audited — see Payment/Wallet audit |
| MB-SUPPORT-01 | 3 | Notifications, Help & Support, Customer History | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-02 | 3 | Notifications, Help & Support, Customer History | 2 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-03 | 3 | Notifications, Help & Support, Customer History | 3 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-04 | 3 | Notifications, Help & Support, Customer History | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-05 | 3 | Notifications, Help & Support, Customer History | 5 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-06 | 3 | Notifications, Help & Support, Customer History | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-07 | 3 | Notifications, Help & Support, Customer History | 7 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-08 | 3 | Notifications, Help & Support, Customer History | 8 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-09 | 3 | Notifications, Help & Support, Customer History | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-10 | 3 | Notifications, Help & Support, Customer History | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-11 | 3 | Notifications, Help & Support, Customer History | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-SUPPORT-12 | 3 | Notifications, Help & Support, Customer History | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Notifications/Support audit |
| MB-CANCEL-01 | 3 | Cancellation, Late Arrival, Reassignment & Work Chat | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-02 | 3 | Cancellation, Late Arrival, Reassignment & Work Chat | 2 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-03 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 3 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-04 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-05 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 5 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-06 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 6 | Confirmed principle; parameters pending | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-07 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 7 | Confirmed principle; parameters pending | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-08 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 8 | Proposed/Pending | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-09 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-10 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-11 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-12 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-13 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-14 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-15 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 15 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-16 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 16 | Recorded baseline requirement — approval label not explicit | Audited — see Cancellation/Work Chat audit |
| MB-CANCEL-17 | 4 | Cancellation, Late Arrival, Reassignment & Work Chat | 17 | Proposed/Pending | Audited — see Cancellation/Work Chat audit |
| MB-MATCH-01 | 4 | Matching Algorithm, Fair Distribution & Fare Increase | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-02 | 4 | Matching Algorithm, Fair Distribution & Fare Increase | 2 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-03 | 4 | Matching Algorithm, Fair Distribution & Fare Increase | 3 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-04 | 4 | Matching Algorithm, Fair Distribution & Fare Increase | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-05 | 4 | Matching Algorithm, Fair Distribution & Fare Increase | 5 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-06 | 4 | Matching Algorithm, Fair Distribution & Fare Increase | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-07 | 4 | Matching Algorithm, Fair Distribution & Fare Increase | 7 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-08 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 8 | Confirmed principle; parameters pending | Audited — see Matching/Dispatch audit |
| MB-MATCH-09 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-10 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-11 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-12 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-13 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-14 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-15 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 15 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-16 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 16 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-17 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 17 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-18 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 18 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-19 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 19 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-20 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 20 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-21 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 21 | Confirmed principle; parameters pending | Audited — see Matching/Dispatch audit |
| MB-MATCH-22 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 22 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-23 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 23 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-MATCH-24 | 5 | Matching Algorithm, Fair Distribution & Fare Increase | 24 | Recorded baseline requirement — approval label not explicit | Audited — see Matching/Dispatch audit |
| MB-OTP-01 | 5 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 1 | Recorded baseline requirement — approval label not explicit | Audited — see OTP lifecycle audit |
| MB-OTP-02 | 5 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 2 | Recorded baseline requirement — approval label not explicit | Audited — see OTP lifecycle audit |
| MB-OTP-03 | 5 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 3 | Recorded baseline requirement — approval label not explicit | Audited — see OTP lifecycle audit |
| MB-OTP-04 | 5 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 4 | Recorded baseline requirement — approval label not explicit | Audited — see OTP lifecycle audit |
| MB-OTP-05 | 5 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 5 | Confirmed principle; parameters pending | Audited — see OTP lifecycle audit |
| MB-OTP-06 | 5 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 6 | Recorded baseline requirement — approval label not explicit | Audited — see OTP lifecycle audit |
| MB-OTP-07 | 5 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 7 | Confirmed principle; parameters pending | Audited — see OTP lifecycle audit |
| MB-OTP-08 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 8 | Confirmed principle; parameters pending | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-09 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-10 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-11 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-12 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-13 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-14 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-15 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 15 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-16 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 16 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-17 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 17 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-18 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 18 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-19 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 19 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-20 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 20 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-21 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 21 | Confirmed principle; parameters pending | Audited — see Safety/Ratings audit; implementation absent |
| MB-OTP-22 | 6 | OTP Lifecycle, Safety Center, Ratings & Public Profile | 22 | Recorded baseline requirement — approval label not explicit | Audited — see Safety/Ratings audit; implementation absent |
| MB-PARTNER-01 | 6 | Partner Rewards, Leaderboards & Customer Growth Benefits | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-02 | 6 | Partner Rewards, Leaderboards & Customer Growth Benefits | 2 | Confirmed principle; parameters pending | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-03 | 6 | Partner Rewards, Leaderboards & Customer Growth Benefits | 3 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-04 | 6 | Partner Rewards, Leaderboards & Customer Growth Benefits | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-05 | 6 | Partner Rewards, Leaderboards & Customer Growth Benefits | 5 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-06 | 6 | Partner Rewards, Leaderboards & Customer Growth Benefits | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-07 | 6 | Partner Rewards, Leaderboards & Customer Growth Benefits | 7 | Confirmed principle; parameters pending | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-08 | 6 | Partner Rewards, Leaderboards & Customer Growth Benefits | 8 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-09 | 7 | Partner Rewards, Leaderboards & Customer Growth Benefits | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-10 | 7 | Partner Rewards, Leaderboards & Customer Growth Benefits | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-11 | 7 | Partner Rewards, Leaderboards & Customer Growth Benefits | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-12 | 7 | Partner Rewards, Leaderboards & Customer Growth Benefits | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-13 | 7 | Partner Rewards, Leaderboards & Customer Growth Benefits | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-14 | 7 | Partner Rewards, Leaderboards & Customer Growth Benefits | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Incentives/Leaderboard audit |
| MB-PARTNER-15 | 7 | Partner Rewards, Leaderboards & Customer Growth Benefits | 15 | Confirmed principle; parameters pending | Audited — see Partner Incentives/Leaderboard audit |
| MB-ADMIN-01 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-02 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 2 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-03 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 3 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-04 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-05 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 5 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-06 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-07 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 7 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-08 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 8 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-09 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-10 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-11 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-12 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-13 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-14 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-15 | 7 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 15 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-16 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 16 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-17 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 17 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-18 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 18 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-19 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 19 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-20 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 20 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-21 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 21 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-22 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 22 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-23 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 23 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-24 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 24 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-ADMIN-25 | 8 | Admin Controls, Financial Loss Prevention, Growth & Area Operations | 25 | Recorded baseline requirement — approval label not explicit | Audited — see Admin/Growth audit |
| MB-TRAINING-01 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 1 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-02 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 2 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-03 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 3 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-04 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 4 | Confirmed principle; parameters pending | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-05 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 5 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-06 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 6 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-07 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 7 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-08 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 8 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-09 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 9 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-10 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 10 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-11 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 11 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-12 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 12 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-13 | 8 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 13 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-14 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 14 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-15 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 15 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-16 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 16 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-17 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 17 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-18 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 18 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-19 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 19 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-20 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 20 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-21 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 21 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-22 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 22 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-23 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 23 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-24 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 24 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-25 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 25 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-26 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 26 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-27 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 27 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-28 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 28 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-29 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 29 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-30 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 30 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-31 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 31 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-32 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 32 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-33 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 33 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-34 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 34 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-35 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 35 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-36 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 36 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-37 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 37 | Recorded baseline requirement — approval label not explicit | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-38 | 9 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 38 | Confirmed principle; parameters pending | Audited one-by-one — see Partner Training audit |
| MB-TRAINING-39 | 10 | Partner Eligibility, A–Z Training Video, Practical Demos & Quiz | 39 | Confirmed principle; parameters pending | Audited one-by-one — see Partner Training audit |
| MB-CONDUCT-01 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-02 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 2 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-03 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 3 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-04 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-05 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 5 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-06 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-07 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 7 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-08 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 8 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-09 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-10 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-11 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-12 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-13 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-14 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-15 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 15 | Recorded baseline requirement — approval label not explicit | Audited — see Partner Conduct audit |
| MB-CONDUCT-16 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 16 | Confirmed principle; parameters pending | Audited — see Partner Conduct audit |
| MB-CONDUCT-17 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 17 | Confirmed principle; parameters pending | Audited — see Partner Conduct audit |
| MB-CONDUCT-18 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 18 | Confirmed principle; parameters pending | Audited — see Partner Conduct audit |
| MB-CONDUCT-19 | 10 | Partner Conduct, Common Mistakes, Suspension & Deactivation | 19 | Confirmed principle; parameters pending | Audited — see Partner Conduct audit |
| MB-PENDING-01 | 10 | Pending — verify not implemented/activated |
| MB-PENDING-02 | 10 | Pending — verify not implemented/activated |
| MB-PENDING-03 | 10 | Pending — verify not implemented/activated |
| MB-PENDING-04 | 10 | Pending — verify not implemented/activated |
| MB-PENDING-05 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-06 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-07 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-08 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-09 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-10 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-11 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-12 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-13 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-14 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-15 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-16 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-17 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-18 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-19 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-20 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-21 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-22 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-23 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-24 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-25 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-26 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-27 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-28 | 11 | Pending — verify not implemented/activated |
| MB-PENDING-29 | 11 | Pending — verify not implemented/activated |
| MB-GOV-01 | 11 | Master Register Governance, Project Scope & Implementation Guardrails | 1 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-02 | 11 | Master Register Governance, Project Scope & Implementation Guardrails | 2 | Confirmed principle; parameters pending | Audited — see Governance/Launch audit |
| MB-GOV-03 | 11 | Master Register Governance, Project Scope & Implementation Guardrails | 3 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-04 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 4 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-05 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 5 | Confirmed principle; parameters pending | Audited — see Governance/Launch audit |
| MB-GOV-06 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 6 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-07 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 7 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-08 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 8 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-09 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 9 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-10 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 10 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-11 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 11 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-12 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 12 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-13 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 13 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-14 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 14 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |
| MB-GOV-15 | 12 | Master Register Governance, Project Scope & Implementation Guardrails | 15 | Recorded baseline requirement — approval label not explicit | Audited — see Governance/Launch audit |

## Full source wording — all 268 clauses

### CUST — Customer Profile, Signup, Address & Booking History (17 clauses)

**MB-CUST-01 — Source page 1, original item 1.**
Customer Registration & Account Creation: Customer का Database Account तब तक Create/Save नहीं होगा जब तक Mobile OTP सफलतापूर्वक Verify न हो, Name और Date of Birth दर्ज न हों और Password पूरा न हो। अधूरी Signup जानकारी से स्थायी User Account नहीं बनना चाहिए।

**MB-CUST-02 — Source page 1, original item 2.**
Customer Registration & Account Creation: Customer Email + Password और Mobile OTP आधारित Login/Signup प्राथमिक तरीका है। Google Sign-in नहीं रखना है।

**MB-CUST-03 — Source page 1, original item 3.**
Customer Registration & Account Creation: Email Verification Pending रहने पर भी OTP, Name, DOB और Password की बाकी शर्तें पूरी होने के बाद Dashboard Access दिया जा सकता है। Email Verification Link को TaskBuddy App में Deep-link होकर खुलना और Success दिखाना चाहिए।

**MB-CUST-04 — Source page 1, original item 4.**
Customer Registration & Account Creation: Customer KYC अनिवार्य नहीं है।

**MB-CUST-05 — Source page 1, original item 5.**
Customer Profile & Settings: Signup/Profile में Gender आवश्यक है। Customer Name, Gender और DOB Edit कर सकता है; Gender और DOB बदलने के लिए अतिरिक्त Security Check आवश्यक नहीं।

**MB-CUST-06 — Source page 1, original item 6.**
Customer Profile & Settings: Email बदलने पर नए Email का Verification अनिवार्य है। पुराने Verified Email को तब तक Primary मानें जब तक नया Email Verify न हो।

**MB-CUST-07 — Source page 1, original item 7.**
Customer Profile & Settings: Mobile Number बदलने पर नए Number का OTP Verification जरूरी है। Verification पूरा होने तक पुराना Verified Number Primary रहेगा। Partner coordination के लिए Mobile Number महत्वपूर्ण है।

**MB-CUST-08 — Source page 1, original item 8.**
Customer Profile & Settings: Settings में अलग Sections: My Profile, Saved Addresses, Payment & Wallet, Notifications, Language, Account Security, Privacy & Permissions, Help & Support, Delete Account और Logout।

**MB-CUST-09 — Source page 1, original item 9.**
Customer Profile & Settings: Customer KYC की जरूरत नहीं; निजी पहचान/Verification डेटा सार्वजनिक Profile में न दिखे।

**MB-CUST-10 — Source page 1, original item 10.**
Address & Booking Location: Booking के समय GPS, Map Pin को Move करना या Location Search उपलब्ध हो। Saved Address पहले से होना Booking की शर्त नहीं।

**MB-CUST-11 — Source page 1, original item 11.**
Address & Booking Location: Customer चुने हुए Address को Home, Work या Other Label से Save कर सकता है। कई Saved Addresses रखना अनिवार्य नहीं।

**MB-CUST-12 — Source page 1, original item 12.**
Address & Booking Location: Address Fields: Apartment/Building, Flat/House Number, Floor, Block/Tower, Street/Road, Area/Locality, Landmark, City, State, PIN Code और Additional Instructions।

**MB-CUST-13 — Source page 1, original item 13.**
Address & Booking Location: Booking के समय चुना गया वास्तविक Pin/Address Customer और assigned Partner के काम के लिए स्पष्ट होना चाहिए।

**MB-CUST-14 — Source page 1, original item 14.**
Booking History & Identifiers: Customer History में Upcoming, Ongoing, Completed और Cancelled Sections हों। पुराने Records 90 दिन बाद अपने-आप गायब या Delete न हों; लागू Legal/Data Retention Policy का पालन हो।

**MB-CUST-15 — Source page 1, original item 15.**
Booking History & Identifiers: हर Booking का Globally Unique Internal Booking ID हो, लेकिन यह ID केवल Admin को दिखे; Customer या Partner को नहीं। Support, Payment, Refund और Audit Records इसी Internal ID से जुड़ें।

**MB-CUST-16 — Source page 1, original item 16.**
Booking History & Identifiers: Receipt और Customer-facing screens पर Internal ID न दिखाएँ। अलग Customer-facing Reference Number की जरूरत है; उसका Format अभी Pending है।

**MB-CUST-17 — Source page 1, original item 17.**
Booking History & Identifiers: Customer को Booking Details, Receipts और Support Access History से उपलब्ध रहें।

### REWARD — Customer Rewards, Membership, Referral & Campaigns (19 clauses)

**MB-REWARD-01 — Source page 1, original item 1.**
Reward Points: Points केवल नई Eligible और Successfully Completed Bookings पर मिलेंगे; Booking Spend/Amount के अनुपात में Points नहीं मिलेंगे। Cancelled, Failed या अन्य Ineligible Bookings पर Points नहीं।

**MB-REWARD-02 — Source page 1, original item 2.**
Reward Points: हर Point की Expiry अलग होगी: Credit होने के ठीक 15 दिन बाद।

**MB-REWARD-03 — Source page 2, original item 3.**
Reward Points: Available Points अगली Eligible Service Booking में Auto-Redemption के लिए उपलब्ध होंगे; लेकिन Checkout में लागू Profit Safeguards, Redemption Cap और तय Conversion Rules का पालन होगा। Exact Conversion Value, Cap और Settlement Stage अभी Pending हैं।

**MB-REWARD-04 — Source page 2, original item 4.**
Reward Points: Refund या Cancellation पर संबंधित Points/Rewards का Reversal या Adjustment होना चाहिए।

**MB-REWARD-05 — Source page 2, original item 5.**
Reward Points: Membership Qualification पिछले Rolling 12 Months की Successfully Completed Bookings पर आधारित होगी, Spend या Lifetime Bookings पर नहीं। Tiers: Silver, Gold, Platinum; Exact Thresholds/Benefits Pending।

**MB-REWARD-06 — Source page 2, original item 6.**
Profit Protection & Funding: Customer Rewards का Funding TaskBuddy के अपने Net Margin/Net Profit से होगा, लागू Costs, Taxes और Charges के बाद। Partner Payout या Customer GST/Tax Funds से Rewards नहीं दिए जाएँगे।

**MB-REWARD-07 — Source page 2, original item 7.**
Profit Protection & Funding: ₹2 केवल Minimum Profit Safety Floor है, Profit Target नहीं। System Founder/Admin-approved safeguards के भीतर Sustainable Company Profit को सुरक्षित रखेगा।

**MB-REWARD-08 — Source page 2, original item 8.**
Profit Protection & Funding: Saarthi AI Rewards की गणना/सिफारिश कर सकता है, लेकिन AI Core Dependency नहीं होगा। Material Financial/Policy Changes पर Founder Approval आवश्यक।

**MB-REWARD-09 — Source page 2, original item 9.**
Profit Protection & Funding: Admin Points per Booking, Expiry, Conversion, Redemption Cap, Tier Thresholds, Campaigns, Schedules, Eligibility, Pause/Resume और Future-effective Settings नियंत्रित कर सकेगा। सभी बदलाव Audit होंगे।

**MB-REWARD-10 — Source page 2, original item 10.**
Referral Rule: Referral Reward केवल तब मिलेगा जब Referred नया Customer अपनी पहली Qualifying Booking सफलतापूर्वक Complete करे। यह One-time, Two-sided Reward है।

**MB-REWARD-11 — Source page 2, original item 11.**
Referral Rule: Total Referral Pool = उस Booking से TaskBuddy का Actual Net Profit × 1%; 0.5% Referrer को और 0.5% नए Customer को। बाद की Bookings पर Referral Reward नहीं।

**MB-REWARD-12 — Source page 2, original item 12.**
Referral Rule: Net Profit की गणना Applicable Costs/Taxes/Charges के बाद होगी। Partner Payout या GST/Tax Funds Referral में उपयोग नहीं होंगे।

**MB-REWARD-13 — Source page 2, original item 13.**
Referral Rule: Self-referral, Duplicate Accounts, Fake Bookings और Suspicious Patterns जाँचे जाएँ। संदिग्ध Rewards को Admin Review तक अस्थायी Hold किया जा सकता है; केवल संदेह के आधार पर Permanent Account Closure नहीं।

**MB-REWARD-14 — Source page 2, original item 14.**
Referral Rule: Referral Percentage, Bonus, Campaign Dates, Conditions, Eligibility और Pause/Resume Admin नियंत्रित करेगा; मूल 1% Split बदलने के लिए Founder Approval/Financial Safeguards लागू होंगे।

**MB-REWARD-15 — Source page 2, original item 15.**
Membership Benefits & Campaigns: Customer Benefits में Membership-based अतिरिक्त Points/सीमित Bonuses, Admin-budgeted Coupons/Offers, Recognition/Achievement Badges और Platinum Priority Support शामिल हो सकते हैं। सटीक Benefit Parameters Pending।

**MB-REWARD-16 — Source page 2, original item 16.**
Membership Benefits & Campaigns: Customer State-wise Monthly Leaderboard सिद्धांततः स्वीकृत है। केवल Genuine Successfully Completed Eligible Bookings शामिल हों; Cancelled, Failed, Fake/Fraudulent, Refunded/Reversed या अन्य Ineligible Bookings बाहर रहें। Ranking Criteria, Reward Amount, Winner Count और Start Date Pending।

**MB-REWARD-17 — Source page 2, original item 17.**
Membership Benefits & Campaigns: Customer Leaderboard और Campaigns Launch पर OFF रह सकते हैं और Readiness के बाद Admin इन्हें Enable कर सकता है।

**MB-REWARD-18 — Source page 2, original item 18.**
Membership Benefits & Campaigns: Local Marketing, First-booking Offer (यदि लाभकारी हो), Return Campaign, Referral/Organic Promotion आदि Admin Budget, Geography, Schedule और Eligibility से चलेंगे। CAC, Conversion, Repeat Bookings और Net Profit Track हों।

**MB-REWARD-19 — Source page 2, original item 19.**
Membership Benefits & Campaigns: हर Campaign/Offer/Coupon/Bonus के लिए स्वतंत्र ON/OFF, Pause/Resume, Schedule, Budget, Eligibility, Reporting और Audit Controls हों।

### PAY — Payments, Wallet, Refunds & Receipts (15 clauses)

**MB-PAY-01 — Source page 2, original item 1.**
Payment Policy: Default Normal Booking Payment: 50% Advance और शेष 50% Work Completion के बाद। Gift Service Default 100% Advance।

**MB-PAY-02 — Source page 2, original item 2.**
Payment Policy: Supported Customer Payment Methods: UPI, Debit/Credit Card, Net Banking, Wallet Balance और Cash (Cash का पूरा Record आवश्यक)। Payment Gateway Launch पर बंद/स्थगित रह सकते हैं जब तक Founder Ready न हों; PhonePe प्राथमिक भविष्य विकल्प है।

**MB-PAY-03 — Source page 2, original item 3.**
Payment Policy: Normal Booking 50% Advance Policy Admin ON/OFF और Configuration से नियंत्रित होगी। OFF होने पर उद्देश्य है कि Partner Arrival और Work Completion के बाद Payment हो; सटीक Trigger/Workflow अभी Pending।

**MB-PAY-04 — Source page 3, original item 4.**
Payment Policy: Gift Service का 100% Advance Control अलग और स्वतंत्र ON/OFF होगा। इसे Disable करने पर वैकल्पिक Payment Workflow अभी Pending है।

**MB-PAY-05 — Source page 3, original item 5.**
Payment Policy: Platform Fee और GST अलग दिखें। Partner को अपना Net Earning स्पष्ट दिखे। Customer की स्वीकृति के बिना Scope/Time/Price/Partner Change नहीं।

**MB-PAY-06 — Source page 3, original item 6.**
Wallet Rules: Wallet में Customer Add Money कर सकता है और TaskBuddy Refund/Credits प्राप्त कर सकता है। Wallet Balance, Reward Points से अलग होगा।

**MB-PAY-07 — Source page 3, original item 7.**
Wallet Rules: Wallet Balance केवल TaskBuddy Services के लिए उपयोग होगा; Bank/UPI/Cash Withdrawal नहीं।

**MB-PAY-08 — Source page 3, original item 8.**
Wallet Rules: Checkout पर Wallet Balance उपलब्ध होने पर स्पष्ट Use Wallet Option दिखे। Customer की स्पष्ट पसंद के बिना Auto-deduction नहीं।

**MB-PAY-09 — Source page 3, original item 9.**
Wallet Rules: Partial Split Payment की अनुमति: उदाहरण ₹300 Booking में ₹200 Wallet से और ₹100 UPI/अन्य Method से। Wallet Zero हो तो Wallet Option न दिखे।

**MB-PAY-10 — Source page 3, original item 10.**
Wallet Rules: Cancellation/Refund की राशि Customer Wallet में Credit होगी, चाहे Original Payment Method कुछ भी रहा हो। Wallet Non-withdrawable और Service-only रहेगा।

**MB-PAY-11 — Source page 3, original item 11.**
Payment History, Refund & Receipts: Payment History में Successful, Pending, Failed, Wallet Credits/Debits, Refunds, Transaction IDs, Date/Time और Status दिखें।

**MB-PAY-12 — Source page 3, original item 12.**
Payment History, Refund & Receipts: हर Successful Payment की अपनी Receipt हो (Advance, Balance, Split Wallet/External Transactions)। Booking Completion पर Final Consolidated Receipt भी बने।

**MB-PAY-13 — Source page 3, original item 13.**
Payment History, Refund & Receipts: Receipt में Customer-facing Booking Reference, Transaction ID, Date/Status, Line-item Charges, Platform Fee, GST, Discount/Rewards, Wallet Contribution, External Payment Contribution, Amount Due और Refunds हों। Internal Admin Booking ID Customer को न दिखे।

**MB-PAY-14 — Source page 3, original item 14.**
Payment History, Refund & Receipts: PDF Receipt Download/Share की सुविधा। Admin Transaction Visibility, Payment/Refund Status और Receipt Settings नियंत्रित करे; सभी Actions Audit हों।

**MB-PAY-15 — Source page 3, original item 15.**
Payment History, Refund & Receipts: Refund और Split Payment के सभी Components Records/Receipts में स्पष्ट हों।

### SUPPORT — Notifications, Help & Support, Customer History (12 clauses)

**MB-SUPPORT-01 — Source page 3, original item 1.**
Notifications: Essential Customer Notifications अनिवार्य हों; Customer के लिए उन्हें व्यक्तिगत रूप से OFF करने के Toggle नहीं होंगे।

**MB-SUPPORT-02 — Source page 3, original item 2.**
Notifications: Booking Lifecycle, Payment, Refund, Rewards, Referral, Safety और Account Updates के लिए Notifications।

**MB-SUPPORT-03 — Source page 3, original item 3.**
Notifications: Launch पर In-app Notification Center और App Push (जहाँ समर्थित) प्राथमिक Channel हैं। SMS, WhatsApp और Email भविष्य के Channels हैं; Architecture भविष्य Activation के योग्य हो।

**MB-SUPPORT-04 — Source page 3, original item 4.**
Notifications: Promotional/Non-essential Messaging के लिए Customer Consent का पालन हो।

**MB-SUPPORT-05 — Source page 3, original item 5.**
Help & Support: Customer को Saarthi AI Support मिलेगा। AI समस्या हल न कर सके तो Support Ticket अपने-आप Admin तक Create/Escalate हो।

**MB-SUPPORT-06 — Source page 3, original item 6.**
Help & Support: Help Centre Quick Categories: Booking, Payment, Refund, Partner, Safety और General Support।

**MB-SUPPORT-07 — Source page 3, original item 7.**
Help & Support: Payment Help में Recent Payments दिखें; Customer किसी Payment को चुनकर Query/Complaint उठा सके।

**MB-SUPPORT-08 — Source page 3, original item 8.**
Help & Support: Booking Help में Recent Bookings दिखें; Customer किसी Booking को चुनकर Query/Complaint उठा सके।

**MB-SUPPORT-09 — Source page 3, original item 9.**
Help & Support: Internal Booking ID Admin-only रहेगा और Support/Payment/Refund/Audit Records को जोड़ने के लिए उपयोग होगा।

**MB-SUPPORT-10 — Source page 3, original item 10.**
History & Retention: Customer History में Upcoming, Ongoing, Completed और Cancelled Sections।

**MB-SUPPORT-11 — Source page 3, original item 11.**
History & Retention: लंबे समय के पुराने Records, Details, Receipts और Support Access उपलब्ध रहें; केवल 90 दिन बीतने पर Records गायब न हों।

**MB-SUPPORT-12 — Source page 3, original item 12.**
History & Retention: Retention और Deletion लागू Legal/Data Retention Requirements के अनुसार हों।

### CANCEL — Cancellation, Late Arrival, Reassignment & Work Chat (17 clauses)

**MB-CANCEL-01 — Source page 3, original item 1.**
Cancellation: Work Officially Start होने से पहले Customer Mandatory Quick-action Reason चुनकर Booking Cancel कर सकता है।

**MB-CANCEL-02 — Source page 3, original item 2.**
Cancellation: Work Officially Start होने के बाद Customer स्वयं Cancel नहीं कर सकता; समस्या होने पर Support से संपर्क करेगा।

**MB-CANCEL-03 — Source page 4, original item 3.**
Cancellation: Work Start के बाद केवल Partner Cancellation Initiate कर सकता है; Partner को हर Stage पर Mandatory Reason देना होगा।

**MB-CANCEL-04 — Source page 4, original item 4.**
Cancellation: Partner Cancellation Reasons के उदाहरण: Customer Confirmed Fare से सहमत नहीं; अतिरिक्त/अलग Scope या Price Dispute; Actual Work Booking से अलग; Unsafe/Unworkable Conditions; Customer Unavailable/Refuses Service; Partner आगे नहीं बढ़ सकता; Other।

**MB-CANCEL-05 — Source page 4, original item 5.**
Cancellation: दोनों पक्षों के Cancellation Records में Initiator, Reason, Stage/Status, Timestamp, Notes/Evidence हों। Admin इनसे Charges, Refunds, Disputes और Conduct Review कर सके।

**MB-CANCEL-06 — Source page 4, original item 6.**
Cancellation: Exact Reason List, Fees, Exemptions और Exceptional Handling Pending; Admin में Policy Configurable होगी और Customer App में लागू Rules दिखेंगे।

**MB-CANCEL-07 — Source page 4, original item 7.**
Late Arrival & Reassignment: Assigned Partner Accept करने के बाद Late/No-show हो तो Customer को तत्काल सहायता और Suitable Available Partner को Reassign करने का विकल्प मिले। Grace Threshold और Auto-vs-Customer Confirmation Pending।

**MB-CANCEL-08 — Source page 4, original item 8.**
Late Arrival & Reassignment: Partner को Customer-visible ETA तक पहुँचना चाहिए। Traffic/Unavoidable Delay पर प्रस्तावित 5–15 मिनट Grace Window हो सकती है; Partner को proactively Revised ETA बताना होगा। Exact Grace अभी Pending।

**MB-CANCEL-09 — Source page 4, original item 9.**
Late Arrival & Reassignment: Customer Excessive Delay या Unacceptable Revised ETA पर Reassignment Request/Trigger कर सकेगा; उसे अनिश्चित समय तक प्रतीक्षा करने को मजबूर नहीं किया जाएगा।

**MB-CANCEL-10 — Source page 4, original item 10.**
Late Arrival & Reassignment: Customer की Choice के बाद Saarthi/Backend Policy Conditions पूरी होने पर Reassignment कर सकता है। अलग से Approved Safety/Ops Rule के बिना Silent Reassignment नहीं।

**MB-CANCEL-11 — Source page 4, original item 11.**
Late Arrival & Reassignment: Old/New Partner, Reason, Timestamps और Payment/Price Effects Record हों। Admin Review कर सके।

**MB-CANCEL-12 — Source page 4, original item 12.**
Work Chat & Privacy: Customer और Partner के बीच Booking-linked In-app Chat; Text, Photo, Video और Voice Message Supported। Partner Call भी कर सकता है।

**MB-CANCEL-13 — Source page 4, original item 13.**
Work Chat & Privacy: पहली बार Chat खोलने पर प्रमुख Safety Warning Popup; उसके बाद Chat में छोटा Security Reminder उपलब्ध रहे।

**MB-CANCEL-14 — Source page 4, original item 14.**
Work Chat & Privacy: Login/Account Verification/Payment/Banking OTP, Password, PIN, Bank/Card/UPI Credentials, Identity Documents/Numbers या Sensitive Private Information Chat में साझा नहीं करनी।

**MB-CANCEL-15 — Source page 4, original item 15.**
Work Chat & Privacy: केवल वास्तविक Work Completion के बाद Completion OTP Official TaskBuddy In-app Completion Flow में माँगा जा सकता है; सामान्य Chat में नहीं।

**MB-CANCEL-16 — Source page 4, original item 16.**
Work Chat & Privacy: Report User उपलब्ध; Block User Feature नहीं। Chat/Report Records Booking से जुड़े और Admin Audit/Review के योग्य हों।

**MB-CANCEL-17 — Source page 4, original item 17.**
Work Chat & Privacy: Phone Number Masking/Privacy अभी Proposed/Pending है; इसे Confirmed Rule न मानें।

### MATCH — Matching Algorithm, Fair Distribution & Fare Increase (24 clauses)

**MB-MATCH-01 — Source page 4, original item 1.**
AI-independent Core Workflow: Booking Creation/Validation, Matching/Assignment/Reassignment, ETA/Delay, Status Transitions, Payment Policies, Cancellation और Essential Notifications Deterministic Backend Rules से चलें।

**MB-MATCH-02 — Source page 4, original item 2.**
AI-independent Core Workflow: Saarthi AI Optional Enhancement है; AI Disabled/Down/Error होने पर Core Booking Workflow चलता रहे।

**MB-MATCH-03 — Source page 4, original item 3.**
AI-independent Core Workflow: Admin Algorithms/Configurations नियंत्रित कर सके; Decisions/Outcomes Log हों; Safe Retry/Fallback और Exception पर Admin Escalation हो।

**MB-MATCH-04 — Source page 4, original item 4.**
Partner Eligibility & Matching: Matching में Current Location/Distance, Online/Available Status, Service Eligibility/Skills/Required Verification और Active Workload/Booking देखें।

**MB-MATCH-05 — Source page 4, original item 5.**
Partner Eligibility & Matching: Opaque Popularity Ranking से किसी Partner को अनुचित नुकसान न हो। Fair/Equal Opportunity महत्वपूर्ण है।

**MB-MATCH-06 — Source page 4, original item 6.**
Partner Eligibility & Matching: एक समय में एक ही Suitable Partner को Offer; No Response/Reject पर अगला Eligible Partner।

**MB-MATCH-07 — Source page 4, original item 7.**
Partner Eligibility & Matching: Offers, Accepted/Completed Jobs, Earnings, Recent Workload और Availability Track करें। कम अवसर वाले Eligible Partners को उचित अवसर; अधिक कमाई/Workload वाले को हमेशा Priority न मिले।

**MB-MATCH-08 — Source page 5, original item 8.**
Partner Eligibility & Matching: समान Daily Earnings की Guarantee नहीं; Demand, Service Mix, Working Hours, Acceptance और Location अलग हो सकते हैं। Exact Balancing Period/Weights/Tie-break Pending।

**MB-MATCH-09 — Source page 5, original item 9.**
Rejection & Response Timeout: बार-बार Partner Rejection पर Progressive Policy: Temporary Suspension; फिर Repeated Pattern पर Longer Suspension + Admin Alert; आगे जारी रहने पर Admin Review/Final Warning; लगातार जारी रहने पर Admin Permanent Deactivation पर निर्णय कर सकता है।

**MB-MATCH-10 — Source page 5, original item 10.**
Rejection & Response Timeout: Busy/Unavailable, Wrong Service Eligibility, Unsafe Conditions जैसे Valid Declines को Misconduct न मानें।

**MB-MATCH-11 — Source page 5, original item 11.**
Rejection & Response Timeout: One-tap Reject; Reason Quick Options: Busy, Unavailable, Service Scope नहीं, Distance बहुत अधिक, Other। Reason Capture Matching को Delay न करे।

**MB-MATCH-12 — Source page 5, original item 12.**
Rejection & Response Timeout: No Response को Explicit Rejection से अलग Record करें। Default Response Timeout 10 Seconds; Admin Configurable।

**MB-MATCH-13 — Source page 5, original item 13.**
Quick Offer Card: मुख्य Offer Card में Task Title/Short Scope, Pickup/Destination या Service Location Summary, जहाँ लागू Distance, Estimated Duration और Partner Net Earning तुरंत दिखें।

**MB-MATCH-14 — Source page 5, original item 14.**
Quick Offer Card: बाकी Work Details/Customer Instructions Expand Details में हों। Details खोलने/पढ़ने से 10-second Timer Pause/Extend न हो।

**MB-MATCH-15 — Source page 5, original item 15.**
Quick Offer Card: Safety/Acceptance-critical Conditions मुख्य Card पर भी दिखें; केवल Expand Details में न छिपें।

**MB-MATCH-16 — Source page 5, original item 16.**
Quick Offer Card: One-tap Accept/Reject। Customer Photos प्रारंभिक Matching Offer में नहीं दिखेंगी।

**MB-MATCH-17 — Source page 5, original item 17.**
Customer Fare Increase & No-match: Partner कम Fare के कारण Reject/Accept न करें तो Customer स्वेच्छा से ₹10, ₹20, ₹30, ₹50 या Custom Amount बढ़ा सकता है।

**MB-MATCH-18 — Source page 5, original item 18.**
Customer Fare Increase & No-match: हर Increase से पहले Explicit Customer Confirmation; Revised Total Payable और Partner Net Earning दोनों दिखें।

**MB-MATCH-19 — Source page 5, original item 19.**
Customer Fare Increase & No-match: एक Booking में अधिकतम 5 Fare Increases। पाँच के बाद और Increase नहीं।

**MB-MATCH-20 — Source page 5, original item 20.**
Customer Fare Increase & No-match: सभी Eligible Attempts और Maximum Increases के बाद कोई Partner न मिले तो Customer को Cancel Booking या Try Again Later विकल्प दें; Silent Cancellation या Match Failure Charge नहीं।

**MB-MATCH-21 — Source page 5, original item 21.**
Customer Fare Increase & No-match: Try Again Later Fresh Matching Cycle शुरू करे; पिछली Cycle में Reject करने वाले Partners को तुरंत दोबारा Offer न करें। Booking Details और Latest Customer-approved Fare सुरक्षित रहें। No-partner-found Advance Refund Handling Pending।

**MB-MATCH-22 — Source page 5, original item 22.**
Customer Fare Increase & No-match: Partner Accept के बाद Customer को Partner Name, Profile Photo, Rating, Completed Booking Count, Live Location, ETA, Call और Chat Options दिखें।

**MB-MATCH-23 — Source page 5, original item 23.**
Work Details Synchronization: Confirmed Work Details दोनों Apps के Booking Work Chat में उपलब्ध हों: Task Description/Scope, Pickup/Service/Destination Location, Instructions, Estimated Time, Final Approved Fare, Partner Net Earning और Booking Updates।

**MB-MATCH-24 — Source page 5, original item 24.**
Work Details Synchronization: Approved Changes Customer और Partner दोनों को Synchronize हों और Audit Record बने।

### OTP — OTP Lifecycle, Safety Center, Ratings & Public Profile (22 clauses)

**MB-OTP-01 — Source page 5, original item 1.**
Two-stage OTP: Partner Booking Accept करे तो जहाँ Service Workflow आवश्यक हो, Arrival/At-location Verification के लिए पहला OTP Generate हो। हर Service पर अनिवार्य नहीं।

**MB-OTP-02 — Source page 5, original item 2.**
Two-stage OTP: पहला OTP सफल Verify होने के बाद अलग दूसरा Completion OTP स्वतः Generate हो।

**MB-OTP-03 — Source page 5, original item 3.**
Two-stage OTP: Partner Official App Flow में Completion OTP दर्ज करे; सफल Verification के बिना Booking Completed न हो।

**MB-OTP-04 — Source page 5, original item 4.**
Two-stage OTP: दोनों OTP अलग, Stage-specific और Single-use हों; एक OTP दूसरी Stage/Booking में Reuse न हो।

**MB-OTP-05 — Source page 5, original item 5.**
Two-stage OTP: Short Fixed Countdown नहीं। OTP अपनी Stage Verify होने या Booking Cancel/Terminate होने तक Valid रहे। सफल Use पर तुरंत Invalidate; Cancellation/Termination/Completion पर सभी Pending OTPs उचित रूप से Invalidate हों।

**MB-OTP-06 — Source page 5, original item 6.**
Two-stage OTP: Legacy OTP Tables में expires_at अनिवार्य है; Stage Lifecycle/State आधारित सुरक्षित Design से Constraint पूरा करें। Security Constraint कमजोर न करें।

**MB-OTP-07 — Source page 5, original item 7.**
Two-stage OTP: Resend और Exceptional Verification Flow अभी Pending।

**MB-OTP-08 — Source page 6, original item 8.**
Safety Center & SOS: Customer Safety Center में SOS Action और Emergency Contacts होंगे। Contact Count और Verification Method Pending।

**MB-OTP-09 — Source page 6, original item 9.**
Safety Center & SOS: SOS Customer Emergency Contacts और TaskBuddy Emergency Support/Admin को एक साथ Alert करे; Booking ID और उपलब्ध Live Location शामिल हों। Police/Ambulance Dispatch का दावा नहीं जब तक वास्तविक Integration/Approval न हो।

**MB-OTP-10 — Source page 6, original item 10.**
Safety Center & SOS: Customer Shareable Live Booking/Location Link किसी के साथ साझा कर सके। Active Booking में Location Update; Booking Complete होने पर Auto-stop। पुराने Link से Live Location आगे उपलब्ध न हो।

**MB-OTP-11 — Source page 6, original item 11.**
Safety Center & SOS: Safety Complaint तुरंत Submit हो सके; Photo/Video/Voice Attachments Supported।

**MB-OTP-12 — Source page 6, original item 12.**
Safety Center & SOS: Complaints Admin/Emergency Support तक Severity Priority के साथ जाएँ। Evidence Private/Secure/Restricted रहे; Public Link न हो; Access और Actions Audit हों।

**MB-OTP-13 — Source page 6, original item 13.**
Two-way Ratings: Successful Completion के बाद Customer और Partner दोनों को Rating/Review का अवसर।

**MB-OTP-14 — Source page 6, original item 14.**
Two-way Ratings: 1–5 Star Rating; Written Comment Optional। Quick Rating Popup।

**MB-OTP-15 — Source page 6, original item 15.**
Two-way Ratings: Customer-to-Partner Suggested Tags: Affordable, Nice Working, Hardworking, Professional, Polite, On Time, Helpful, Good Behaviour।

**MB-OTP-16 — Source page 6, original item 16.**
Two-way Ratings: Partner-to-Customer Suggested Tags: Polite Customer, Cooperative, Clear Instructions, Friendly Behaviour, Respectful, Easy to Work With, Quick Response, Well Prepared।

**MB-OTP-17 — Source page 6, original item 17.**
Two-way Ratings: Individual Reviewer Attribution और Per-booking Rating Public नहीं। Profile पर Aggregate Average Stars, Total Review Count और Tag Counts।

**MB-OTP-18 — Source page 6, original item 18.**
Two-way Ratings: Valid Submissions से Aggregates/Tag Counts Update हों; Duplicate/Invalid Submissions रोके जाएँ।

**MB-OTP-19 — Source page 6, original item 19.**
Profile Reputation & Privacy: Customer/Partner Profile में Aggregate Ratings, Total Reviews, Feedback Tags/Counts, लागू Verified Service Skills, Experience/Completed Bookings और Reputation Level।

**MB-OTP-20 — Source page 6, original item 20.**
Profile Reputation & Privacy: Public Mobile Verified या Identity Verified Badges नहीं दिखाने। Sensitive ID Documents, Full ID Numbers, OTP या Private Verification Details कभी Public नहीं।

**MB-OTP-21 — Source page 6, original item 21.**
Profile Reputation & Privacy: Partner Experience Levels Beginner, Experienced, Professional, Expert; Completed Bookings और Quality Signals दोनों पर आधारित। Exact Thresholds, Weighting, Minimum Rating Sample और Downgrade Rules Pending।

**MB-OTP-22 — Source page 6, original item 22.**
Profile Reputation & Privacy: छोटे Sample/एक असामान्य Rating से अचानक Downgrade न हो। Experience Level Matching Priority नहीं देगा।

### PARTNER — Partner Rewards, Leaderboards & Customer Growth Benefits (15 clauses)

**MB-PARTNER-01 — Source page 6, original item 1.**
Partner Incentives: Partner Incentive Budget केवल TaskBuddy के अपने Net Profit से आएगा। किसी Partner की Earnings/Payout या Customer GST/Tax से नहीं।

**MB-PARTNER-02 — Source page 6, original item 2.**
Partner Incentives: Rewards अच्छे काम और लगातार मजबूत Customer Ratings पर आधारित हों। Possible Types: Performance Bonus, Special Rewards, Achievement Badges और Monthly Performance Recognition; Eligibility/Thresholds/Types/Caps अभी Pending।

**MB-PARTNER-03 — Source page 6, original item 3.**
Partner Incentives: Leaderboards Local Area, City और State स्तर पर। Live/Real-time Ranking में Partner Name, Rank और Performance।

**MB-PARTNER-04 — Source page 6, original item 4.**
Partner Incentives: Cash/Monetary Company Rewards केवल State-wise Monthly Top 3 के लिए स्वीकृत। Local Area/City Cash Rewards अभी नहीं; All-India Monetary Reward स्वीकृत नहीं।

**MB-PARTNER-05 — Source page 6, original item 5.**
Partner Incentives: Founder/Admin Rank 1, 2, 3 Reward Types/Amounts तय कर सकते हैं; Sustainable Profit के अनुसार Pause/Reduce।

**MB-PARTNER-06 — Source page 6, original item 6.**
Partner Incentives: Leaderboard Rank कभी Booking Matching Priority नहीं देगा।

**MB-PARTNER-07 — Source page 6, original item 7.**
Leaderboard Scoring & Admin Drill-down: Ranking में Customer Ratings, Completed Bookings, Performance (Punctuality और Work Completion) और Combined Ranking Score पर विचार। Exact Weights/Normalization/Minimum Sample/Tie-break/Monthly Cutoff/Anti-gaming Pending।

**MB-PARTNER-08 — Source page 6, original item 8.**
Leaderboard Scoring & Admin Drill-down: Verified Complaint केवल Investigation के बाद Performance को प्रभावित कर सकती है; Unverified Complaint Auto-penalty नहीं।

**MB-PARTNER-09 — Source page 7, original item 9.**
Leaderboard Scoring & Admin Drill-down: Admin Partner Drill-down: Name/ID, Profile, Area/City/State/National Rank, Completed Bookings, Ratings/Reviews, Punctuality/Completion, Verified Complaints, Score Breakdown, Monthly History, Reward Eligibility/Payment Status और Audit।

**MB-PARTNER-10 — Source page 7, original item 10.**
Leaderboard Scoring & Admin Drill-down: Admin को Local Area, City, State और All-India Leaderboards देखने की सुविधा।

**MB-PARTNER-11 — Source page 7, original item 11.**
Customer Benefits & Campaigns: Customer Benefits में Membership-based Extra Points/Limited Bonuses, Admin-budgeted Coupons/Offers, Recognition/Achievement Badges और Platinum Priority Support।

**MB-PARTNER-12 — Source page 7, original item 12.**
Customer Benefits & Campaigns: Customer State-wise Monthly Leaderboard; Genuine Successfully Completed Eligible Bookings ही शामिल। Cancelled, Failed, Fake/Fraudulent, Refunded/Reversed या अन्य Ineligible Bookings बाहर।

**MB-PARTNER-13 — Source page 7, original item 13.**
Customer Benefits & Campaigns: Customer Leaderboard/Campaign Launch पर OFF रह सकते हैं। Admin बाद में Enable कर सकता है।

**MB-PARTNER-14 — Source page 7, original item 14.**
Customer Benefits & Campaigns: Customer Rewards & Benefits How It Works और Partner Rewards & Leaderboard How It Works App में पूरे नियम, Period, Metrics, Eligibility, Rewards, Holds/Disqualifications, Timing और Examples समझाएँ।

**MB-PARTNER-15 — Source page 7, original item 15.**
Customer Benefits & Campaigns: Pending Parameters को To Be Announced दिखाएँ; कोई Threshold/Reward/Benefit मन से न गढ़ें। Hindi/English Localization पूर्ण हो।

### ADMIN — Admin Controls, Financial Loss Prevention, Growth & Area Operations (25 clauses)

**MB-ADMIN-01 — Source page 7, original item 1.**
Financial Loss Prevention: कोई Reward, Campaign, Offer, Coupon, Bonus, Membership Benefit, Referral Reward या Incentive यदि Loss Cause करे या Founder-approved Minimum Margin/Budget Safeguards तोड़े तो Activation Block हो।

**MB-ADMIN-02 — Source page 7, original item 2.**
Financial Loss Prevention: Activation से पहले Costs, Taxes, Payment Fees, Partner Payout, Reward Spend, Budget और Contribution/Profit Validate हों।

**MB-ADMIN-03 — Source page 7, original item 3.**
Financial Loss Prevention: Loss Project होने पर System बताए कि कौन-सी Setting कारण है, Estimated Impact, Affected Bookings/Segments और क्या Adjust करना होगा; Safe Alternatives सुझा सकता है। Policy चुपचाप बदलना नहीं।

**MB-ADMIN-04 — Source page 7, original item 4.**
Financial Loss Prevention: Validation, Blocks, Approvals, Overrides और Changes Audit हों। Material Financial/Policy Changes पर Founder Approval।

**MB-ADMIN-05 — Source page 7, original item 5.**
Admin Roles & Modules: Private Admin App और Admin Website एक Backend/Modules/Reports/Controls साझा करें। Founder और Authorized Department Admin ही Access करें।

**MB-ADMIN-06 — Source page 7, original item 6.**
Admin Roles & Modules: Admin Login ID/Password आधारित; Google Sign-in Disabled। Login, Forgot User ID और Forgot Password अलग Screens; Password Minimum 12 Characters।

**MB-ADMIN-07 — Source page 7, original item 7.**
Admin Roles & Modules: Money/Refunds/Suspension/KYC/Policy जैसे संवेदनशील मामलों में Founder Approval आवश्यक, लागू Role Permissions के अनुसार।

**MB-ADMIN-08 — Source page 7, original item 8.**
Admin Roles & Modules: Admin Modules: Partner Management, Customer Management, Referral, Financial & Rewards, Leaderboards, Growth, Audit & Reports। Existing Folder/File-जैसी व्यवस्थित Subsections।

**MB-ADMIN-09 — Source page 7, original item 9.**
Admin Roles & Modules: हर Feature में Controls, Budgets, Eligibility, Actions, Audit, History और Founder Approval Rules। Ordinary Admin Audit History Erase/Modify नहीं कर सके।

**MB-ADMIN-10 — Source page 7, original item 10.**
Admin Roles & Modules: हर Admin Action के बाद स्पष्ट Success/Audit Popup; Errors भी साफ दिखें। Staged App Update Approval, Limited Cohorts और Rollback Logs।

**MB-ADMIN-11 — Source page 7, original item 11.**
Growth & Area Operations: Growth Strategy: Low-investment Startup से Sustainable National Company; Customer Trust, Local Partner Density, Service Quality और Unit Economics।

**MB-ADMIN-12 — Source page 7, original item 12.**
Growth & Area Operations: Phased Expansion: Local Area       City   State    National; Demand, Partner Supply, Operations और Profit के अनुसार।

**MB-ADMIN-13 — Source page 7, original item 13.**
Growth & Area Operations: Automatic Area Expansion Intelligence Demand, Successful/Unmet Bookings, Active Eligible Partner Supply, Category Coverage, Capacity/Workload, Repeat Usage, Quality, Campaign Cost और Contribution/Profit देखे।

**MB-ADMIN-14 — Source page 7, original item 14.**
Growth & Area Operations: System Areas Recommend करे और Metrics/Risks समझाए; Recommendation Launch नहीं है। Founder/Admin Approval आवश्यक। Recommendations, Dismissals, Approvals, Launch और Outcomes Audit हों।

**MB-ADMIN-15 — Source page 7, original item 15.**
Growth & Area Operations: New Area Launch से पहले Launch Readiness Checklist: Adequate Partners, Service Coverage, Support, Operations और Financial Viability।

**MB-ADMIN-16 — Source page 8, original item 16.**
Growth & Area Operations: Area-wise Service ON/OFF by Local Area/Zone/City। किसी Area में केवल Pickup & Drop ON और अन्य Services OFF हो सकती हैं। Demand/Booking/Unmet Demand/Partner Coverage/Capacity/Quality/Profit Indicators।

**MB-ADMIN-17 — Source page 8, original item 17.**
Growth & Area Operations: Demand अकेले Service Activate न करे; Financial Validation और Required Approval जरूरी। Schedule/Pause/Resume, Service Limits, Customer Availability और Audit।

**MB-ADMIN-18 — Source page 8, original item 18.**
Growth & Area Operations: Area/City/Service-wise Daily Booking Limits; Eligible Partner Supply/Workload/Operations से Capacity। Threshold Warning, Overbooking Prevention, Pause/Reopen, Schedule और Audit।

**MB-ADMIN-19 — Source page 8, original item 19.**
Growth & Area Operations: Demand > Eligible Partner Supply होने पर Automatic Partner Recruitment Alerts: Needed Partner Counts, Skills/Categories, Area, Workload, Urgency और Expected Impact।

**MB-ADMIN-20 — Source page 8, original item 20.**
Growth & Area Operations: Startup-stage Limits स्थायी Hardcode न हों। Authorized Founder/Admin भविष्य में Caps/Area Limits/Partner Targets/Service Availability/Budgets/Thresholds बदल सके; Security, Fraud, Financial, Legal Safeguards बने रहें।

**MB-ADMIN-21 — Source page 8, original item 21.**
Architecture & Launch: Supabase Central Backend; GitHub/Cloudflare Deployment Flow; Version Labels, Strong Notifications और Security। Existing Database/RLS अनावश्यक रूप से Recreate न करें।

**MB-ADMIN-22 — Source page 8, original item 22.**
Architecture & Launch: Customer/Partner/Admin Systems एक Central Backend साझा करें। User Priority पहले Apps/APKs; Admin Website बाद में। Customer/Partner Public Websites नहीं; Admin Website Private।

**MB-ADMIN-23 — Source page 8, original item 23.**
Architecture & Launch: Launch पर Founder Operations संभालेंगे; Admin Launch Areas, Services और Daily Booking Limits नियंत्रित करेगा। पर्याप्त Partners/Category/Area Coverage के बिना Launch नहीं।

**MB-ADMIN-24 — Source page 8, original item 24.**
Architecture & Launch: OTP/Payment Gateways Ready होने तक Off/Postponed; बिना Explicit Approval Paid Activation नहीं।

**MB-ADMIN-25 — Source page 8, original item 25.**
Architecture & Launch: Background Profile Refresh से Screen Auto-back/Unexpected Navigation नहीं होना चाहिए। App Updates Staged/Approved/Rollback-capable हों।

### TRAINING — Partner Eligibility, A–Z Training Video, Practical Demos & Quiz (39 clauses)

**MB-TRAINING-01 — Source page 8, original item 1.**
Eligibility Rules: Pickup & Drop में Cycle या Two-Wheeler accepted हैं; Three-/Four-Wheelers initial launch में excluded हैं। Cycle के लिए RC आवश्यक नहीं; Two-Wheeler के लिए verified RC आवश्यक है।

**MB-TRAINING-02 — Source page 8, original item 2.**
Eligibility Rules: Home Shifting के लिए Bike Ownership Service-specific Eligibility Condition नहीं है; केवल Bike न होने पर Partner को Reject नहीं करेंगे।

**MB-TRAINING-03 — Source page 8, original item 3.**
Eligibility Rules: अन्य Services के लिए अलग Vehicle/Travel Requirements तय होंगे; हर Service पर Bike Rule लागू न करें।

**MB-TRAINING-04 — Source page 8, original item 4.**
Eligibility Rules: Partner KYC/Documents/Verification Requirements अभी Pending; अनुमान से Documents अनिवार्य न करें।

**MB-TRAINING-05 — Source page 8, original item 5.**
Training Gate & Delivery: Successful Partner Onboarding के बाद Mandatory TaskBuddy-specific Training। Partner काम शुरू करने से पहले सभी अनिवार्य Training पूरी करेगा।

**MB-TRAINING-06 — Source page 8, original item 6.**
Training Gate & Delivery: Training Video Partner App के अंदर Embedded/Hosted हो; केवल External Link पर निर्भर न हो।

**MB-TRAINING-07 — Source page 8, original item 7.**
Training Gate & Delivery: Video में Company और Business Model, Service Operations, Partner Rules/Regulations, Booking Workflow, Offer Accept/Reject, Job Execution, Customer Communication, OTP/Arrival/Completion, Safety, Ratings/Reviews, Leaderboard/Rewards, Cancellation, Delay, Support/Escalation और सभी लागू SOPs हों।

**MB-TRAINING-08 — Source page 8, original item 8.**
Training Gate & Delivery: Training के सभी Chapters और जरूरी Sections Complete होने का Progress/Completion Record हो।

**MB-TRAINING-09 — Source page 8, original item 9.**
Training Gate & Delivery: Training Video और Quiz Rules Final होने तथा User Approval के बाद ही Produce/Publish होंगे; अभी कोई Video/Code/Database Change नहीं।

**MB-TRAINING-10 — Source page 8, original item 10.**
Service-wise Practical Demonstrations: हर लागू Service का वास्तविक Practical Demo आवश्यक; केवल Theory/Slides पर्याप्त नहीं।

**MB-TRAINING-11 — Source page 8, original item 11.**
Service-wise Practical Demonstrations: Pickup & Drop Demo: Customer/Source से Item लेना; Item/Quantity/Condition और Destination Details Confirm करना; Handover Record; सामान सुरक्षित रखना/Transport; सही Recipient/Location पर Delivery; Official Completion OTP Process। Cycle or Two-Wheeler Eligibility का Demo/Explanation (Three-/Four-Wheelers excluded; RC only for Two-Wheeler)।

**MB-TRAINING-12 — Source page 8, original item 12.**
Service-wise Practical Demonstrations: Home Services Demo: Customer से Scope/Instructions समझना; काम शुरू करने से पहले Scope/Fare Confirm; Customer की स्वीकृति के बिना अतिरिक्त Scope/Price न बदलना; सही Tools/Process/Quality; Work Area और Property का ध्यान; Completion से पहले Customer Confirmation/Official Flow।

**MB-TRAINING-13 — Source page 8, original item 13.**
Service-wise Practical Demonstrations: Cleaning Demo: TaskBuddy Worker द्वारा Cleaning; Customer अपनी Materials/Tools उपलब्ध कराएगा। Partner को इस Rule के अनुसार व्यवहार/कार्य समझाया जाए।

**MB-TRAINING-14 — Source page 9, original item 14.**
Service-wise Practical Demonstrations: Home Shifting Demo: Item Inventory/Photos/Video/Items/Floors/Lift/Stairs/Distance जैसे Assessment Inputs; सामान की सुरक्षित Handling; Multi-partner Team Coordination; Truck/Tempo Customer द्वारा Pay; Bike Ownership अनिवार्य नहीं।

**MB-TRAINING-15 — Source page 9, original item 15.**
Service-wise Practical Demonstrations: Hospital Assistance Demo: केवल Non-medical Assistance; कोई Medical Procedure/Diagnosis/Medication Advice नहीं।

**MB-TRAINING-16 — Source page 9, original item 16.**
Service-wise Practical Demonstrations: Government Office Assistance Demo: Bank-related work excluded; उचित सहायता की सीमा स्पष्ट।

**MB-TRAINING-17 — Source page 9, original item 17.**
Service-wise Practical Demonstrations: Document/Form Assistance Demo: Form/Document सहायता; Legal Advice/Legal Representation नहीं।

**MB-TRAINING-18 — Source page 9, original item 18.**
Service-wise Practical Demonstrations: Driving Service Demo: Customer-owned Vehicle; लागू Driving Licence/Eligibility और Vehicle Safety।

**MB-TRAINING-19 — Source page 9, original item 19.**
Service-wise Practical Demonstrations: Pet Care केवल Opt-in/Enabled Service होने पर; संबंधित Pet Safety/Handling SOP बाद में Finalize।

**MB-TRAINING-20 — Source page 9, original item 20.**
Service-wise Practical Demonstrations: हर Demo में सही तरीका, गलत तरीका, Common Mistakes, Safety Check और Customer Communication दिखें।

**MB-TRAINING-21 — Source page 9, original item 21.**
Training Chapters: Chapter 1: TaskBuddy Company Introduction, Business Model, Customer/Partner/Admin Roles।

**MB-TRAINING-22 — Source page 9, original item 22.**
Training Chapters: Chapter 2: Service Categories, Service Scope, Eligibility, क्या करना है/नहीं करना है।

**MB-TRAINING-23 — Source page 9, original item 23.**
Training Chapters: Chapter 3: Online/Offline/Available/Busy Status, Booking Offer, 10-second Response Timer, Quick Card और Expand Details।

**MB-TRAINING-24 — Source page 9, original item 24.**
Training Chapters: Chapter 4: Booking Accept के बाद Customer Details, Location, Navigation, ETA, Delay Update और Reassignment।

**MB-TRAINING-25 — Source page 9, original item 25.**
Training Chapters: Chapter 5: Customer Handling, Polite Communication, Scope/Fare Confirmation, Quality और Property Respect।

**MB-TRAINING-26 — Source page 9, original item 26.**
Training Chapters: Chapter 6: Arrival OTP, Completion OTP, Stage Verification और Fake Completion निषेध।

**MB-TRAINING-27 — Source page 9, original item 27.**
Training Chapters: Chapter 7: Chat/Call, Text/Photo/Video/Voice, Privacy और Sensitive Information।

**MB-TRAINING-28 — Source page 9, original item 28.**
Training Chapters: Chapter 8: Personal/Customer Safety, Unsafe Conditions, Emergency, Damage/Threat/Incident Reporting।

**MB-TRAINING-29 — Source page 9, original item 29.**
Training Chapters: Chapter 9: Partner Net Earning, Cash Records, Payment, Payout, Ratings, Reputation, Levels और Rewards।

**MB-TRAINING-30 — Source page 9, original item 30.**
Training Chapters: Chapter 10: Cancellation, Delay, No-show, Customer Complaint, Support और Escalation।

**MB-TRAINING-31 — Source page 9, original item 31.**
Training Chapters: Chapter 11: Mistakes, Warnings, Temporary/Longer Suspension, Admin Review और Deactivation Conditions।

**MB-TRAINING-32 — Source page 9, original item 32.**
Training Chapters: Chapter 12: Service-wise Practical Demonstrations और Scenario-based Knowledge Check।

**MB-TRAINING-33 — Source page 9, original item 33.**
Quiz, Pass & Work Activation: Video के बाद Partner App में Multiple-choice Quiz/Survey होगा, जो Video और Essential Work Procedures पर आधारित होगा।

**MB-TRAINING-34 — Source page 9, original item 34.**
Quiz, Pass & Work Activation: Quiz में हर Critical Knowledge Area शामिल हो: Service Scope, Eligibility, Booking, Timer, Customer Handling, Fare/Scope, OTP, Safety, Chat Privacy, Payments, Cancellation, Complaint और Misconduct।

**MB-TRAINING-35 — Source page 9, original item 35.**
Quiz, Pass & Work Activation: सभी Required Questions सही होने पर ही Pass। गलत उत्तर/Fail होने पर Work Activation Locked रहेगा; Partner Training Video/Relevant Chapter दोबारा Review करके Quiz Retake करेगा।

**MB-TRAINING-36 — Source page 9, original item 36.**
Quiz, Pass & Work Activation: Quiz Pass होने के बाद ही Start Work/Work Activation Button Unlock होगा और Partner Booking Receive/Accept कर सकेगा।

**MB-TRAINING-37 — Source page 9, original item 37.**
Quiz, Pass & Work Activation: Training Progress, Chapter Completion, Quiz Attempts, Answers/Results, Pass Status, Timestamp, Training Version और Activation Admin को दिखाई दें।

**MB-TRAINING-38 — Source page 9, original item 38.**
Quiz, Pass & Work Activation: Admin Training Versions/Quizzes Manage और Publish कर सकेगा; Critical Rule Change पर Recertification Policy अभी Pending।

**MB-TRAINING-39 — Source page 10, original item 39.**
Quiz, Pass & Work Activation: Training Pass के बाद अतिरिक्त Admin Approval चाहिए या Partner स्वयं Start Work कर सकता है — यह अभी Pending Decision है।

### CONDUCT — Partner Conduct, Common Mistakes, Suspension & Deactivation (19 clauses)

**MB-CONDUCT-01 — Source page 10, original item 1.**
Training Conduct & Mistake Prevention: Partner को Booking Accept करने से पहले Quick Card और Acceptance-critical Conditions समझनी हैं; Details पढ़ने से 10-second Timer Pause नहीं होता।

**MB-CONDUCT-02 — Source page 10, original item 2.**
Training Conduct & Mistake Prevention: गलत Service, अनुपयुक्त Scope, असुरक्षित Condition या अनुपलब्धता होने पर सही Reject Reason चुनें; Valid Decline को Misconduct न मानें।

**MB-CONDUCT-03 — Source page 10, original item 3.**
Training Conduct & Mistake Prevention: Booking Accept करके Customer को बिना सूचना Late/No-show न करें; Delay हो तो Proactively Revised ETA दें।

**MB-CONDUCT-04 — Source page 10, original item 4.**
Training Conduct & Mistake Prevention: Customer की स्वीकृति के बिना Scope, Time, Fare या Partner-related बदलाव न करें। अतिरिक्त पैसे अनधिकृत रूप से न माँगें।

**MB-CONDUCT-05 — Source page 10, original item 5.**
Training Conduct & Mistake Prevention: Work वास्तव में पूरा किए बिना Completion OTP न माँगें और Booking Complete न दिखाएँ।

**MB-CONDUCT-06 — Source page 10, original item 6.**
Training Conduct & Mistake Prevention: Login/Banking/Payment OTP, Password, PIN, Card/UPI Credentials या Identity Data न माँगें/साझा करें।

**MB-CONDUCT-07 — Source page 10, original item 7.**
Training Conduct & Mistake Prevention: Customer की Property/S सामान/Private Information का दुरुपयोग, चोरी, अनधिकृत फोटो/वीडियो शेयर या धमकी/दुर्व्यवहार निषिद्ध।

**MB-CONDUCT-08 — Source page 10, original item 8.**
Training Conduct & Mistake Prevention: Fake Reviews, Fake Bookings, Fraud, System Manipulation और Misleading Information निषिद्ध।

**MB-CONDUCT-09 — Source page 10, original item 9.**
Training Conduct & Mistake Prevention: Unsafe Conditions, Damage, Accident, Threat या Customer Dispute को छिपाने के बजाय Support/Admin को Report करें।

**MB-CONDUCT-10 — Source page 10, original item 10.**
Confirmed Repeated Rejection Escalation: Repeated Booking Rejection पर पहले Temporary Suspension हो सकता है ताकि अन्य Eligible Partners को अवसर मिले।

**MB-CONDUCT-11 — Source page 10, original item 11.**
Confirmed Repeated Rejection Escalation: Temporary Suspension के बाद भी Repeated Pattern जारी रहे तो Longer Suspension और Admin Alert।

**MB-CONDUCT-12 — Source page 10, original item 12.**
Confirmed Repeated Rejection Escalation: Pattern जारी रहने पर Admin Review और Final Warning/Opportunity to Improve।

**MB-CONDUCT-13 — Source page 10, original item 13.**
Confirmed Repeated Rejection Escalation: इसके बाद भी व्यवहार जारी रहने पर Admin Permanent Deactivation पर निर्णय कर सकता है। Permanent Removal बिना Admin Review के Automatic नहीं।

**MB-CONDUCT-14 — Source page 10, original item 14.**
Confirmed Repeated Rejection Escalation: Valid Declines जैसे Already Busy/Unavailable, Wrong Service Eligibility या Unsafe Conditions को अनुचित Rejection न मानें।

**MB-CONDUCT-15 — Source page 10, original item 15.**
Confirmed Repeated Rejection Escalation: No Response अलग Record होगा; इसे Explicit Rejection के बराबर न मानें।

**MB-CONDUCT-16 — Source page 10, original item 16.**
Other Misconduct — Policy Pending: संभावित गंभीर उल्लंघन: OTP Misuse, Fake Completion, Unauthorized Charges, Fraud, Customer Harassment/Threats, Property/Safety Violation, Data Misuse, Fake Reviews और System Abuse।

**MB-CONDUCT-17 — Source page 10, original item 17.**
Other Misconduct — Policy Pending: इन मामलों के Exact Penalty Threshold, Investigation Steps, Evidence Standard, Temporary Protective Hold, Appeal, Review Timeline और Permanent Deactivation Conditions अभी Finalize नहीं।

**MB-CONDUCT-18 — Source page 10, original item 18.**
Other Misconduct — Policy Pending: Unverified Complaint को अपने-आप दोष सिद्ध न मानें। Safety/Fraud मामलों में Evidence और Admin Review की स्पष्ट प्रक्रिया बने।

**MB-CONDUCT-19 — Source page 10, original item 19.**
Other Misconduct — Policy Pending: Partner को लागू Policy, कारण, अवधि और Appeal/Support Route स्पष्ट रूप से दिखाया जाए; लागू कानून और Fair Review का पालन हो।

### PENDING — Pending Decisions — Do Not Assume or Implement (29 clauses)

**MB-PENDING-01 — Source page 10, original item 1.**
Customer & Rewards: Reward Point Conversion Value, Redemption Cap, Checkout Application/Settlement Stage।

**MB-PENDING-02 — Source page 10, original item 2.**
Customer & Rewards: Silver/Gold/Platinum Booking Thresholds और Exact Benefits।

**MB-PENDING-03 — Source page 10, original item 3.**
Customer & Rewards: Customer State Leaderboard Ranking Criteria, Reward Amounts, Winner Count और Start Timing।

**MB-PENDING-04 — Source page 10, original item 4.**
Customer & Rewards: Emergency Contact Count और Verification Method; Safety Complaint Categories, Attachment Limits, SLA/Escalation।

**MB-PENDING-05 — Source page 11, original item 5.**
Customer & Rewards: Customer-facing Booking Reference Number Format।

**MB-PENDING-06 — Source page 11, original item 6.**
Payments & Cancellation: Normal 50% Advance OFF होने पर Exact Payment Trigger/Workflow।

**MB-PENDING-07 — Source page 11, original item 7.**
Payments & Cancellation: Gift Service 100% Advance OFF होने पर Alternative Workflow।

**MB-PENDING-08 — Source page 11, original item 8.**
Payments & Cancellation: Cancellation Reason Lists, Fees, Exemptions, Refund Calculation, Exceptional Handling और Service-specific Rules।

**MB-PENDING-09 — Source page 11, original item 9.**
Payments & Cancellation: No Partner Found होने पर Advance Payment/Refund Handling।

**MB-PENDING-10 — Source page 11, original item 10.**
Matching & Operations: Fairness Balancing Period, Weights, Tie-breaks और Exact Matching Score।

**MB-PENDING-11 — Source page 11, original item 11.**
Matching & Operations: 10-second Timeout Configuration Range; Reassignment Grace Period/Auto vs Customer Choice Details।

**MB-PENDING-12 — Source page 11, original item 12.**
Matching & Operations: Late Arrival Exact Grace Window within proposed 5–15 minutes।

**MB-PENDING-13 — Source page 11, original item 13.**
Matching & Operations: Fare Increase Custom Amount Validation/Maximum Custom Amount।

**MB-PENDING-14 — Source page 11, original item 14.**
Matching & Operations: Chat/Call Phone Number Masking/Privacy Policy।

**MB-PENDING-15 — Source page 11, original item 15.**
Partner Training & Eligibility: Partner KYC Documents, Verification and Reverification Requirements।

**MB-PENDING-16 — Source page 11, original item 16.**
Partner Training & Eligibility: Service-wise Vehicle/Travel Eligibility beyond confirmed Pickup & Drop/Home Shifting distinctions।

**MB-PENDING-17 — Source page 11, original item 17.**
Partner Training & Eligibility: Training Video total Duration, Chapter Durations, Voice/Language and production format।

**MB-PENDING-18 — Source page 11, original item 18.**
Partner Training & Eligibility: Quiz Question Count, Passing/Retake Limits, Question Randomization and Attempt Lockout।

**MB-PENDING-19 — Source page 11, original item 19.**
Partner Training & Eligibility: Training Pass के बाद Admin Approval आवश्यक है या Partner स्वयं Start Work कर सकता है।

**MB-PENDING-20 — Source page 11, original item 20.**
Partner Training & Eligibility: Critical Rule Change पर Re-training/Recertification Conditions।

**MB-PENDING-21 — Source page 11, original item 21.**
Partner Training & Eligibility: Partner Suspension thresholds, evidence, appeal, review time, exact temporary/longer suspension durations and permanent deactivation criteria।

**MB-PENDING-22 — Source page 11, original item 22.**
Ratings, Rewards & Growth: Partner Experience Level thresholds, weights, minimum sample and downgrade rules।

**MB-PENDING-23 — Source page 11, original item 23.**
Ratings, Rewards & Growth: Partner Leaderboard Score weights, normalization, tie-break, minimum sample, cutoff and anti-gaming।

**MB-PENDING-24 — Source page 11, original item 24.**
Ratings, Rewards & Growth: Partner Incentive eligibility, thresholds, types, caps and payment timing।

**MB-PENDING-25 — Source page 11, original item 25.**
Ratings, Rewards & Growth: Customer campaign budget, offer parameters, eligibility and start timing।

**MB-PENDING-26 — Source page 11, original item 26.**
Ratings, Rewards & Growth: Area Expansion Readiness numerical thresholds, booking capacity, partner recruitment target and service activation metrics।

**MB-PENDING-27 — Source page 11, original item 27.**
Implementation Governance: All pending items remain unapproved; do not invent values or activate features with unapproved settings.

**MB-PENDING-28 — Source page 11, original item 28.**
Implementation Governance: Before coding/deployment, reconcile the full approved Register, list unresolved dependencies, and obtain explicit user approval.

**MB-PENDING-29 — Source page 11, original item 29.**
Implementation Governance: Any change to an approved rule must be recorded as a versioned change with reason, impact, approver and audit trail.

### GOV — Master Register Governance, Project Scope & Implementation Guardrails (15 clauses)

**MB-GOV-01 — Source page 11, original item 1.**
Documentation Standard: हर User-approved TaskBuddy Requirement को अलग Rule Number में पूर्ण Detail के साथ दर्ज करें। Main Rule, Sub-rules, Steps, Examples, Exceptions, Dependencies, Roles, Admin Controls, Security, Audit और Implementation Implications शामिल हों।

**MB-GOV-02 — Source page 11, original item 2.**
Documentation Standard: हर Item को Confirmed, Proposed या Pending Label दें। Pending को Confirmed न मानें; Missing Detail पर अनुमान न लगाएँ।

**MB-GOV-03 — Source page 11, original item 3.**
Documentation Standard: नई Requirement को पुराने Rules के विरुद्ध Reconcile करें। Conflict होने पर चुपचाप बदलाव न करें; पुराना Rule, नया प्रस्ताव, प्रभाव और User Confirmation दर्ज करें।

**MB-GOV-04 — Source page 12, original item 4.**
Documentation Standard: Master Rule Register Consolidated Source of Truth है। Memory अकेले या छोटा Summary पूर्ण Specification का विकल्प नहीं।

**MB-GOV-05 — Source page 12, original item 5.**
Documentation Standard: Implementation से पहले संबंधित सभी Rules और Pending Dependencies का Review करें। User Approval के बिना नई Policy/Implementation/Deployment न करें।

**MB-GOV-06 — Source page 12, original item 6.**
Project Scope & Technical Guardrails: TaskBuddy: Customer Android App, Partner Android App, Private Admin Android App और Private Admin Website। Customer/Partner Public Websites नहीं। User की वर्तमान प्राथमिकता Apps/APKs; Website बाद में।

**MB-GOV-07 — Source page 12, original item 7.**
Project Scope & Technical Guardrails: Customer, Partner और Admin एक Central Supabase Backend/Shared Data Model का उपयोग करें। Existing Database/RLS को बिना जरूरत Recreate न करें।

**MB-GOV-08 — Source page 12, original item 8.**
Project Scope & Technical Guardrails: GitHub/Cloudflare Deployment Flow, App Version Labels, Notifications और Security मजबूत हों।

**MB-GOV-09 — Source page 12, original item 9.**
Project Scope & Technical Guardrails: Customer/Partner/Admin Profile Refresh Background में हो; Refresh के कारण Screen Auto-back, Navigation Rollback या Unexpected State Loss न हो।

**MB-GOV-10 — Source page 12, original item 10.**
Project Scope & Technical Guardrails: Core Booking/Matching/Payments/Cancellation/Notifications AI-independent Backend से चलें। Saarthi Optional Assistant है, Core Single Point of Failure नहीं।

**MB-GOV-11 — Source page 12, original item 11.**
Project Scope & Technical Guardrails: सभी Features वास्तविक Backend/Data/Permissions/Audit के साथ हों; Demo-only Buttons या नकली Success नहीं।

**MB-GOV-12 — Source page 12, original item 12.**
Project Scope & Technical Guardrails: Website को तब तक न बदलें जब तक User स्पष्ट रूप से न कहे। Deployment केवल Explicit Approval के बाद।

**MB-GOV-13 — Source page 12, original item 13.**
Project Status Snapshot: यह PDF Register वर्तमान चर्चा में दर्ज निर्णयों का Snapshot है; यह Live Database/App Audit या Deployment Completion Report नहीं है।

**MB-GOV-14 — Source page 12, original item 14.**
Project Status Snapshot: Requirements Discussion Stage: Training Video, Practical Demos, Quiz और Work Activation Rules दर्ज हैं; अभी Video Production, UI/Database Coding या Deployment नहीं किया गया।

**MB-GOV-15 — Source page 12, original item 15.**
Project Status Snapshot: User ने detailed, one-by-one documentation स्पष्ट रूप से माँगी है। हर आगामी निर्णय इसी Register में जोड़ा जाएगा।

## Historical numbered Rules 1–201 — recovery and collision ledger

These legacy rule numbers are a separate historical sequence. They must not be conflated with the 268 section-local clauses above. The recovered record below is deliberately conservative: an assistant summary is not treated as verbatim source text or user approval unless the record explicitly establishes that.

| Historical rule | Recovered subject / record | Recovered status | Integrity / implementation boundary |
|---:|---|---|---|
| 1–40 | A prior conversation reported these as Final, but individual titles and wording were not recovered. | Reported Final; source text unavailable | Do not reconstruct from topic guesses; original rule-by-rule transcription remains missing. |
| 41 | Customer Membership Upgrade — tiers based on successful completed bookings in rolling prior 12 months; Silver → Gold → Platinum; Admin sets booking/point thresholds; refunds/fake bookings adjusted. | Final (summary recovered) | Exact thresholds and benefits remain pending; reconcile with baseline rewards rules. |
| 42 | Partner arrival live selfie and AI face match against registered photo; failed match blocks work and initiates safety review; arrival OTP; partner change needs Customer permission; secure limited-retention records. | Final (summary recovered) | Exact retention period, liveness/provider details and workflow require source recovery; do not assume. |
| 43 | Partner cancellation triggers reassignment; show replacement profile/ETA and notify Customer; if none available, full advance refund; no company/Partner-fault cancellation charge; repeated unjustified cancellations reviewed. | Final (summary recovered) | Reconcile with baseline no-match/refund pending decisions; do not infer exact cancellation fees or thresholds. |
| 44 | Customer Coupon & Promotional Offers: Admin controls coupons, discount values (₹50/₹100/percentage), minimum booking, expiry, service/customer eligibility and usage limits; AI validates and logs use; prevent expired/duplicate use. | Final (summary recovered) | Commercial settings require Founder-approved budgets/safeguards. |
| 45 | Customer Booking Priority by Membership: Platinum → Gold → Silver → Regular; matching also considers Partner skill, distance and availability; no cancellation of confirmed bookings; no guaranteed match time. | Final (summary recovered) | Conflicts with baseline matching fairness/no opaque priority and later rule that leaderboard rank never changes matching priority; needs explicit reconciliation before activation. |
| 46 | Customer Booking History & Book Again: reuse prior work/instructions/address, edit date/time, use current market rate and obtain final approval; old price not auto-applied. | Status conflict: Final in 5 Dec summary; Pending in 11 Dec register | Do not activate as Final until source approval/status is reconciled. |
| 47 | Customer Family Account: add parents/children/other members, separate member details, book for members, view status/history; AI confirms person/address/contact/work; privacy/consent; main Customer manages bookings. | Final (approval 'Ha' recovered) | Implementation not verified. |
| 48 | Emergency & Family Booking Notifications: notify main Customer on Partner arrival, work start/completion, cancellation/Partner change; high-priority SOS alert with booking/time/safety details; consent/privacy controls. | Final (summary recovered) | Implementation not verified; reconcile with current Safety Center baseline. |
| 49–56 | No rule-specific records recovered. | Unverified / missing | Do not infer. |
| 57 | All-in-One Customer Dashboard: booking, tracking, payments/refunds, Family Account, membership, offers, Partner info, safety, support, history, notifications and settings; important features not hidden. | Final (summary recovered) | Implementation not verified. |
| 58–98 | No individual wording recovered. Rules 75–79 have only thematic fragments: alternatives, attendance, fair distribution and backup. | Unverified / missing | Do not infer individual rule titles or text. |
| 99 | Separate service-quality feedback workflow; must not be merged with technical/app usability feedback. | Existing separate workflow; original status/text unavailable | Later Rule 173 explicitly reserves app feedback for technical/usability; implementation boundary to preserve. |
| 100 | No rule-specific record recovered. | Unverified / missing | Do not infer. |
| 101 | AI Smart TaskBuddy Automatic Marketing & Customer Acquisition: AI campaigns, separate Customer/Partner campaigns, area ads, budget/result estimates, reporting and optimization suggestions; paid spend requires Super Admin approval. | Final (user 'Badhiya' recorded 5 Dec 2026 10:15:39Z) | Do not spend or activate campaigns without Founder-approved budget. |
| 102 | AI Smart TaskBuddy Data Backup & Disaster Recovery: scheduled encrypted/access-controlled backups, protected business/customer/payment data, recovery testing, alerts and authorized Super Admin restore. | Final (user 'HAA' recorded 5 Dec 2026 10:16:42Z) | Actual backup/restore tests not verified. |
| 103 | AI Smart TaskBuddy Cybersecurity & Hacker Protection: continuous monitoring, fake-login/device/attack protections, Admin/Super Admin 2FA, lockouts, alerts, incident reports, audits and vulnerability testing. | Final (user 'Ha' recorded 5 Dec 2026 10:17:22Z) | Exact controls and deployment status require separate evidence. |
| 104 | A cybersecurity-related proposal was recorded; no user approval/final record recovered. | Proposed / unapproved | Do not implement as an approved rule. |
| 105 | AI Smart Customer & Partner Growth Management: customer reactivation, offers, partner growth, area/opportunity analysis, churn reporting and growth strategy; major spend/campaigns require Super Admin approval. | Final (summary recovered) | Staff/staff-led launch is not assumed; campaign budgets remain Founder-controlled. |
| 106 | AI Smart Multi-City Operations & Central Control: city dashboards, records, categories, pricing, bookings, revenue/expenses, operations managers and central Super Admin control/expansion checks. | Final (summary recovered) | Conflicts with later low-investment Founder-led launch/no staff at launch; future operational activation only. |
| 107 | AI Smart Franchise & Branch Management: branch/franchise dashboards, logins, finances, rules/pricing, territory, Super Admin oversight and legal agreement prerequisites. | Final (summary recovered) | No franchise/branch activation authorized by the current launch scope. |
| 108 | AI Smart Central Employee & Staff Management: staff IDs, departments, attendance, salary, leave, performance, dashboards, access and privacy. | Final (summary recovered; provenance incomplete) | Distinct from Rule 109; launch staff are not assumed. |
| 109 | AI Smart Internal Department Coordination across Operations, Customer Support, Partner Support, Finance, Safety and Technical; responsibilities, owner/deadline/status, handoffs, alerts and Super Admin dashboard. | Final (summary recovered) | Launch activation deferred; no staff departments assumed at launch. |
| 110 | AI Smart Company Legal & Compliance Management; compliance registrations, GST/tax dates, contract expiry, state/city rules, reports and expert review. | Conflicting records: one summary says proposed; another says Final | Keep unverified pending original user approval evidence. |
| 111 | A rule was described as finalized at 5 Dec 2026 10:25:12Z; title and wording not recovered. | Finalization reported; subject/text missing | Do not invent content. |
| 112 | Corporate-level rule proposal was rejected/paused by user; user said scope had gone too far. | Rejected / paused — not Final | Do not implement. |
| 113–138 | No individual rule wording/status recovered. | Unverified / missing | Do not infer. |
| 139 | Customer Booking Price Breakdown; finalized in prior discussion, but full wording not recovered. | Final (summary only) | Exact fields/calculation and approval evidence need recovery. |
| 140 | Customer Booking Search & Filter: search by Booking ID/Partner name; filter date/category; separate Pending/Completed/Cancelled lists; open past booking details, bill and available photos. | Final (summary recovered) | Implementation not verified. |
| 141–142 | No individual rule wording/status recovered. | Unverified / missing | Do not infer. |
| 143 | Two different records collide: (A) Duplicate Booking Protection, described as Final after user 'Ha' on 5 Dec 2026 11:04:57Z; (B) Training language-switch rule, described as Confirmed on 14 Dec 2026. | Conflicting duplicate historical numbering | Do not merge or renumber; preserve both candidate records until source chronology is reconciled. |
| 144 | Two different records collide: (A) Recurring/Repeat Schedule Booking, described as Final on 5 Dec 2026; (B) training language switch restarts current chapter, described as Confirmed on 14 Dec 2026. | Conflicting duplicate historical numbering | Do not merge or renumber; preserve both candidate records until source chronology is reconciled. |
| 145 | Quiz language-change behavior during training; described as Confirmed on 14 Dec 2026. | Confirmed (summary recovered) | Exact clause text and implementation status still need evidence. |
| 146–170 | No individual rule wording/status recovered. | Unverified / missing | Do not infer. |
| 171 | Startup Customer & Partner Onboarding Guide: AI guides users through registration/onboarding, booking, tracking, completion and payout journeys. | Final (recovered summary; provenance incomplete) | Bounded summary only; detailed screens/eligibility not recovered. |
| 172 | Startup Free Trial & First Booking Offer: Founder controls discount value, eligible services and period; show final price; AI flags obvious abuse. | Final (recovered summary; provenance incomplete) | No offer value/eligibility activated until Founder configures and approves. |
| 173 | Customer & Partner App Feedback: technical/app usability only; AI groups recurring reports and surfaces affected feature/frequency/impact to Founder; reporter sees status/resolution. | Final | Service-quality feedback remains Rule 99. |
| 174 | Customer & Partner Help Centre — title only recovered. | Pending / incomplete | No detailed workflow, channels, SLA or support hours approved. |
| 175–185 | No individual rule wording/status recovered. | Unverified / missing | Do not infer. |
| 186 | Partner Training Question Generation: no Easy/Medium/Hard tiers; only genuine, necessary work-related questions tied to the exact chapter, applicable service and approved TaskBuddy rules; realistic scenarios only when necessary to test real work/safety. | Confirmed clarification (14 Dec 2026; summary recovered) | Training implementation remains absent; preserve no-difficulty-tier rule. |
| 187–194 | No individual rule wording/status recovered. | Unverified / missing | Do not infer. |
| 195 | Customer-owned vehicle Driving Service: Customer supplies vehicle; Partner supplies driving; approved time-based hourly/half-day/full-day/extended-hour pricing. | Final | Only eligible verified matching licence; preserve service-specific licence rules. |
| 196 | Customer & Partner Driver Service Preferences: Customer selects two-wheeler or four-wheeler driver; only Partners with valid verified matching licence receive request. | Final | Implementation and matching E2E not verified. |
| 197 | Historical rule title/text not recovered. | Pending | Do not implement or activate. |
| 198 | Universal Customer & Partner Live Location Tracking during active bookings across applicable services; live route/distance/ETA/GPS-off alerts and SOS/Founder alerts; stop on completion/cancellation; app-open location permission check. | Final (summary recovered) | Separate Partner Duty-ON Admin tracking remains Proposed, not Final. |
| 199 | Home Shifting: Customer arranges/pays truck/tempo; AI assesses workload factors; multiple Partners if needed; unloading/room placement; item verification; Customer approves scope/price changes; fixed workload payout; no hidden fees. | Final | Home Shifting does not require Partner bike ownership. |
| 200 | Partner booking notification must prominently show the exact service category. | Final | Implementation not independently tested. |
| 201 | Partner Recruitment Rule 201 — memory confirms a 14 Dec 2026 clarification, but the exact full wording is not recovered in the current source records. | Confirmed with clarification (summary only) | Preserve confirmed status; do not infer recruitment filters or eligibility details. Furniture Assembly/Installation remains Future/Inactive as a separate service-scope decision, not Rule 201. |









| 202 | A later proposal was recorded as Pending. | Proposed/Pending | Do not promote to Final without explicit approval. |

## Amendment reconciliation index

The append-only `docs/MASTER_RULE_REGISTER_AMENDMENTS.md` contains Sections A–AF. Those sections must be applied only to their exact referenced baseline clauses and must retain their implementation boundary:
- A–B Customer auth/profile and Partner signup/eligibility.
- C Partner training, chapter assessment, playback and certificates.
- D Partner repeated rejection and valid-decline exceptions.
- E–F service-workflow snapshots and OTP backend correction.
- H–J remaining baseline audit: Customer profile/address/history, payments/wallet/receipts, booking/matching/cancellation/chat.
- K–M rewards/referral, safety/live sharing/ratings, notifications/support.
- N–O Admin RBAC/approval, growth/launch scope and architecture.
- P–S database privilege, audit atomicity, safety and Admin hotfixes.
- T–U support/feedback/alerts and modular fault isolation.
- V–Y scanners, monitoring, payment/security scanners and Speed Booster.
- Z–AF global approval governance, scanner orchestration, live DB findings, RLS-aware catalog assessment, approval engine readiness, gap register and scanner control.

## Current completion gate

1. Baseline transcription: complete for all 268 clauses from the 14 December 2026 PDF.
2. Historical Rules 1–201: NOT complete; several ranges have no recoverable individual wording and Rules 46, 110, 143 and 144 have status/number collisions.
3. Implementation traceability: NOT complete; each clause still requires a concrete screen/action → client module → Edge Function/RPC/table/storage → RLS/authorization → audit → acceptance-test evidence row.
4. Ready-to-test: NOT granted until all applicable confirmed rules are implemented, connected, tested, and all Pending/Proposed items remain safely inactive.

## Source preservation

The original PDF remains the authoritative verbatim baseline. This generated inventory is a traceability aid and must not silently amend it. The append-only amendment log remains the source for later approved changes.

## One-by-one implementation audit — first baseline section (Customer Profile, Signup, Address & Booking History)

**Audit date:** 15 December 2026  
**Scope:** MB-CUST-01 through MB-CUST-17.  
**Evidence reviewed:** Customer source and Android www mirrors, Customer profile workspace module, OTP and account-creation Edge Function source, live Supabase table columns and RLS policy catalog. This is a source/catalog audit, not a live-device or SMS-provider test.

| Stable ID | Rule outcome | Current evidence | Remaining work / acceptance test | Result |
|---|---|---|---|---|
| MB-CUST-01 | Later confirmed amendment supersedes user-entered password: signup is passwordless mobile OTP + required profile data; internal Supabase credential is server-generated only. | Signup UI collects mobile OTP, name, DOB, email and required gender; `taskbuddy-create-app-account` checks the exact consumed app-bound OTP challenge and validates required profile data before creating Auth user/profile. | Real APITxT SMS delivery, duplicate/expired/replayed challenge and session-creation E2E. | Implemented in branch; E2E pending |
| MB-CUST-02 | Baseline Rule 2: Email + Password and mobile OTP-based login/signup are the primary method; Google sign-in is excluded. | Corrected in PR #26 branch: Customer and Partner login use registered email or mobile + password via Supabase `signInWithPassword`; mobile OTP remains signup verification. OTP login and generated-password rotation were removed from the phone OTP endpoint. | Existing-account email/mobile password login, wrong-role rejection, no-Google regression, session persistence and native APK E2E | Source correction applied; CI/E2E pending |
| MB-CUST-03 | Dashboard may open while email verification is pending; verification link must deep-link into app and show success. | Signup flow permits dashboard after account creation; callback handles web token/code and native `taskbuddy://auth/callback` events. | Native Android intent-filter/scheme is not present in tracked app config inspected; verify native deep-link registration and successful verification on device. | Partial; device E2E pending |
| MB-CUST-04 | Customer KYC is not required. | Signup/profile screens state Customer KYC is not required; no Customer KYC onboarding step in the audited flow. | Negative test: Customer signup/dashboard remains available when no KYC records exist; ensure no public identity data. | Implemented in branch; negative test pending |
| MB-CUST-05 | Gender is required in signup and profile; Name, Gender and DOB remain editable. | Signup form and account Edge Function already require supported gender values. Profile editor previously allowed blank gender; this batch changes it to required and rejects empty/unsupported values before update. | Browser/device test for all four supported values, blank rejection, edit/save/reload persistence. DB column is nullable for legacy compatibility; no live schema change was made. | Client/server validation updated; DB constraint and E2E pending |
| MB-CUST-06 | New email must be verified; old verified email remains primary until new email is verified. | Profile workspace uses Supabase Auth `updateUser({email})` and reports pending verification. | Verify Auth project's double-confirm/change-email configuration and run old-email/new-email confirmation E2E; confirm primary address remains old until confirmation. | Partial; Auth config/E2E pending |
| MB-CUST-07 | Mobile number change requires OTP; old verified number remains primary until new number is verified. | No Customer mobile-change workflow was found in the audited profile workspace or OTP Edge Function purpose allowlist. | Implement authenticated, app-bound phone-change challenge; verify new phone before updating Auth phone; preserve old verified phone on failure; test ownership, replay and rollback. | Not implemented |
| MB-CUST-08 | Settings must have separate Profile, Saved Addresses, Payment & Wallet, Notifications, Language, Account Security, Privacy & Permissions, Help & Support, Delete Account and Logout sections. | Existing workspace has Profile, Addresses, Payments, Updates, Support, Feedback, Rules, About and Account/Sign out. No wallet ledger UI, language section, privacy/permissions section, or account deletion flow was found; mobile-change security is absent. | Implement each missing section with real backend actions and role/consent controls; do not add inert buttons. | Partial |
| MB-CUST-09 | Customer KYC is not needed; private identity/verification data must not appear in public profile. | No Customer KYC flow found; customer profile policy grants own profile plus Admin read with permission. | Audit all public/profile endpoints, Storage buckets, Admin projections and RLS negative access for another Customer; verify no sensitive identity fields are exposed. | Partial; privacy/negative-access tests pending |
| MB-CUST-10 | Booking-time GPS, movable map pin and location search; saved address not mandatory. | Booking form supports manual address and GPS coordinates, but GPS button is hidden unless `maps_provider` feature control is ON; current live control is OFF. No movable map pin or location search control was found. | Add approved map/geocoding provider integration, draggable pin and search; keep manual fallback; run Android permission/location tests. | Partial; Maps provider OFF |
| MB-CUST-11 | Customer may save selected address with Home/Work/Other label; multiple saved addresses are optional. | `customer_addresses` supports labels Home/Work/Other; insert/read/delete use authenticated Customer session and owner-scoped RLS. | Verify address edit/default flows only if required; test another Customer cannot read/update/delete the row. | Implemented in branch; RLS E2E pending |
| MB-CUST-12 | Structured address fields include building, flat/house, floor, block/tower, street/road, area/locality, landmark, city, state, PIN and instructions. | Saved-address form stores one free-text address plus locality/city/state/PIN; booking form stores a free-text address and instructions in booking data. | Add structured fields to UI and a reviewed schema migration/snapshot contract; test round-trip to Partner view. No live DB schema change made. | Incomplete |
| MB-CUST-13 | The selected booking pin/address must be clear to Customer and assigned Partner. | Booking snapshot stores address text, PIN, city/state and optional GPS coordinates. | Verify Partner offer/assigned-booking UI displays the exact snapshot, including coordinate context where permitted; test no address mutation after booking creation. | Partial; Partner E2E pending |
| MB-CUST-14 | Booking History has Upcoming/Ongoing/Completed/Cancelled sections; records must not disappear after 90 days. | Customer history fetches at most 50 recent bookings and renders a single mixed list; no four status sections or explicit retention proof was found. | Implement status-grouped history, pagination/full-history access, retention policy and test records older than 90 days remain available. | Incomplete |
| MB-CUST-15 | Globally unique internal Booking ID is Admin-only; all support/payment/refund/audit records link to it. | DB uses internal UUID `bookings.id`; Customer UI displays `booking_number`, not UUID; support selector stores booking UUID internally. | Verify Partner UI never displays UUID; verify Admin-only access and foreign-key linkage across support/payment/refund/audit. | Partial; cross-role tests pending |
| MB-CUST-16 | Separate Customer-facing reference number is required; its format is Pending. | Customer UI currently displays `booking_number` as `#...`; the PDF does not approve its format. | Keep the reference-format decision Pending; verify `booking_number` is explicitly the public reference and not the Admin-only internal ID before treating it as compliant. | Pending clarification / verification |
| MB-CUST-17 | Booking details, receipts and support access must remain available from History. | Booking history shows work/status/price summary and links bookings into support selector; payment history is a separate settings panel. No per-booking PDF receipt download/share was found. | Link each booking to payment/receipt details and support thread; test receipt generation/download/share and long-term retrieval. | Partial |

### Changes made in this audit batch

- Customer profile editor now requires one of the supported gender values and will not write a blank gender.
- The Customer profile module source and Android `www` mirror are kept identical.
- The initial branch used OTP-only wording, but this was not policy approval. PR #26 now restores the baseline Email + Password signup/login contract with app-bound mobile OTP verification at signup; real Auth/session E2E remains pending.
- Stale email callback error text no longer refers to password reset.
- Added static source-contract tests to the scanner test suite. These tests are not substitutes for live OTP, Auth, database or Android device tests.

### First-section readiness

**MB-CUST-01 through MB-CUST-17 are not all Ready-to-Test yet.** Rules 7, 10, 12 and 14 are incomplete; Rules 3, 6, 8, 9, 13, 15 and 17 are partial; Rule 16 remains Pending. The branch has no live database schema changes and no production deployment.

## One-by-one implementation audit — Customer Rewards, Membership, Referral & Campaigns (MB-REWARD-01 to MB-REWARD-19)

**Audit date:** 15 December 2026.  
**Evidence:** Live Supabase public-table inventory, feature-control catalog, repository tree and Customer/Partner/Founder source search. The only table name matching membership is `taskbuddy_admin_memberships`, which is Department Admin RBAC—not Customer membership.

| Stable ID | Requirement | Verified state | Result / required acceptance test |
|---|---|---|---|
| MB-REWARD-01 | Points only on new eligible, successfully completed bookings; never spend-proportional. | No reward ledger, credit trigger, qualifying-booking processor or Customer points UI. | Not implemented. Build idempotent completion-only accrual; prove repeat events cannot double-credit. |
| MB-REWARD-02 | Each point expires exactly 15 days after its own credit timestamp. | No points ledger or per-credit expiry processor. | Not implemented. Test exact 15-day boundary per credit lot and no premature/late expiry. |
| MB-REWARD-03 | Available points auto-redeem on next eligible booking, subject to Founder-approved conversion/cap/settlement. | No balance/redemption/checkout flow. Conversion value, cap and settlement stage remain Pending. | Not implemented; do not invent values. |
| MB-REWARD-04 | Reverse/adjust points after refund or cancellation. | No reward ledger or refund-linked reversal. | Not implemented. Test full/partial reversal and idempotency after refund lifecycle is approved. |
| MB-REWARD-05 | Membership tiers qualify from successfully completed bookings in rolling prior 12 months; Silver/Gold/Platinum. | No Customer tier table, rolling-window query/job, tier history or UI. Thresholds/benefits Pending. | Not implemented; thresholds must remain unset. |
| MB-REWARD-06 | Reward funding only from TaskBuddy net margin/net profit after costs, taxes and charges; never Partner payout or GST/tax. | Policy recorded in memory/amendment log; no reward funding engine or ledger segregation. Generic finance ledger does not prove compliance. | Policy only; no financial execution. Test funding-source constraints before any credit. |
| MB-REWARD-07 | ₹2 is minimum profit safety floor, not target; optimize for sustainable higher profit. | No reward margin validator. | Policy only; test floor as lower bound and Founder-approved margin calculation when implemented. |
| MB-REWARD-08 | SAARTHI may advise/optimize but is optional; core reward processing must work without AI. | No reward logic exists; Saarthi customer/partner controls are OFF. | Not implemented. Deterministic backend must remain primary; AI failure must not stop bookings/rewards. |
| MB-REWARD-09 | Founder/Admin controls points, expiry, conversion, cap, tiers, campaigns, schedules, eligibility and pause/resume; every change audited. | Generic feature controls/audit tables exist, but no reward-specific keys, controls or audit events. | Not implemented. Add role-gated config with immutable audit and effective dates after all pending values are approved. |
| MB-REWARD-10 | Referral attribution and one-time two-sided reward after first qualifying booking. | No referral code/link, attribution, referral relationship or trigger. | Not implemented. Test first-booking-only and no reward on later bookings. |
| MB-REWARD-11 | Referral pool = 1% of actual net profit from first qualifying booking; 0.5% referrer + 0.5% referred Customer. | Policy confirmed in memory; no calculation or reward ledger. | Policy only. Test exact split from net profit, never gross booking value. |
| MB-REWARD-12 | Net profit after applicable costs/taxes/charges; exclude Partner payout and GST/tax funds. | No booking-level net-profit calculation linked to referral. | Not implemented. Test each excluded cost/fund source and reconciliation. |
| MB-REWARD-13 | Detect self-referral/duplicate/fraud; suspicious rewards may be held for Admin review; suspicion alone is not permanent account closure. | No referral fraud/hold/review workflow. | Not implemented. Test hold/release, false positives and audit; no automatic permanent closure. |
| MB-REWARD-14 | Admin campaign/condition controls; base 1% split changes require Founder approval. | No referral Admin screen/config or approval integration. | Not implemented. Test Founder-only base-split changes and delegated Admin scope. |
| MB-REWARD-15 | Membership benefits, bonuses, coupons, badges and Platinum Priority Support; exact values/benefits Pending. | No benefits, coupon, badge or membership implementation. | Pending parameters; no UI values or entitlements invented. |
| MB-REWARD-16 | State-wise monthly Customer leaderboard; only genuine completed eligible bookings. | No leaderboard, eligible-booking query or anti-fraud pipeline. | Not implemented; ranking/reward/winner count/start date remain Pending. |
| MB-REWARD-17 | Customer leaderboard/campaign may remain OFF at launch. | No reward-specific launch switches exist; no reward controls seeded. | Must remain unavailable until approved, funded and tested. |
| MB-REWARD-18 | Admin campaigns with independent ON/OFF, pause/resume, schedule, budget, eligibility, reporting and audit. | No campaign module, settings or reporting. | Not implemented. |
| MB-REWARD-19 | Track CAC, conversion, repeat bookings and net profit for campaign decisions. | No campaign analytics or reward-linked attribution. | Not implemented. |

**Outcome:** All 19 Customer Rewards/Referral/Membership/Campaign clauses have been audited at the section level. None is end-to-end implemented. Confirmed financial restrictions are preserved; all pending monetary/eligibility values remain unset. Do not create fake balances or report rewards as active.

## One-by-one implementation audit — OTP Lifecycle, Safety Center, Ratings & Public Profile (MB-OTP-01 to MB-OTP-22)

**Audit date:** 15 December 2026.  
**Evidence:** Live schema, live PostgreSQL function/trigger definitions, feature controls, Customer/Partner source, Deno type-check, repaired SQL security assertions and read-only live execution.

| Stable ID | Requirement | Verified state | Result / required acceptance test |
|---|---|---|---|
| MB-OTP-01 | Service-appropriate first arrival/at-location OTP; not mandatory for every service. | Database trigger creates stage OTP when booking enters `partner_en_route`: pickup for Pickup & Drop, ride_start for Bike Ride, arrival for other two-stage services; approved single-stage Other Personal Tasks may skip. | Partial: service-specific stage logic exists, but generation is on en-route transition rather than directly at acceptance. Test all service slugs and reassignment. |
| MB-OTP-02 | Second Completion OTP automatically generated after first OTP verifies. | Current function generates completion/delivery OTP only when Customer requests it after Partner moves booking to `awaiting_customer_approval`; it is not generated automatically at first-stage verification. | Not compliant. Requires a reviewed database function/migration; do not change live schema without approval. |
| MB-OTP-03 | Partner enters completion OTP; booking cannot complete without successful verification. | Database trigger blocks non-ride Partner completion without verified completion/delivery OTP. Bike Ride is the documented one-OTP exception: verified ride_start allows completion. | Implemented in DB guard; E2E Partner/Customer flow pending. |
| MB-OTP-04 | OTPs are distinct, stage-specific and single-use; cannot be reused across booking/stage. | OTP HMAC binds booking ID, stage, Customer ID, Partner ID and code; ciphertext is Vault-encrypted; attempts capped at five; verified code is consumed; row lock protects verification. | Strong backend implementation. Test cross-booking, cross-stage, wrong Partner, replay and concurrent verify. |
| MB-OTP-05 | No short fixed expiry; valid until stage verification or booking cancellation/termination; invalidate on use and lifecycle termination. | `booking_otp_challenges` has no `expires_at`; trigger consumes pending codes on cancellation/completion and partner reassignment. | Implemented at DB lifecycle level; test every terminal and reassignment path. |
| MB-OTP-06 | Legacy OTP tables retain required `expires_at`; secure stage lifecycle must not weaken the old contract. | Legacy `booking_start_challenges` and `booking_completion_challenges` retain their expiry columns; new v2 stage-based table is separate and has no expiry column. | Implemented in schema; live SQL assertions passed. |
| MB-OTP-07 | Resend and exceptional verification flow are Pending. | No additional resend/exception policy is implemented. Existing non-expiring code retrieval returns the same active stage code. | Correctly remains Pending; do not invent alternate verification. |
| MB-OTP-08 | Safety Center SOS and emergency contacts. | No SOS/emergency-contact table or Customer screen. Contact count and verification method remain Pending. | Not implemented; do not show a non-working SOS action. |
| MB-OTP-09 | SOS alerts emergency contacts and TaskBuddy Emergency Support/Admin together with booking ID/location; no unsupported police/ambulance claim. | No SOS fan-out, delivery/acknowledgement or dispatch integration. | Not implemented. |
| MB-OTP-10 | Shareable live booking location; updates only while active; auto-stop and revoke old link on completion. | No location session, share-token, live-coordinate store or revoke endpoint; app shows live-map placeholder. | Not implemented. |
| MB-OTP-11 | Immediate safety complaint with photo/video/voice. | Generic support exists; no dedicated safety intake or evidence upload workflow. | Not implemented. |
| MB-OTP-12 | Severity-prioritized routing; private evidence, no public links; access/action audit. | No dedicated evidence vault, severity routing or safety evidence access audit. | Not implemented. |
| MB-OTP-13 | Customer and Partner each get post-completion rating/review. | No ratings/reviews table or post-completion rating prompt. | Not implemented. |
| MB-OTP-14 | 1–5 stars, optional written comment, quick popup. | No rating submission API/UI. | Not implemented. |
| MB-OTP-15 | Customer-to-Partner suggested tags. | No tag catalog or submission flow. | Not implemented. |
| MB-OTP-16 | Partner-to-Customer suggested tags. | No tag catalog or submission flow. | Not implemented. |
| MB-OTP-17 | Reviewer identity/per-booking rating private; public profile shows aggregate stars/review/tag counts only. | No rating aggregates. No reviewed public profile exposes individual rating data; full cross-role privacy tests remain pending. | Partial privacy constraint only; rating feature absent. |
| MB-OTP-18 | Valid rating updates aggregates; duplicates/invalid submissions blocked. | No rating constraints, aggregate calculation or idempotent submission. | Not implemented. |
| MB-OTP-19 | Profile may show aggregate ratings, feedback tags, verified skills, experience/completed bookings and reputation. | Partner profile has basic display/operational data and skill verification; no reputation/rating aggregates. | Partial; no reputation implementation. |
| MB-OTP-20 | No public mobile/identity-verified badges, sensitive ID documents, full ID numbers, OTP or private verification details. | Public profile source inspected does not render KYC documents or OTP; KYC evidence is Admin/private-storage workflow. | Partial; run public API/Storage negative-access tests before release. |
| MB-OTP-21 | Beginner/Experienced/Professional/Expert levels based on completed bookings and quality; exact thresholds/weights/minimum sample/downgrade Pending. | No level calculation or reputation history. | Not implemented; all thresholds remain Pending. |
| MB-OTP-22 | Small samples/outlier rating cannot cause sudden downgrade; experience level never affects matching priority. | No experience-level scoring; current matching audit found no reputation input. | Matching-priority restriction currently preserved; downgrade behavior not implemented. |

### OTP test evidence

- The prior `supabase/tests/booking_otp_security.test.sql` was malformed (broken regex literal and duplicate statements outside its DO block). It has been rewritten as a valid read-only assertion block.
- Added a CI step to execute the SQL assertions against the configured `SUPABASE_DB_URL` without creating booking/OTP rows.
- Live read-only execution on 15 December 2026 completed without exception.
- GitHub Booking OTP validation run `49397756426` passed, including Deno type-check and the live SQL assertion step.
- Extended quality and security checks for commit `7b9373385692385d70346661b3e4ef551a418c7a` passed.
- These tests verify schema/function/security invariants; they do not prove live Customer/Partner Android OTP user journey, actual SMS delivery, or physical-location safety behavior.

## Partner Training implementation audit (MB-TRAINING-01 to MB-TRAINING-39)

**Evidence:** Live public schema search for training/quiz/certificate/chapter objects returned no matching tables. Repository tree has no training/quiz/certificate/chapter module or training Edge Function. Partner app has skill-document upload only; Founder Admin has KYC/skill-document review, not a training management system.

- Training video content, the approved 12 chapters, service practical demonstrations, chapter progress, pause/play-only player, chapter-wise quiz, 100% pass, unlimited retakes, question validation, Start Work gate, certificate generation, QR verification and Admin training-version controls are not implemented.
- Skill certificates uploaded for KYC/qualification are not equivalent to a TaskBuddy Training Certificate.
- Rule 186 is separately recorded as a historical training-question rule: no Easy/Medium/Hard tiers; only genuine, necessary, work-related questions directly tied to the exact chapter, applicable service and approved rules; scenario questions only when realistic and necessary to test safe/correct work.
- Training Certificate has no routine expiry; QR must reflect current operational eligibility while preserving historical certificate records; public QR must not expose address/mobile/KYC.
- No training videos or questions are to be fabricated. Actual training media must be supplied/approved before publication.
- **Result:** MB-TRAINING-01 to MB-TRAINING-39 remain not implemented; chapter/content approval, media assets, runtime player, assessment and certificate E2E are required before this section can be Ready-to-Test.

## One-by-one implementation audit — Payments, Wallet, Refunds & Receipts (MB-PAY-01 to MB-PAY-15)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-PAY-01 | 50% advance + 50% after completion; Gift 100% advance. | Booking insert guard fixes advance_percent at 50; no payment order exists; Gift-specific flow absent. | Partial. Cashfree/Razorpay are OFF; test normal and Gift checkout after approved provider setup. |
| MB-PAY-02 | UPI/card/net banking/wallet/cash; cash fully recorded. | Only Cashfree payment-order schema/Edge Function and finance ledger; no wallet or cash transaction table. | Partial. Build each method only with approved gateway and ledger/reconciliation tests. |
| MB-PAY-03 | Admin ON/OFF and configuration for normal 50% advance. | No normal-advance policy feature key or Admin control found; 50% is hard-coded in booking RLS. | Incomplete. Replace hard-coded value with audited config without changing launch policy. |
| MB-PAY-04 | Independent Gift 100% advance switch. | No Gift advance feature key or distinct Gift payment flow. | Not implemented. Keep Gift checkout unavailable until approved. |
| MB-PAY-05 | Separate Platform Fee/GST; Partner net earning; Customer approval for changes. | bookings has platform_fee/gst_amount; finance ledger exists; no successful transaction records and no full receipt/net display E2E. | Partial. Validate calculation, display, quote approval and Partner net earnings. |
| MB-PAY-06 | Wallet add-money/refund credits; separate from reward points. | No Customer wallet/balance/ledger table or wallet UI. | Not implemented. Requires reviewed schema and ledger. |
| MB-PAY-07 | Wallet service-only, non-withdrawable. | No wallet subsystem; no withdrawal endpoint. | Not implemented. Add server-side invariant and negative tests before wallet activation. |
| MB-PAY-08 | Explicit Use Wallet option; no auto-deduction. | No checkout wallet selector or consent record. | Not implemented. |
| MB-PAY-09 | Partial wallet + external split payment. | No wallet/external allocation table or split transaction support. | Not implemented. |
| MB-PAY-10 | Refund credits Wallet regardless original method; service-only. | No refund table or wallet credit function. | Not implemented; refund destination policy not operational. |
| MB-PAY-11 | Payment history for success/pending/failed/wallet/refunds/IDs/date/status. | Customer lists taskbuddy_payment_orders (up to 50); no wallet/refund ledger; current record count 0. | Partial. Add pagination and all payment/refund components. |
| MB-PAY-12 | Receipt per successful payment and final consolidated receipt. | No receipt/invoice table, generator or final consolidated receipt. | Not implemented. |
| MB-PAY-13 | Receipt contains public booking ref, transaction, line items, fee/GST, discounts, wallet/external amounts, due/refund; no internal UUID. | No receipt data model or generator; customer UI displays payment order only. | Not implemented. Keep internal booking UUID private. |
| MB-PAY-14 | PDF receipt download/share; Admin visibility/settings/audit. | No receipt PDF or sharing function; Admin finance view is not a receipt service. | Not implemented. |
| MB-PAY-15 | Refund/split-payment components visible in all records/receipts. | No refund/split-payment records or receipts. | Not implemented. |

## One-by-one implementation audit — Notifications, Help & Support, Customer History (MB-SUPPORT-01 to MB-SUPPORT-12)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-SUPPORT-01 | Essential Customer notifications cannot be switched off individually. | In-app notification table and trigger exist; preference schema includes channel-level in_app_enabled, but no complete category matrix/negative test. | Partial. Ensure essential events cannot be disabled by Customer. |
| MB-SUPPORT-02 | Booking, payment, refund, rewards, referral, safety and account notifications. | Booking/payment/support/finance/KYC events enqueue in-app notifications; no reward/referral/safety event processors. | Partial. Add missing categories only when their backend workflows exist. |
| MB-SUPPORT-03 | In-app center + push primary; SMS/WhatsApp/email future-ready. | In-app ON; push/SMS/email/WhatsApp OFF; notification device table exists; no deployed push dispatch function found. | Partial; keep external channels OFF until provider E2E. |
| MB-SUPPORT-04 | Promotional messaging requires consent. | No promotional-consent field/record or campaign messaging module found. | Not implemented; no promotional sends. |
| MB-SUPPORT-05 | SAARTHI support; unresolved AI issue auto-creates/escalates Admin ticket. | Support tickets/messages exist; SAARTHI AI and customer assistant switches OFF; no AI-to-ticket escalation path. | Partial support only; no AI promise. |
| MB-SUPPORT-06 | Quick help categories: Booking, Payment, Refund, Partner, Safety, General. | Customer support form has subject/description; support_tickets has no category field; no quick category selector. | Not implemented. |
| MB-SUPPORT-07 | Payment Help lists recent payments and opens selected payment complaint. | Payment history lists payment orders; support form has no payment_id or payment selector. | Not implemented. |
| MB-SUPPORT-08 | Booking Help lists recent bookings and opens selected booking complaint. | support_tickets has optional booking_id, but Customer form does not select or populate it. | Not implemented. |
| MB-SUPPORT-09 | Internal booking UUID Admin-only; link support/payment/refund/audit records. | Customer UI displays booking_number, not UUID; support schema can link booking_id; no payment/refund link fields. | Partial. Verify Admin joins and cross-role non-disclosure. |
| MB-SUPPORT-10 | History sections Upcoming/Ongoing/Completed/Cancelled. | Customer list is a single mixed list limited to 50; see MB-CUST-14. | Incomplete. |
| MB-SUPPORT-11 | Old records/details/receipts/support remain beyond 90 days. | No retention proof or receipt archive; no explicit 90-day purge found in inspected catalog. | Not verified. Run retention/pagination tests. |
| MB-SUPPORT-12 | Retention/deletion follows legal/data-retention requirements. | No retention policy engine or Customer deletion workflow found. | Not implemented; do not invent legal durations. |

## One-by-one implementation audit — Cancellation, Late Arrival, Reassignment & Work Chat (MB-CANCEL-01 to MB-CANCEL-17)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-CANCEL-01 | Customer may cancel before official work start with mandatory quick reason. | DB trigger permits Customer cancellation only for requested/matching/assigned and requires non-empty reason; quick reason UI not verified. | Partial. Add approved reason options and E2E. |
| MB-CANCEL-02 | Customer cannot self-cancel after official work start; use Support. | DB participant guard rejects Customer cancellation after start. | Implemented at DB guard; verify Customer UI messaging. |
| MB-CANCEL-03 | After work start, only Partner may initiate cancellation with mandatory reason. | Partner booking guard permits only en_route/in_progress/awaiting_approval/completed transitions; no Partner cancel transition or cancellation Edge Function. | Not implemented. |
| MB-CANCEL-04 | Partner cancellation reason options and scope/safety cases. | No Partner cancellation reason selector or schema-specific reason taxonomy. | Not implemented. |
| MB-CANCEL-05 | Both sides' cancellation records include initiator/reason/stage/time/notes/evidence. | booking_events records actor/role/event/details; bookings has cancellation_reason; Partner cancel/evidence flow absent. | Partial. |
| MB-CANCEL-06 | Exact reason list/fees/exemptions/exception handling Pending; Admin configurable. | No cancellation policy configuration found; keep exact fees/reasons Pending. | Pending policy; do not invent. |
| MB-CANCEL-07 | Late/no-show after accept: help + suitable reassignment choice; grace/auto-vs-confirm Pending. | No reassignment Edge Function/workflow or late/no-show state processor found. | Not implemented; exact grace remains Pending. |
| MB-CANCEL-08 | Partner ETA visible; delay sends revised ETA; grace window Pending. | No Partner live coordinates/ETA provider or delay update flow; live_location_tracking OFF. | Not implemented. |
| MB-CANCEL-09 | Customer must be offered clear reassignment choice when eligible. | No reassignment UI/API found. | Not implemented. |
| MB-CANCEL-10 | No silent reassignment without approved safety/ops rule. | No reassignment function found; preserve explicit consent rule. | Not implemented; negative test must prove no silent reassignment. |
| MB-CANCEL-11 | Old/new Partner, reason, timestamps and price/payment effects auditable. | booking_events generic audit exists; no reassignment event flow. | Not implemented. |
| MB-CANCEL-12 | Booking-linked Customer–Partner chat with text/photo/video/voice and Partner call. | No booking chat table or chat Edge Function; support_ticket_messages are not work chat. | Not implemented. |
| MB-CANCEL-13 | First-chat safety warning and persistent reminder. | No work chat UI exists. | Not implemented. |
| MB-CANCEL-14 | Never share login/payment OTP, passwords, PINs, banking/card/UPI or identity data in chat. | No work chat or automated sensitive-data guard exists. | Not implemented; do not expose chat until privacy controls exist. |
| MB-CANCEL-15 | Completion OTP only through official in-app completion flow, not chat. | DB completion OTP flow exists; no chat channel exists. | Partial; verify official UI only. |
| MB-CANCEL-16 | Report User available; Block User absent; records linked to booking/Admin review. | No report-user action or booking-chat report schema found. | Not implemented; do not add Block User. |
| MB-CANCEL-17 | Phone-number masking is Proposed/Pending, not confirmed. | No masking integration; preserve Pending status. | Pending; do not claim masked calls. |

## One-by-one implementation audit — Matching Algorithm, Fair Distribution & Fare Increase (MB-MATCH-01 to MB-MATCH-24)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-MATCH-01 | Core booking/validation/matching/assignment/reassignment/status/payment/cancellation/notifications AI-independent. | Supabase booking tables, DB guards and taskbuddy-booking-dispatch Edge Function operate independently of SAARTHI. | Implemented foundation; full workflow E2E pending. |
| MB-MATCH-02 | SAARTHI optional; core continues when AI is disabled/down. | saarthi_ai and assistant switches are OFF; booking dispatch is separate Edge Function. | Implemented architecture; verify AI-off booking E2E. |
| MB-MATCH-03 | Admin controls algorithms/config; decisions logged; safe retry/fallback/escalation. | Global/area/service controls and booking_events exist; no matching weight/tie-break configuration or retry orchestrator. | Partial. |
| MB-MATCH-04 | Matching uses current location/distance, availability, service/skill verification and active workload. | Dispatch checks selected service/area, availability, onboarding, skill docs, Pet opt-in, Driving DL and Pickup RC; no current location/distance or workload query. | Partial; location/workload matching absent. |
| MB-MATCH-05 | No opaque popularity ranking. | No popularity/experience leaderboard score in dispatch query. | Compliant by absence; fairness balancing still absent. |
| MB-MATCH-06 | One suitable Partner at a time; on no response/reject, offer next eligible Partner. | Dispatch inserts offers for every eligible Partner at once; first eligible acceptance wins and withdraws others. | Non-compliant; sequential offer orchestrator required. |
| MB-MATCH-07 | Track offers, accepted/completed jobs, earnings, recent workload and availability for fair opportunity. | Offers, booking events, finance ledger and availability exist; no workload/earnings fairness balancing. | Partial. |
| MB-MATCH-08 | No equal daily earnings guarantee; exact balancing period/weights/tie-break Pending. | No balancing engine; exact weights remain Pending. | Pending parameters; do not invent. |
| MB-MATCH-09 | Repeated rejection progressive temporary/longer suspension, Admin alert/review/final warning/deactivation. | No rejection counters, policy engine, suspension escalation or Admin alerts from declines. | Not implemented. |
| MB-MATCH-10 | Busy/unavailable/wrong service/unsafe valid declines are not misconduct. | No decline reason capture; cannot distinguish valid from invalid decline. | Not implemented. |
| MB-MATCH-11 | One-tap reject with quick reasons Busy/Unavailable/Scope/Distance/Other. | Partner UI has one-tap Decline only; no reason options or reason storage. | Partial; add approved quick reasons. |
| MB-MATCH-12 | No-response distinct from explicit reject; default 10 seconds, Admin configurable. | booking_partner_offers.expires_at DB default is 3 minutes; dispatch does not override it; no 10-second Admin setting or next-candidate dispatch. | Non-compliant. |
| MB-MATCH-13 | Quick offer card shows task/scope, location, distance, duration and Partner net earning. | Card shows service, task description, date/time, service area and estimated_total; no distance, duration or Partner net earning. | Partial. |
| MB-MATCH-14 | Expand Details for other instructions; reading does not pause/extend 10-sec timer. | No expand-details/timer behavior in Partner offer card. | Not implemented. |
| MB-MATCH-15 | Safety/acceptance-critical conditions on main card. | No safety-critical field mapping to offer card. | Not implemented. |
| MB-MATCH-16 | One-tap accept/reject; no Customer photos in initial matching offer. | One-tap buttons exist; offer card does not display Customer photos. | Implemented for this clause; E2E pending. |
| MB-MATCH-17 | Customer may voluntarily raise fare by ₹10/₹20/₹30/₹50/custom. | No fare-increase UI, ledger or booking adjustment workflow found. | Not implemented. |
| MB-MATCH-18 | Explicit confirmation and show revised total + Partner net earning. | No revised fare confirmation flow. | Not implemented. |
| MB-MATCH-19 | Maximum five fare increases per booking. | No increase counter/constraint. | Not implemented. |
| MB-MATCH-20 | After all attempts/no Partner: Customer chooses Cancel or Try Again Later; no silent cancellation/fee. | Dispatch returns matched_count=0; no verified Customer choice/retry UI or fee protection E2E. | Partial. |
| MB-MATCH-21 | Try Again Later starts fresh cycle, excludes previous rejecters, preserves details/approved fare; no-match refund pending. | No matching-cycle ID, exclusion list or retry orchestrator; no-match refund remains Pending. | Not implemented. |
| MB-MATCH-22 | After accept show Partner name/photo/rating/completed count/live location/ETA/call/chat. | Assignment notification exists; complete partner card, live location, ETA and chat/call integration not verified or available. | Partial. |
| MB-MATCH-23 | Work details synchronized in booking-linked chat. | No booking-linked chat module/table. | Not implemented. |
| MB-MATCH-24 | Approved changes sync both apps and audit. | Booking snapshot, Realtime refresh, booking_events and notifications exist; no chat change stream. | Partial. |

## One-by-one implementation audit — Partner Rewards, Leaderboards & Customer Growth Benefits (MB-PARTNER-01 to MB-PARTNER-15)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-PARTNER-01 | Partner incentive budget only from TaskBuddy net profit, never Partner payout or GST/tax. | Funding rule documented; no incentive ledger/calculator. | Policy only; not implemented. |
| MB-PARTNER-02 | Performance/rating-based bonuses/badges/recognition; eligibility/types/caps Pending. | No incentive subsystem; parameters remain Pending. | Not implemented. |
| MB-PARTNER-03 | Local Area/City/State live leaderboard. | No leaderboard tables/UI/Edge Function. | Not implemented. |
| MB-PARTNER-04 | Cash rewards only State-wise monthly Top 3; no Local/City/All-India cash. | No award calculation/payout module. | Policy only; no payout. |
| MB-PARTNER-05 | Founder/Admin controls rank 1/2/3 reward types/amounts and can pause/reduce. | No reward Admin controls. | Not implemented. |
| MB-PARTNER-06 | Leaderboard rank never affects booking matching. | Dispatch contains no leaderboard rank input. | Compliant by absence; keep regression guard. |
| MB-PARTNER-07 | Score uses ratings/completed jobs/punctuality/completion; exact weights etc Pending. | No scoring or monthly aggregation. | Not implemented; weights Pending. |
| MB-PARTNER-08 | Only investigated verified complaints affect performance; unverified complaints never auto-penalty. | No leaderboard complaint scoring. | Not implemented. |
| MB-PARTNER-09 | Admin Partner drill-down with ranks, metrics, complaint and reward history. | Partner directory/KYC exists; no leaderboard drill-down. | Not implemented. |
| MB-PARTNER-10 | Admin sees Area/City/State/All-India leaderboards. | No leaderboard Admin module. | Not implemented. |
| MB-PARTNER-11 | Customer membership extra points/bonuses/coupons/badges/Platinum support. | No Customer rewards/membership/coupon subsystem. | Not implemented; benefits Pending. |
| MB-PARTNER-12 | Customer State monthly leaderboard only genuine completed eligible bookings. | No Customer leaderboard engine. | Not implemented. |
| MB-PARTNER-13 | Customer leaderboard/campaigns can stay OFF until Admin enables after readiness. | No dedicated reward/leaderboard feature switches found. | Not implemented; do not create a live toggle without backend. |
| MB-PARTNER-14 | Customer/Partner How It Works explains periods, metrics, eligibility, rewards, holds and examples. | No Rewards/Leaderboard How It Works screens. | Not implemented. |
| MB-PARTNER-15 | Pending parameters shown To Be Announced; no invented thresholds/rewards; Hindi/English localization. | No reward UI; no values shown. | No false values currently; localization feature absent. |

## One-by-one implementation audit — Admin Controls, Financial Loss Prevention, Growth & Area Operations (MB-ADMIN-01 to MB-ADMIN-25)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-ADMIN-01 | Loss-causing reward/campaign/offer/coupon/bonus activation blocked by margin/budget safeguards. | Atomic feature-control RPC exists; no reward/campaign validation subsystem. | Partial. |
| MB-ADMIN-02 | Before activation validate costs/taxes/payment fees/Partner payout/reward spend/budget/contribution. | No unified unit-economics calculator or activation validation. | Not implemented. |
| MB-ADMIN-03 | Explain loss cause, impact, affected segments and safe alternatives. | No automated loss-impact report. | Not implemented. |
| MB-ADMIN-04 | Validation/blocks/approvals/overrides/changes audited; material decisions Founder-approved. | admin_audit_log and Founder approvals exist; Section Q found multiple direct mutations followed by best-effort audit, not atomic. | Partial; critical audit atomicity remains. |
| MB-ADMIN-05 | Private Admin Android + website share backend/modules/reports/controls; Founder and authorized Admin only. | Shared Supabase/Admin code exists; Cloudflare Access signed-out and preview protection not independently verified. | Partial. |
| MB-ADMIN-06 | Admin ID/password; no Google; separate login/Forgot ID/Forgot Password; min 12 chars. | Admin UI has separate screens and password policy; no Google button; login/Edge Function E2E not verified. | Implemented in source; E2E pending. |
| MB-ADMIN-07 | Founder approval for money/refund/suspension/KYC/policy per role permissions. | Founder approval tables/UI exist; full mandatory coverage for every sensitive mutation not verified. | Partial. |
| MB-ADMIN-08 | Admin modules include Partner/Customer/Referral/Finance/Rewards/Leaderboard/Growth/Audit/Reports. | Customer/Partner/Finance/Reports/Audit/Approvals/KYC/Support/Feedback/Alerts exist; Referral/Rewards/Leaderboard modules absent. | Partial. |
| MB-ADMIN-09 | Every feature has controls/budget/eligibility/actions/audit/history/Founder approval; ordinary Admin cannot erase audit. | Feature controls/audit/RBAC foundation exists; complete module-specific coverage and immutable audit negative tests remain. | Partial. |
| MB-ADMIN-10 | Clear success/audit popup after every action; errors clear; staged update cohorts/rollback logs. | Many action messages and OTA release controls exist; Section Q identified unaudited/non-atomic actions; rollback E2E not verified. | Partial. |
| MB-ADMIN-11 | Low-investment startup to sustainable national company; trust/density/quality/unit economics. | Product strategy documented; no unit economics dashboard/decision engine. | Policy/document only. |
| MB-ADMIN-12 | Phased local→city→state→national expansion based on demand/supply/operations/profit. | Service areas/area controls exist; automated phase evaluation not implemented. | Partial. |
| MB-ADMIN-13 | Automatic area expansion intelligence uses demand, unmet bookings, supply, capacity, quality, repeat use and profit. | No expansion intelligence engine or recommendations. | Not implemented. |
| MB-ADMIN-14 | System recommends areas with metrics/risks; Founder approves; decisions/outcomes audited. | No recommendation engine or recommendation history. | Not implemented. |
| MB-ADMIN-15 | Launch checklist verifies partners/coverage/support/operations/financial viability. | Some service/area coverage checks exist; no complete launch-readiness checklist or financial viability gate. | Partial. |
| MB-ADMIN-16 | Area-wise service ON/OFF with metrics. | service_areas/service_categories and Admin area/service controls exist. | Partial; E2E/role audit pending. |
| MB-ADMIN-17 | Demand alone never activates; financial validation and approval required. | Service activation guard checks coverage/in-flight work; full financial viability validation not present. | Partial. |
| MB-ADMIN-18 | Area/city/service daily booking limits and overbooking prevention. | booking_control_settings and area limits exist; supply/workload-based dynamic capacity not verified. | Partial. |
| MB-ADMIN-19 | Demand above eligible supply triggers recruitment alert with count/skills/area/urgency/impact. | No automated recruitment alert engine. | Not implemented. |
| MB-ADMIN-20 | Startup limits configurable, not permanently hard-coded; safeguards retained. | Some controls configurable; matching timeouts/eligibility/reward values remain hard-coded or absent. | Partial. |
| MB-ADMIN-21 | Central Supabase backend, GitHub/Cloudflare, versions, notifications/security; do not recreate DB/RLS unnecessarily. | Central Supabase, GitHub CI and existing RLS/migrations present; Cloudflare deployment and all notification channels not fully verified. | Partial. |
| MB-ADMIN-22 | All three systems share one central backend; Admin website private; Customer/Partner public sites excluded. | Customer/Partner/Admin source uses central Supabase; public customer/partner Pages excluded; private Admin website Access still requires verification. | Implemented scope; access test pending. |
| MB-ADMIN-23 | Founder handles launch operations; Admin controls areas/services/daily limits; no launch without sufficient supply. | Founder/Admin controls exist; current DB has 0 Partner profiles and no bookings, so supply readiness is not met. | Not launch-ready. |
| MB-ADMIN-24 | OTP/payment gateways remain OFF until ready; no paid activation without explicit approval. | Cashfree/Razorpay switches OFF; SMS OTP provider E2E not verified; no paid campaign activation. | Payment policy respected; OTP readiness pending. |
| MB-ADMIN-25 | Background refresh never navigates backward/state loss; staged approved app update/rollback. | Customer/Partner/Admin background sync improvements exist; OTA control exists; device state-loss and rollback E2E pending. | Partial. |

## One-by-one implementation audit — Partner Conduct, Common Mistakes, Suspension & Deactivation (MB-CONDUCT-01 to MB-CONDUCT-19)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-CONDUCT-01 | Partner must review Quick Card and critical conditions; details reading does not pause 10-sec timer. | Offer card lacks expand details and critical conditions; timer is 3 minutes, not 10 seconds. | Not implemented. |
| MB-CONDUCT-02 | Wrong service/scope/unsafe/unavailable decline must capture valid reason; valid decline not misconduct. | One-tap reject exists without reason capture. | Not implemented. |
| MB-CONDUCT-03 | No late/no-show after acceptance; proactively send revised ETA. | No ETA/live location/delay update workflow. | Not implemented. |
| MB-CONDUCT-04 | No scope/time/fare/Partner change without Customer approval; no unauthorized charges. | DB guard prevents Partner from changing scope/time/fare; quote approval flow exists. | Implemented at DB guard; E2E pending. |
| MB-CONDUCT-05 | No completion OTP or completed status before real work completion. | OTP lifecycle DB guard prevents non-ride completion without verified completion/delivery code; Bike Ride uses verified ride_start. | Implemented at DB guard; E2E pending. |
| MB-CONDUCT-06 | Never request/share login/payment OTP, password, PIN, card/UPI or identity data. | No work chat or in-app sensitive-data guard; training not implemented. | Not implemented. |
| MB-CONDUCT-07 | No property/private-data misuse, theft, unauthorized photo/video sharing, threat or abuse. | No safety incident reporting/monitoring or training gate. | Not implemented. |
| MB-CONDUCT-08 | No fake reviews/bookings/fraud/system manipulation/misleading info. | No review subsystem or comprehensive anti-fraud engine. | Not implemented. |
| MB-CONDUCT-09 | Report unsafe conditions/damage/accident/threat/dispute to Support/Admin. | Generic support exists; dedicated safety intake/evidence routing absent. | Partial. |
| MB-CONDUCT-10 | Repeated rejection can trigger initial temporary suspension. | No rejection counter/policy engine. | Not implemented. |
| MB-CONDUCT-11 | Continued pattern can trigger longer suspension/Admin alert. | No escalation logic. | Not implemented. |
| MB-CONDUCT-12 | Continued pattern leads Admin review/final warning/opportunity to improve. | No conduct review workflow. | Not implemented. |
| MB-CONDUCT-13 | Only after review can Admin decide permanent deactivation. | Admin suspension controls exist; no rejection-specific evidence/review process. | Partial. |
| MB-CONDUCT-14 | Valid declines are not treated as misconduct. | No reason capture; cannot distinguish valid/invalid declines. | Not implemented. |
| MB-CONDUCT-15 | No-response recorded separately from explicit rejection. | Offer states and timeout behavior not aligned; 3-minute expiry default, no 10-sec timeout. | Not implemented. |
| MB-CONDUCT-16 | Serious misconduct categories are potential examples; detailed penalty policy Pending. | No automated penalty implementation. | Pending policy; no automatic penalties. |
| MB-CONDUCT-17 | Penalty thresholds/investigation/evidence/hold/appeal/review/permanent deactivation criteria Pending. | No approved detailed thresholds. | Pending; do not invent. |
| MB-CONDUCT-18 | Unverified complaint is not proof; evidence and Admin review required. | Generic support/audit only; no safety evidence investigation workflow. | Pending policy; no automatic penalty. |
| MB-CONDUCT-19 | Show applicable policy/reason/duration/appeal route; fair legal review. | No suspension appeal workflow or policy display. | Pending policy. |

## One-by-one implementation audit — Pending Decisions — Do Not Assume or Implement (MB-PENDING-01 to MB-PENDING-29)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-PENDING-01 | Reward point conversion, redemption cap and checkout settlement stage | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-02 | Silver/Gold/Platinum booking thresholds and exact benefits | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-03 | Customer State leaderboard criteria, reward amounts, winner count and start timing | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-04 | Emergency contact count/verification; safety complaint categories, attachment limits, SLA/escalation | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-05 | Customer-facing Booking Reference Number format | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-06 | Normal 50% advance OFF: exact payment trigger/workflow | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-07 | Gift 100% advance OFF: alternative workflow | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-08 | Cancellation reason lists, fees, exemptions, refund calculation, exceptional and service-specific handling | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-09 | No Partner Found advance-payment/refund handling | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-10 | Matching fairness balancing period, weights, tie-break and score | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-11 | 10-second timeout configuration range; reassignment grace period and auto-vs-Customer choice | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-12 | Late arrival exact grace window within proposed 5–15 minutes | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-13 | Fare-increase custom amount validation and maximum | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-14 | Chat/call phone-number masking/privacy | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-15 | Partner KYC documents, verification and reverification requirements | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-16 | Service-wise vehicle/travel eligibility beyond confirmed Pickup & Drop/Home Shifting distinctions | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-17 | Training video total/chapter durations, voice/language and production format | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-18 | Quiz question count, pass/retake limits, randomization and lockout | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-19 | Whether Admin approval is required after training pass | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-20 | Critical rule change retraining/recertification | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-21 | Partner suspension thresholds, evidence, appeal, review time, durations and permanent deactivation criteria | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-22 | Partner experience-level thresholds, weights, minimum sample and downgrade rules | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-23 | Partner leaderboard scoring weights, normalization, tie-break, minimum sample, cutoff and anti-gaming | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-24 | Partner incentive eligibility, thresholds, types, caps and payment timing | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-25 | Customer campaign budget, offer parameters, eligibility and start timing | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-26 | Area expansion readiness numerical thresholds, capacity, recruitment target and activation metrics | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-27 | All pending items remain unapproved; do not invent values or activate unapproved settings | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-28 | Before coding/deployment, reconcile approved Register, unresolved dependencies and obtain explicit approval | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |
| MB-PENDING-29 | Changes to approved rules must be versioned with reason, impact, approver and audit trail | Source explicitly lists this item under Pending Decisions; no approved value/workflow exists. | Pending — do not implement or activate. |

## One-by-one implementation audit — Master Register Governance, Project Scope & Implementation Guardrails (MB-GOV-01 to MB-GOV-15)

| Stable ID | Requirement (source wording is above) | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-GOV-01 | Every user-approved requirement gets its own detailed Rule Number with subrules, exceptions, dependencies, roles, Admin controls, security/audit and implementation implications. | 268 baseline clauses now have stable MB IDs; historical Rules 1–201 still have missing wording/collisions. | Partial; historical recovery remains incomplete. |
| MB-GOV-02 | Each item is Confirmed, Proposed or Pending; do not assume missing details. | Baseline inventory preserves explicit Pending and marks unlabeled clauses as recorded requirement; later amendments carry approval states. | Implemented in documentation; historical provenance incomplete. |
| MB-GOV-03 | New requirement must be reconciled with old rules; conflicts logged, not silently changed. | Conflicts for Rules 46, 110, 143, 144 and missing Rule 201 wording are recorded; Pickup vehicle correction appended. | Implemented in documentation; source provenance still needed. |
| MB-GOV-04 | Master Register is consolidated source of truth; memory/short summary not a substitute. | Rule Register, traceability and append-only amendment log now form a linked set; source PDF retained. | Partial; old Rules 1–201 source text missing. |
| MB-GOV-05 | Review approved rules/dependencies before coding/deployment; no unapproved policy/implementation/deployment. | Owner has authorized branch readiness work; live production deployment and risky DB policy changes remain unapproved. | Governance respected in current work. |
| MB-GOV-06 | Four deliverables: Customer Android, Partner Android, private Admin Android and private Admin website; no public Customer/Partner sites. | Delivery decision and roadmap reconciled to four deliverables; public Customer/Partner sites excluded. | Implemented in docs; private website Access test pending. |
| MB-GOV-07 | Customer/Partner/Admin share central Supabase/shared model; do not recreate DB/RLS unnecessarily. | All apps use same Supabase project; RLS and policies exist. | Implemented foundation; end-to-end permission tests pending. |
| MB-GOV-08 | GitHub/Cloudflare delivery, app versions, strong notifications/security. | GitHub CI, APK builds and security checks exist; Cloudflare deployment/private Access and push channels not verified. | Partial. |
| MB-GOV-09 | Background profile refresh without auto-back/navigation rollback/state loss. | Keyed DOM reconciliation/background sync added across Customer/Partner/Admin. | Implemented in source; device E2E pending. |
| MB-GOV-10 | Core booking/matching/payment/cancellation/notifications are AI-independent; Saarthi optional. | Booking/OTP/notifications use DB/Edge Functions; SAARTHI feature switches OFF. | Implemented architecture; several core features remain incomplete. |
| MB-GOV-11 | Every feature must have real backend/data/permissions/audit; no demo-only buttons/fake success. | Audits found missing modules and some non-atomic Admin actions; no false Ready-to-Test claim. | Not yet satisfied across platform. |
| MB-GOV-12 | Do not change websites without explicit instruction; deploy only after explicit approval. | No Customer/Partner public websites; Admin website private scope; no production deployment performed in this pass. | Compliant. |
| MB-GOV-13 | PDF is discussion snapshot, not live database/app audit or deployment report. | This traceability file now separates requirements from live audit evidence. | Compliant. |
| MB-GOV-14 | At snapshot training/video/demo/quiz/work activation requirements were discussion only; no production changes. | Training tables/modules/videos/quiz/certificates still absent; no fabricated content. | Compliant; implementation pending. |
| MB-GOV-15 | Detailed one-by-one documentation; all future decisions versioned in same register. | 268 baseline clauses indexed and audits appended; historical 1–201 incomplete. | Partial; continue recovery and per-rule testing. |


## Overall baseline audit status — 15 December 2026

- 268/268 baseline clauses are transcribed with stable IDs and source page references.
- Detailed per-rule implementation audits now cover all 13 baseline sections. The audit is evidence-based and distinguishes implemented, partial, missing and Pending items.
- Major non-compliant/missing workflows include Customer mobile-number change OTP; structured addresses/map search; full booking history/receipts; Rewards/Referral/Wallet/Refund; push dispatch and promotional consent; Partner cancellation/reassignment; sequential matching and 10-second offer timeout; fare increases; work chat; Safety Center/SOS/live share; two-way ratings; Partner incentives/leaderboards; Partner training/video/quiz/certificate; repeated-rejection conduct controls; and complete atomic Founder/Admin action audit.
- The current dispatch function sends offers to all eligible Partners simultaneously, while the baseline requires one-at-a-time offers. The live `booking_partner_offers.expires_at` default is 3 minutes, not the baseline's 10 seconds. This is a verified mismatch, not a Pending parameter (the timeout configurability range is Pending; the baseline default is 10 seconds).
- Live DB trigger correctly accepts a cycle or two-wheeler for Pickup & Drop and requires verified RC only for two-wheelers. The earlier assistant-generated cycle-exclusion statement was not user-approved and is withdrawn. No live schema change is required for this rule.
- Historical Rules 1–201 remain partially unrecovered. This does not affect the 268 baseline clause transcription, but the overall legacy Rule Book cannot be certified complete until original wording/status conflicts are reconciled.
- **Ready-to-Test: NOT GRANTED.** Each missing approved feature requires implementation, database/backend mapping, security tests and real Customer/Partner/Admin E2E evidence. Pending decisions must remain inactive.


## One-by-one implementation audit — Partner Eligibility, A–Z Training Video, Practical Demos & Quiz (MB-TRAINING-01 to MB-TRAINING-39)

**Audit date:** 15 December 2026. **Live state:** `partner_kyc_provider=false`, `partner_app=true`, `partner_job_acceptance=true`; no training/quiz/certificate tables or modules exist.

| Stable ID | Requirement | Verified evidence / current state | Result / acceptance test |
|---|---|---|---|
| MB-TRAINING-01 | Pickup & Drop accepts Cycle or Two-Wheeler only; Three-/Four-Wheelers are excluded from initial launch. Cycle does not require RC; Two-Wheeler requires verified RC. | User-approved clarifications on 5 Dec and 12 Dec 2026; live DB offer-acceptance trigger accepts cycle/two_wheeler and requires verified vehicle_rc only for two_wheeler. Home Shifting is excluded from this restriction. | Compliant in live DB; prior AG/traceability cycle-exclusion wording is erroneous and superseded by Amendment AH. Regression tests remain required. |
| MB-TRAINING-02 | Home Shifting does not require bike ownership. | Live DB trigger explicitly excludes Home Shifting from Pickup & Drop vehicle restriction. | Compliant at DB trigger; E2E pending. |
| MB-TRAINING-03 | Other services have service-specific vehicle rules; no universal bike rule. | DB has service-specific Pickup & Drop, Driving and Pet Care checks; no universal bike condition found. | Partial; audit each remaining service-specific requirement. |
| MB-TRAINING-04 | Partner KYC/document requirements are Pending; do not infer mandatory documents. | partner_kyc_provider is OFF. Admin code hardcodes Aadhaar/PAN/Driving Licence if the flag is enabled. | Pending; do not enable provider KYC or enforce unapproved document list. |
| MB-TRAINING-05 | Mandatory TaskBuddy training after successful onboarding, before work. | No training tables/modules or training gate; partner_job_acceptance is ON. | Not implemented; Partner work must remain unavailable until training gate exists. |
| MB-TRAINING-06 | Training video embedded/hosted in Partner app. | No video player or training module in repository. | Not implemented. |
| MB-TRAINING-07 | Video covers company, model, roles, service ops, rules, workflow, offers, execution, communication, OTP, safety, ratings, rewards, cancellation, delay and escalation. | No approved training video content or embedded player. | Not implemented; do not fabricate content. |
| MB-TRAINING-08 | Chapter progress/completion record. | No chapter/progress tables or UI. | Not implemented. |
| MB-TRAINING-09 | Video/quiz produced only after final rules and user approval. | No training video/quiz content published in the audited source. | Compliant by non-publication; production assets still pending. |
| MB-TRAINING-10 | Practical demo required for every applicable service. | No practical-demo records or media workflow. | Not implemented. |
| MB-TRAINING-11 | Pickup & Drop practical demo: pickup item/quantity/condition, recipient, safe transport, handover, completion OTP and vehicle requirement. | No demo content/player or assessment. | Not implemented. |
| MB-TRAINING-12 | Home Services demo: scope/fare approval, tools/process/quality/property and completion flow. | No demo content/player or assessment. | Not implemented. |
| MB-TRAINING-13 | Cleaning demo: TaskBuddy worker cleans; Customer supplies materials/tools. | Service policy exists in memory but no training demo. | Policy only; demo absent. |
| MB-TRAINING-14 | Home Shifting demo: inventory/photos/video/floors/lift/stairs/distance, safe handling, team coordination, Customer-paid truck; no bike rule. | Home Shifting module/training demo not found; bike restriction is correctly absent in DB trigger. | Policy partial; demo absent. |
| MB-TRAINING-15 | Hospital Assistance demo is non-medical only. | No demo or training module. | Not implemented. |
| MB-TRAINING-16 | Government Office Assistance demo excludes bank-related work. | No demo or training module. | Not implemented. |
| MB-TRAINING-17 | Document/Form Assistance demo excludes legal advice/representation. | No demo or training module. | Not implemented. |
| MB-TRAINING-18 | Driving demo uses Customer-owned vehicle and verified applicable licence. | DB acceptance guard checks verified driving licence; no training demo. | Eligibility partial; demo absent. |
| MB-TRAINING-19 | Pet Care demo only when service opt-in/enabled; SOP later finalized. | DB trigger checks partner pet_care_opt_in; Pet Care SOP and demo absent. | Eligibility guard partial; SOP/demo pending. |
| MB-TRAINING-20 | Every demo includes correct/incorrect method, common mistakes, safety and communication. | No demo framework or content. | Not implemented. |
| MB-TRAINING-21 | Chapter 1: company/model/roles. | No chapter content or progress. | Not implemented. |
| MB-TRAINING-22 | Chapter 2: service categories/scope/eligibility and prohibited work. | No chapter content or progress. | Not implemented. |
| MB-TRAINING-23 | Chapter 3: availability, offer, 10-second timer, quick card and expand details. | Offer card exists but 10-second timer/expand details are non-compliant; no training chapter. | Not implemented. |
| MB-TRAINING-24 | Chapter 4: accepted booking, Customer details/location/navigation/ETA/delay/reassignment. | No training chapter; live location/reassignment incomplete. | Not implemented. |
| MB-TRAINING-25 | Chapter 5: Customer handling, communication, scope/fare confirmation, quality/property. | No training chapter. | Not implemented. |
| MB-TRAINING-26 | Chapter 6: arrival/completion OTP stages and fake completion prohibition. | OTP backend guard exists; no training chapter/player. | Backend partial; training absent. |
| MB-TRAINING-27 | Chapter 7: chat/call/text/photo/video/voice and privacy. | No booking chat/call module or training chapter. | Not implemented. |
| MB-TRAINING-28 | Chapter 8: safety, unsafe conditions, emergency and incident reporting. | No Safety Center/SOS or training chapter. | Not implemented. |
| MB-TRAINING-29 | Chapter 9: Partner net earning, cash records, payments, payouts, ratings, levels and rewards. | Finance ledger exists; no full payout/rewards/rating/leaderboard module or training chapter. | Partial backend; training absent. |
| MB-TRAINING-30 | Chapter 10: cancellation, delay, no-show, complaints, support/escalation. | Generic support exists; Partner cancellation/reassignment absent; no training chapter. | Partial support; training absent. |
| MB-TRAINING-31 | Chapter 11: mistakes, warnings, suspension, Admin review/deactivation. | Admin suspension action exists; repeated-rejection/conduct policy engine absent; no training chapter. | Partial Admin control; training absent. |
| MB-TRAINING-32 | Chapter 12: service practical demos and scenario knowledge check. | No practical demos or chapter assessment. | Not implemented. |
| MB-TRAINING-33 | Post-video Partner App MCQ/Survey. | No quiz tables, UI or Edge Function. | Not implemented. |
| MB-TRAINING-34 | Quiz covers all critical work/safety areas. | No quiz or question bank. | Not implemented. |
| MB-TRAINING-35 | All required questions correct to pass; fail locks work; review chapter and retake. | No quiz/attempts/pass state. | Not implemented. |
| MB-TRAINING-36 | Passing unlocks Start Work and booking receive/accept. | partner_job_acceptance is ON; no training-pass field or DB guard blocks offer acceptance. | Non-compliant; must add a backend training eligibility guard before Partner launch. |
| MB-TRAINING-37 | Admin sees progress, completion, attempts, answers/results, pass status, timestamps and version. | No training records or Admin training view. | Not implemented. |
| MB-TRAINING-38 | Admin manages training versions/quizzes; critical-change recertification policy Pending. | No training Admin module/versioning; recertification Pending. | Not implemented; keep recertification policy Pending. |
| MB-TRAINING-39 | Whether Admin approval is required after training pass is Pending. | No post-training approval logic. | Pending; do not invent approval rule. |

**Critical gate:** Partner booking acceptance is currently enabled even though the mandatory training gate is absent. This is not Ready-to-Test and must be disabled before any real Partner activation, unless a reviewed backend training-pass guard is implemented. The KYC provider remains OFF; its current code contains an unapproved fixed document list and must not be enabled until KYC requirements are approved.


## Environment parity and role-footprint audit — 16 December 2026

### Build targets and current CI evidence
- PR #26 remains Open/Unmerged. Audited head: `311f820c60938d54724b5cfe7c774b0b4a935d61`; branch comparison: 348 commits ahead and 3 behind `main`.
- Five CI workflows passed for the audited commit. This is build/static/CI evidence only; it is not device E2E or production release evidence.
- The Android workflow explicitly rewrites the three app assets to isolated staging project `ikiwbynlobyyquiwwymp` for this branch. Production project remains `pmfsdxdtaeoahibvcqnx`. Never conflate the two environments.

### Staging app-to-function contract
- The three app source surfaces invoke 14 distinct Edge Functions. Staging currently has 8 active functions and lacks 9 invoked functions: `bootstrap-founder-admin`, `founder-admin-auth`, `taskbuddy-booking-completion-v2`, `taskbuddy-booking-dispatch`, `taskbuddy-booking-start-v2`, `taskbuddy-cashfree-payments`, `taskbuddy-kyc-rc-verify`, `taskbuddy-provision-app-role` and `taskbuddy-scanner-control`.
- Core blocked paths include Customer/Partner role provisioning, Founder/Admin login, booking start/completion OTP, Founder dispatch and Scanner Control. Cashfree and provider-KYC calls remain separately gated OFF.
- Staging `taskbuddy-phone-otp` supports Customer/Partner login purposes and staging `taskbuddy-create-app-account` matches branch source. Other staging functions (`department-admin-management`, `taskbuddy-partner-offers`) differ from branch source and require source/version reconciliation.
- Production has all 14 app-invoked function names, but its Auth function source differs from branch: production OTP code lacks Customer/Partner login-purpose handling and production account creation requires a password while branch source generates one server-side. Production rollout therefore requires function contract alignment after auth-policy resolution.

### Live feature-switch snapshot
- Staging: `partner_job_acceptance=true`, `partner_kyc_provider=false`, `maps_provider=true` while its description says provider credentials are not configured, `live_location_tracking=false`, `customer_website=true`, `partner_website=true`, `push_notifications=false`, Cashfree/Razorpay/UPI switches OFF, SAARTHI switches OFF, Partner Face Verification OFF.
- Production: `partner_job_acceptance=true`, `partner_kyc_provider=false`, `maps_provider=false`, `live_location_tracking=false`, `customer_website=true`, `partner_website=true`, `push_notifications=false`, payment gateways OFF, SAARTHI OFF, Partner Face Verification OFF.
- Public Customer/Partner website switches conflict with the approved no-public-websites scope. Do not infer that these flags prove a Pages deployment exists.
- Face Verification OFF and payment/SAARTHI switches OFF are consistent with the current gated-launch posture. Maps, KYC, live location and public website switches require reconciliation before their corresponding flows are presented as operational.

### Partner eligibility and matching
- Partner training, quiz and certificate tables/modules are absent. The Partner job-acceptance switch is ON and offer/dispatch/acceptance backend checks do not include a training-pass guard.
- Partner KYC provider is OFF in both environments. The current Admin activation UI allows manual activation without a verified KYC record when the provider is OFF; this does not satisfy the later confirmed mandatory Partner KYC rule. The UI's provider-ON branch also lists Aadhaar, PAN and Driving Licence as globally required, which must be reconciled with the approved service-specific document rules.
- Deployed dispatch inserts offers for all eligible Partners simultaneously. `booking_partner_offers.expires_at` defaults to three minutes in both environments, not the 10-second baseline.
- Pickup & Drop vehicle eligibility is correct in the live database: Cycle or Two-Wheeler only; cycle needs no RC; two-wheeler requires verified RC; three-/four-wheelers are excluded. Amendment AH supersedes the incorrect cycle-exclusion wording in AG.

### Customer, Partner, safety and finance footprint
- Customer mobile-change backend exists in staging, but the Customer profile UI does not invoke it. Customer mobile-number change remains incomplete.
- Staging has live-location tables and a participant-only location function, but the switch is OFF and there is no external share-token link or SOS/emergency-contact workflow. Dedicated Safety Center intake/evidence tables were not found.
- Wallet tables exist in staging but top-up/payment switches remain OFF. Rewards, referral, training, quiz, certificate, ratings and leaderboard tables/modules were not found in the audited public schema.
- In-app notifications are enabled; push notifications are disabled. SAARTHI remains optional and OFF. Payment gateways remain OFF.

### Admin, security and scanner
- Some Admin mutations update the target record and then write an audit/event record separately; an audit failure can occur after the business mutation has persisted. Atomic feature-control RPC exists but is not the pattern for every sensitive action.
- Production still has anon/authenticated TRUNCATE, REFERENCES and TRIGGER grants on 18 public tables. Staging has the privilege-revocation migration recorded and no such grants. No production grant change was made.
- Staging RLS-enabled/no-policy tables had no direct anon/authenticated/PUBLIC table grants in the inspected set. Seven public SECURITY DEFINER RPCs are executable by authenticated users but not anon; their internal role/ownership checks and negative tests remain part of security verification.
- Production `taskbuddy-scanner-control` is ACTIVE v8 and source-matches the branch, but hard-codes `rules-alignment-implementation`; it is absent from staging. GitHub token secret availability/permissions and durable control audit remain unverified.
- The private Founder/Admin website remains an approved fourth delivery surface, but Cloudflare Pages deployment and Access default-deny verification are not established by this audit.

### Readiness decision
**Ready-to-Test: NOT GRANTED.** Staging is the configured target for branch APKs, but its missing Edge Functions block core flows. Production Auth contracts also differ from branch. KYC/training gates, sequential matching, offer timeout, safety, audit atomicity, website switches and environment parity require correction and evidence. No code, database, RLS, Edge Function, merge, deployment or APK-release changes were performed in this audit batch.


## Historical Rule 197 status reconciliation — 16 December 2026
- User-approved constraint: Partner training content should be AI-first and must not depend on real Partners/people being available to produce it.
- Full revised Rule 197 wording (scripts, voice-over, avatars, practical visuals, bilingual content and independent validation) was proposed by the assistant; explicit user confirmation of the complete wording was not recovered.
- Rule 197 status is therefore **Unreconciled**, not Confirmed/Final. Preserve the AI-first direction without promoting unapproved implementation detail.
- Rule 186 remains separately Confirmed and governs genuine, necessary, work-related training questions tied to the specific chapter, service and approved rules.
- The exact historical Rule ID mapping remains part of the wider Rules 1–201 reconciliation gap. Rule 202 remains Proposed/Pending.


## Booking data and service workflow readiness — refreshed 24 December 2026
- Production: 1 active service area (Patna), 8 active service categories, 1 enabled area control, 2 enabled area-service control rows, but 0 Partner profiles, 0 Partner service-area mappings, 0 Partner service-category mappings and 0 bookings.
- All 8 production service categories are active but have `workflow_version=1` and empty `workflow_config={}`; no service-specific workflow is configured. The service workflow architecture is a foundation only, not completed service forms or Partner instructions.
- Production feature controls currently show `booking_requests=true`, `partner_matching=true`, `automatic_partner_dispatch=true` and `partner_job_acceptance=true`; global booking control is also ON. These switches do not establish actual Partner coverage or training readiness.
- PR #26 adds migration `20261224090000_enforce_booking_workflow_and_partner_coverage.sql`: future booking inserts fail closed when service workflow is empty or no verified, available Partner is mapped to the selected service/area and passes the service-specific vehicle, skill, RC/licence and Pet Care opt-in checks. It also preserves immutable workflow snapshots. Static regression tests were added. This migration is branch-only and has not been applied to Production.
- PR #26 adds migration `20261224091000_require_verified_partner_kyc_for_activation.sql` and updates the Founder Admin source/bundle: manual activation is blocked while the KYC provider is OFF; verified Aadhaar is required; PAN and Driving Licence are not universal activation requirements. This migration is branch-only and has not been applied to Production.
- Production still has no training table/gate and `partner_job_acceptance` is ON. PR #26 adds a branch-only server-side training completion table and database triggers that block offers/assignments without current passed training, quiz and certificate evidence; dispatch and Partner-offers functions also filter untrained Partners. The actual training content, chapter progress, practical demos, quiz/attempt UI, certificate issuance and Admin visibility remain unimplemented, so no completion record can currently be issued. Sequential 10-second matching is also not implemented; current production offer expiry is 3 minutes and dispatch is simultaneous. See GAP-020 and GAP-021.
- Payment readiness snapshot (24 December): Production deploys only Cashfree Payment Function v11, hardcoded to sandbox, with `cashfree_payments=false` and `razorpay_payments=false`. The function validates webhook HMAC and reconciles provider amount before marking paid, but production has no deployed Razorpay or payout function and no refund, wallet, payout or settlement tables. `taskbuddy_payment_orders` and `taskbuddy_finance_ledger` exist but have zero rows. PR #26 fixes the stale Cashfree return URL in branch only; Cashfree Secure ID is not integrated (current KYC function is APITxT-based and KYC switch is OFF). Do not activate or test real money until provider activation, webhook idempotency, amount/order binding, immutable ledger, refund and payout flows pass sandbox E2E. See GAP-012.
- Therefore Production is not booking-launch-ready. Keep real booking launch paused until service workflows, verified Partner coverage, KYC and training gates are completed. No Production switch, migration or Edge Function was changed in this audit.


### Booking gate enforcement detail
- Production `booking_requests=true` and `booking_control_settings.global_enabled=true`. Patna is active; Hospital Assistance is enabled for Patna. Customer `loadCustomerCatalogData`, the booking INSERT RLS policy and the database booking-control trigger check active category/area, global/area/service switches and daily limits, but do not require a verified/mapped Partner candidate before accepting a booking.
- Production currently has zero Partner profiles and zero Partner service-area/category mappings. Therefore the current production booking configuration is not aligned with the user's requirement to keep booking launch paused until adequate verified Partner coverage exists.
- Staging `global_enabled=false`, has zero active service areas/categories and zero Partner mappings; it cannot execute a booking E2E without approved staging fixtures.
- No live booking switch was changed.


### Partner Cash Credit Limit engine status
- Staging provisions the approved ₹1,500 initial Partner limit (150000 paise) when a Partner reaches verified onboarding and has enforcement/collection/refill controls plus a manual Admin limit RPC.
- No automatic Central Financial Engine recalculation/scoring function or schedule was found in staging or production. Production also lacks the matching cash-limit functions in the inspected inventory.
- The user's approved gradual-increase inputs are work volume/continuity/flow/workload, reliability, verified complaints/cancellations/no-shows, cash collections, dues/refills/outstanding and risk indicators. Numeric weights, thresholds, steps and review cadence remain Pending; do not invent them.
- No automatic limit increase is implemented or tested. Partner earnings must not be used to settle cash obligations and no cash payouts are authorized.


### Customer address schema parity
- Staging `customer_addresses` includes apartment/building, flat/house, floor, block/tower, street/road, landmark and additional-instructions columns; production does not have these additional columns.
- Customer profile UI currently captures only label, free-text address, postal code, city, state and landmark. The approved structured address fields are not fully wired to the UI.
- Multiple saved addresses are not a required launch dependency. GPS/search/map-pin remains gated on a verified Maps provider.
- Production/staging schema reconciliation and UI round-trip tests remain pending.


### Partner KYC profile synchronization
- Both environments store verified name, date of birth and address in `partner_identity_verifications`; manual KYC submissions store legal name, DOB and residential address.
- `partner_profiles` does not contain a legal-name or address source-of-truth field. The production KYC Edge Function records identity verification but does not synchronize those values into the Partner profile.
- Partner UI currently shows identity status/masked identifiers only; it does not auto-fill and lock verified legal name/DOB/address. Partner profile editor exposes display name/city/state separately.
- Mandatory KYC activation and profile synchronization are both incomplete. Do not treat an identity verification row as proof that the Partner profile has been correctly populated.


### Cross-app notification delivery status
- Customer, Partner and Founder/Admin apps have an in-app notification center using Supabase Realtime and a 30-second refresh poll.
- In-app notifications are enabled in both environments; push notifications are disabled in both.
- Background/killed-app push delivery, device-token lifecycle, retry/dead-letter handling and role-specific deep-link behavior remain unverified/not implemented. Do not claim full notification readiness based only on the in-app bell.


### SAARTHI multimodal readiness
- SAARTHI remains optional and is OFF in both environments. Production `saarthi-chat` returns 503 if the provider key is missing or Founder Admin has disabled the feature; staging has no `saarthi-chat` function.
- All three widgets support browser voice typing and read-aloud; this is not recorded-audio upload. Production function source accepts image/PDF attachments, but there is no verified audio-file transcription path.
- Do not make core app workflows dependent on SAARTHI. Multimodal readiness requires provider approval, staging parity, secure file quarantine and role-specific E2E.


### Booking participant UPDATE guard coverage
- Production and staging have enabled `BEFORE UPDATE` triggers that restrict Customer and Partner changes to approved quote/cancellation/status transitions; OTP, required-skill and workflow snapshot fields have additional guards.
- The broad authenticated column grants and RLS row policies still rely on these triggers. Static review found no explicit participant guard for booking `id`, `booking_number`, `created_at` or `service_form_data`; the workflow snapshot trigger protects only workflow version/config snapshot, not the service form payload.
- Treat these columns as a residual data-integrity risk until default-deny allowlists/column grants and negative REST tests prove that Customer/Partner cannot modify them. No write test was run.


### Partner DOB immutability verification
- Both production and staging grant authenticated Partners UPDATE on `partner_profiles.date_of_birth`.
- The Partner RLS policy is owner/role/feature scoped; the attached activation trigger does not compare or block `date_of_birth` changes.
- The Partner UI does not show a DOB edit control, but direct API protection is absent. KYC-verified DOB is therefore not server-side immutable.
- Revoke the column grant and enforce immutable KYC synchronization before marking the Partner identity rule implemented.


### Booking communication and exception workflow
- Booking-scoped Customer–Partner Work Chat is absent from the audited schema and app screens; current support-ticket messages are separate.
- Partner booking UI exposes normal status progression but no delay/cancel/no-show action. Customer cancellation is guarded to requested/matching/assigned stages with a reason; Admin dispatch remains simultaneous rather than sequential.
- Booking-scoped chat, Partner exception transitions, no-show evidence, deterministic reassignment and associated OTP/refund/audit behavior remain incomplete.


### Founder-only Partner action gate — re-audit
- Partner activation/suspension UI actions are restricted to `currentAdminRole === "admin"` (Founder/Super Admin). Department Admin invitation metadata sets `taskbuddy_role="department_admin"` and the Partners module grants `partners.read` only.
- The Partner profile RLS policy checks `taskbuddy_app_role() = 'admin'`; the app-role function returns `department_admin` for Department Admins, so the direct RLS path excludes them. No Department Admin approval bypass was confirmed.
- The actual remaining blockers are mandatory KYC bypass when provider is OFF (GAP-019), missing training gate (GAP-020), and non-atomic Admin mutation/audit writes (GAP-022).


### Supabase Auth and SECURITY DEFINER advisor review
- Production Security Advisor reports leaked-password protection disabled; this remains a configuration gap pending Auth policy reconciliation.
- Staging Security Advisor reports seven authenticated-executable SECURITY DEFINER RPCs for wallet/cash operations. Static review found internal role/permission/ownership checks in each function; the advisor warning alone does not establish an exploit. Keep negative role/ownership tests and audit verification required.
- RLS-enabled/no-policy tables are service-role/internal tables in the inspected set; no direct anon/authenticated/PUBLIC table grants were found for those tables. Preserve this least-privilege boundary.


### Booking OTP rule conformance and environment parity
- Production has active `taskbuddy-booking-start-v2` v5 and `taskbuddy-booking-completion-v2` v5. The branch Customer app invokes these functions for Customer OTP status/code and completion-code generation; the Partner app uses the same workflow for status and verification. Staging does not have either v2 function, and also lacks `taskbuddy-booking-dispatch`; therefore the branch APK target cannot complete booking OTP/dispatch E2E.
- The OTP database challenge table has no `expires_at` column; challenges remain usable until consumed/verified/booking terminal state, with a five-attempt limit. This matches the approved no-time-expiry rule.
- Service-stage logic: ordinary Home/service workflows use arrival + completion; Pickup & Drop uses pickup + delivery; Bike Ride uses one `ride_start` OTP and no separate completion OTP. Other Personal Tasks defaults to two-stage; a single-stage workflow can only be selected by the service-role snapshot path.
- OTP challenge RPCs are executable only by `service_role`, not `authenticated` or `anon`. The deployed v2 Edge Functions authenticate with `auth.getUser()`, bind Customer/Partner role and booking assignment to the authenticated user ID, then call the service-role RPCs. No direct client execution path was found.
- The Booking OTP CI workflow type-checks the functions; it does not replace staging deployment or Customer/Partner device E2E.


### Rule 199 Home Shifting implementation status
- Rule 199 is Final: Customer arranges/pays truck/tempo; AI assesses photos/video, item inventory/quantity/condition, floors, lift/stairs and distance; multiple Partners may be assigned; Customer approves scope/price changes; fixed workload payout; no hidden fees; no bike requirement.
- Current service workflow config is empty, booking schema has one `partner_user_id`, no multi-Partner assignment model was found, and SAARTHI/provider is OFF. Rule 199 is not implemented.

### Rule 195 Driving implementation status
- Rule 195 is Final: Customer supplies the vehicle; Partner supplies driving; approved time-based pricing includes hourly, half-day, full-day and approved extended-hour pricing.
- Partner driving-licence check exists in dispatch, but the Customer-owned vehicle form, licence-class matching and time-block pricing are not wired into the booking workflow.

### Service operating-boundary enforcement
- Government Office Assistance excludes bank-related work; Document/Form Assistance excludes legal advice; Hospital Assistance is non-medical; Cleaning is performed by TaskBuddy worker and Customer supplies materials/tools.
- Current service workflow configs are empty and free-text task descriptions are not guarded by these service-specific boundaries. Server-side enforcement and negative tests remain pending.


### Driving and Pet Care catalog wiring
- Neither production nor staging service catalog currently contains a `driving` slug, despite Rule 195 being Final and dispatch source having a driving-licence branch. The Customer-owned vehicle form, licence-class matching and approved time-block pricing are not wired.
- Partner `pet_care_opt_in` and a dispatch condition for `pet-care` exist, but no active `pet-care` catalog slug exists and all current categories have `requires_partner_opt_in=false`. The opt-in-only rule is therefore not connected to an active service.


### Customer profile phone/email change status
- Customer profile supports email change through Supabase email verification. Customer DOB and gender remain editable as approved.
- Customer profile has no phone-change UI. Staging has `taskbuddy-customer-mobile-change` v4; production does not have this Edge Function.
- The approved OTP-based phone-change workflow is therefore not available end-to-end; direct client phone mutation must remain blocked. The staging v4 function currently requires both old and new OTP challenges verified within 30 minutes. The user rule only states that phone change requires OTP; the dual-OTP requirement and 30-minute window are implementation details, not confirmed policy, and remain Pending.


### Historical Rule 198 ID mapping reconciliation
- Active-booking Customer–Partner live location sharing is a confirmed feature requirement: consent/notice, role-scoped visibility, route/distance/ETA and stop on completion/cancellation.
- A separate legacy Section P record also appears as Public Partner Search under Rule 198. The exact global ID mapping is not established by the accessible source snapshot.
- Keep Rule 198 Unreconciled at the global-ID level; preserve both candidate records and do not renumber, delete or merge them. Partner Duty-ON continuous Admin tracking remains Proposed.


### Live location and Safety Center environment parity
- Staging has `taskbuddy-booking-live-location` v3 ACTIVE and `booking_live_locations`/`booking_location_sessions` tables. Production has neither the function nor those tables.
- `live_location_tracking=false` in both environments. Customer, Partner and Founder/Admin app screens have no Safety Center, SOS or live-share controls.
- The staging function permits only the booking Customer and currently assigned Partner; there is no external share-token link. No SOS/emergency-contact tables or safety evidence intake workflow were found.
- Active-booking location sharing is a confirmed feature requirement, but the Rule 198 historical ID mapping remains Unreconciled. Do not enable tracking until consent, privacy, expiry/auto-stop and SOS routing are complete.


### Payment gateway activation and provider status
- `payment_gateway`, `razorpay_payments`, `customer_wallet_topups` and `partner_cash_refills` switches are OFF in both production and staging.
- `taskbuddy-razorpay-payments` v16 exists only in staging, is hard-coded to test mode there and checks the Razorpay feature switch before payment actions. No production Razorpay function was found.
- The user has not approved live Razorpay activation; PhonePe is the later preferred option and Cashfree was only under evaluation. No live payment gateway or paid activation is established. Keep all payment switches OFF until explicit provider and launch approval.


### Public website scope and feature-switch verification
- Approved delivery scope is three Android apps plus one private Founder/Admin website; no public Customer or Partner website.
- Both production and staging currently have `customer_website=true` and `partner_website=true` in `taskbuddy_feature_controls`, while `admin_website=true`. Actual public Pages deployment was not independently verified.
- Do not deploy or expose Customer/Partner websites. Reconcile these feature switches to the approved scope; keep the Admin website behind Cloudflare Access default-deny.


### Customer profile email-change deep-link status
- Signup/resend verification uses `taskbuddy://auth/callback` for the native app. Profile email-change currently hardcodes `window.location.origin + window.location.pathname` and does not use the native redirect resolver.
- Align both flows so native email changes return to the app and show verification success only after Auth confirms the email change.




### Supabase environment parity and latest CI verification — 16 December 2026
- Read-only public schema inventory: production 49 tables; staging 70 tables. Staging-only set: customer_account_deletion_requests; taskbuddy_payment_webhook_events; taskbuddy_finance_documents; taskbuddy_finance_document_lines; taskbuddy_finance_transactions; taskbuddy_finance_journal_entries; taskbuddy_finance_journal_lines; taskbuddy_finance_refunds; taskbuddy_partner_payouts; taskbuddy_gateway_settlements; taskbuddy_finance_alerts; taskbuddy_payment_qr_sessions; taskbuddy_cash_collections; taskbuddy_partner_cash_obligations; taskbuddy_partner_cash_settlements; taskbuddy_partner_cash_limits; taskbuddy_partner_cash_refills; taskbuddy_customer_wallet_accounts; taskbuddy_customer_wallet_ledger; booking_location_sessions; booking_live_locations. No production-only public tables appeared in this comparison. Production lists 20 Edge Functions and staging lists 8. Applied migration history lists 95 production entries and 119 staging entries; migration name/version differences are not conclusive because some equivalent migrations use different names or version prefixes. Exact SQL/source hashes, schema effects, function slugs/versions/source hashes/JWT settings require reconciliation. See GAP-058.
- Production Security Advisor: leaked-password protection disabled (WARN); eight RLS-enabled tables without policies have no direct anon/authenticated/PUBLIC grants in the observed catalog, pending verification of intended service-role-only access; performance findings include 26 unindexed FKs, 31 unused indexes and 15 multiple-permissive-policy groups. See GAP-059 and Quality Gates snapshot. These findings are not permission to make blanket changes.
- PR #26 commit dadeba7569c79b903e4eefd37952e58ba8c941ef: extended quality gates, public-table privilege validation and booking OTP validation passed; Android APK and Security Checks workflows were cancelled. See GAP-060. No current-commit APK release evidence exists.


### App-to-backend parity and authentication baseline — 16 December 2026
- The Android build workflow explicitly configures staging project `ikiwbynlobyyquiwwymp`. Customer, Partner and Founder/Admin source invokes 14 Edge Function slugs; 9 are absent from staging, including seven core role provisioning, booking, Founder/Admin and scanner functions. See GAP-061. Cashfree and provider-RC KYC remain gated OFF.
- Production has 20 functions and staging 8; production-only 15, staging-only 3, shared 5. Of the shared slugs, staging source differs from branch for `taskbuddy-phone-otp`, `taskbuddy-partner-offers`, `department-admin-management` and `taskbuddy-ota-update`; `taskbuddy-create-app-account` matches branch. Exact versions/source/JWT/dependency review is required.
- Initial PR #26 source had OTP-only login and generated internal passwords; correction commits now restore user-chosen signup passwords and email/mobile + password login in both Customer and Partner source/bundled HTML. Signup remains app-bound OTP verified before permanent profile creation. The OTP Edge Function no longer exposes login actions or password rotation. GAP-062 remains open pending current-commit CI, syntax/static tests and real Auth/session E2E; no production Auth setting or deployed function was changed.


### Founder/Admin login abuse-control traceability — 16 December 2026
- Production `founder-admin-auth` v14 uses a public unauthenticated login action with internal password verification; before password sign-in it performs a service-role `auth.admin.listUsers` lookup. No function-level rate-limit/lockout call is visible. Upstream Auth/platform protections need verification; the privileged lookup remains an abuse-control gap. See GAP-063. No live function change was made.


### Branch APK staging function compatibility — 16 December 2026
- Branch Android builds are documented to target staging project `ikiwbynlobyyquiwwymp`. Seven core function names invoked by the primary app source files are absent from staging but present in production: taskbuddy-provision-app-role; taskbuddy-booking-start-v2; taskbuddy-booking-completion-v2; taskbuddy-booking-dispatch; bootstrap-founder-admin; founder-admin-auth; taskbuddy-scanner-control. Two additional invoked functions, taskbuddy-cashfree-payments and taskbuddy-kyc-rc-verify, are provider-gated and should remain OFF pending separate approval. See GAP-061.
- Function inventory presence does not prove source parity or correct secrets/JWT settings. No functions deployed; staging deployment plan requires explicit approval and schema compatibility review.


### Authentication baseline correction — 24 December 2026
- PR #26 branch correction restores password fields on Customer and Partner signup, enforces 12–128 character password validation in the UI and account Edge Function, and submits the user-chosen password to server-side Auth creation/update only after app-bound signup OTP validation.
- Customer and Partner login use Supabase `signInWithPassword` with registered email or mobile + password. Google login remains absent. OTP login actions and temporary-password rotation were removed from the public phone OTP handler; OTP purpose constraints are signup-only.
- Source and bundled HTML copies were synchronized. This is a branch-level source correction only. Current CI and live Auth/session E2E must pass before merge/deploy; existing production accounts and Auth settings were not changed.


### Rule 1–2 source reconciliation — 24 December 2026
- The 14 December PDF explicitly requires verified mobile OTP + name + DOB + user-entered password before permanent Customer account creation, and Email + Password with mobile OTP as the primary login/signup method. It explicitly excludes Google sign-in.
- No later owner-approved passwordless amendment was found in the verified current source context. The earlier OTP-only branch implementation was a regression, not a rule change. PR #26 branch now restores password signup/login; production remains unchanged until verification and release approval.


## Rule-by-rule completion snapshot — 24 December 2026
- The 12-page consolidated baseline contains 268 numbered clauses across Customer, Rewards, Payments, Support, Cancellation, Matching, OTP/Safety, Partner Incentives, Admin, Conduct, Pending Decisions, Governance and Partner Training. The source PDF also contains a 2-page Rule 198 live-location addendum.
- Current traceability status labels across the 268 clauses: 11 marked implemented/compliant (some still require E2E), 68 partial/incomplete, 118 not implemented/non-compliant, 60 pending/do-not-implement, and 11 other policy/clarification states. These are documentation status labels, not a production release certificate.
- PR #26 code corrections completed in branch: Customer/Partner password signup/login restored; obsolete OTP login/password rotation removed; Customer/Partner and Founder Admin bundled assets synchronized; TaskBuddy Doctor and regression tests aligned; booking creation now has a branch-only fail-closed guard for empty service workflows and missing verified Partner coverage; Partner activation now has a branch-only fail-closed KYC guard and no longer universally requires PAN/Driving Licence.
- Latest successful code-quality evidence on the corrected code commit: Extended Quality Gates, PostgreSQL privilege regression, booking OTP TypeScript validation, repository Doctor, migration/import/asset scanner and npm dependency audit passed. Android Customer APK build was still in progress at the last observation; Partner and Founder APK jobs were cancelled in that run; CodeQL was still running. Re-check the latest head SHA before merge.
- Production has not received these branch migrations or code changes. Production still has 8 active services with empty workflow configurations, zero Partner profiles/mappings, booking controls ON, Partner job acceptance ON and KYC provider OFF. Production is not launch-ready.
- Remaining critical rule groups include the Partner training content/progress/practical/quiz/certificate UI and Admin workflow (MB-TRAINING; server-side fail-closed gate foundation now added in branch), sequential 10-second Partner offers and fairness (MB-MATCH/MB-CONDUCT), payment gateway + ledger/refund/payout end-to-end (MB-PAY), booking OTP stage sequencing, cancellation/reassignment/work chat, Safety Center/SOS, and Admin atomic audit. Pending values remain unimplemented.
