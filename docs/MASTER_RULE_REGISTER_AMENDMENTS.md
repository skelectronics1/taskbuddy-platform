# TaskBuddy Master Rule Register — Approved Amendments & Reconciliation Log

**Register baseline:** `TaskBuddy_Master_Rule_Register_Complete.pdf`  
**Baseline date:** 14 December 2026  
**Amendment log version:** 1.0  
**Purpose:** Append-only record of later confirmed decisions and implementation reconciliation. This document supplements the baseline; it does not silently rewrite historical rules.

## Status vocabulary

- **Confirmed amendment:** The user explicitly approved a later decision that changes or clarifies baseline wording.
- **Implemented in branch:** Code or migration exists on `rules-alignment-implementation`; not necessarily deployed.
- **Database applied:** Migration has been applied to the live Supabase project.
- **Verification pending:** Requires end-to-end or regression testing.
- **Pending decision:** Must not be guessed or implemented as policy.

## A. Customer Profile, Signup, Address & Booking History

| Baseline reference | Baseline requirement | Confirmed amendment / reconciliation | Implementation status |
|---|---|---|---|
| Registration & Account Creation Rule 1 | Signup requires verified mobile OTP, name, DOB and password before permanent account creation. | **Passwordless amendment:** Customer account creation requires verified mobile OTP and required profile details; no user-entered password or confirm-password field. Any credential required internally by Supabase is generated and managed server-side and is never a user login method. | Customer UI + account Edge Function changed in branch. OTP flow end-to-end pending. |
| Registration & Account Creation Rule 2 | Email + Password and Mobile OTP login/signup; no Google sign-in. | **Passwordless OTP-only amendment:** Customer login is mobile number + OTP only. No password login and no Google sign-in. | UI + Edge Function changed in branch; E2E pending. |
| Registration & Account Creation Rule 3 | Email verification may remain pending while Dashboard access is granted; deep-link should show success. | Retain non-blocking email verification. Email verification status and change-email flow are provided; deep-link success behavior still needs testing. | Profile code in branch; integration test pending. |
| Registration & Account Creation Rule 4 | Customer KYC is not mandatory. | No change. | Existing rule retained. |
| Customer Profile & Settings Rule 1 (baseline page 1, overall section numbering) | Gender required at signup/profile. | Retain required gender values: male, female, other, prefer not to say. | Customer UI + nullable legacy-compatible DB column applied. New signup requires gender. |
| Customer Profile & Settings Rule 2 | New email must be verified; old verified email remains primary until then. | No policy change. | Email-change UI added; Supabase Auth confirmation behavior pending test. |
| Customer Profile & Settings Rule 3 | Mobile number change requires OTP; old verified number remains primary until new number is verified. | No policy change. | Not yet confirmed implemented; audit and implement separately. |

## B. Partner Signup, Login, Eligibility & Verification

| Baseline reference | Baseline requirement | Confirmed amendment / reconciliation | Implementation status |
|---|---|---|---|
| Partner Eligibility Rule 1 | Pickup & Drop requires a bike/two-wheeler. | Clarified: cycle or two-wheeler accepted for this service; a two-wheeler requires verified RC. | Booking acceptance DB check applied; dispatch/UI regression pending. |
| Partner Eligibility Rule 2 | Home Shifting does not require bike ownership. | Explicitly preserve this exception; do not inherit Pickup & Drop vehicle restriction. | DB acceptance check does not impose bike requirement. |
| Partner Eligibility Rule 3 | Other services have their own requirements; do not impose universal bike rule. | Partner selects active services and service areas. Eligibility is service-specific. Pet Care requires explicit opt-in. Driving requires verified, valid Driving Licence; matching the Customer-owned vehicle remains dependent on future service-specific Customer vehicle data. | Selected service/area, Pet opt-in, and Driving Licence acceptance checks applied; full E2E pending. |
| Partner Eligibility Rule 4 | KYC/documents were pending; do not invent requirements. | **Confirmed later clarification:** Aadhaar is used only for address verification through OTP/face authentication. Do not require PAN or Driving Licence globally for every Partner. RC/DL/document checks apply only where the selected service requires them. | Activation guard aligned in live DB; provider/address verification E2E pending. |
| Partner Signup/Login (additional rule; baseline did not specify OTP-only login) | No complete passwordless Partner login rule in baseline. | Partner signup and subsequent login use mobile OTP. No password-based Partner login. Email verification alone must not block Partner Dashboard access. | Partner UI + OTP Edge Function changed in branch; E2E pending. |

## C. Partner Training, Assessment & Certificate Amendments

References below attach to **Partner Eligibility, A–Z Training Video, Practical Demos & Quiz**, baseline page 8–9.

| Baseline reference | Confirmed amendment / clarification | Implementation status |
|---|---|---|
| Training Gate & Delivery Rule 9 | Training videos and quizzes are produced/published only after final rules and user approval. Actual videos will be supplied/uploaded later; do not fabricate training content. | No training video content has been created. |
| Training Chapters Rules 21–32 | Retain the 12 approved chapters and their existing scope. | Training system not implemented yet. |
| Training video playback (new sub-rule under Training Gate & Delivery) | Only Pause and Play/Resume controls. No Skip, Seek, Fast-forward, rewind or playback-speed control that lets a Partner bypass content. | Not implemented yet. |
| Training progress (amendment to Training Gate & Delivery Rule 8) | Save chapter-wise progress and completion. | Not implemented yet. |
| Quiz/Pass Rules 33–38 | Chapter-wise assessment; all required answers must be correct (100%); unlimited retakes. No Easy/Medium/Hard tiers. Questions must be genuine, necessary and directly tied to that chapter, applicable service and approved rules. Realistic scenario questions only when needed. | Not implemented yet. |
| Question quality (new sub-rule under Quiz/Pass) | Independently validate question accuracy, ambiguity, answer correctness and multiple-correct-option issues. Tag each question with Rule ID, Chapter and Service. | Not implemented yet. |
| Training Pass Rule 36 | Training Pass is a gate before Partner can receive/accept bookings. | Not implemented yet; additional Admin approval after pass remains pending per baseline Rule 39. |
| Certificate (new sub-rule under Training/Certificate) | No routine certificate expiry. QR verification must reflect current operational status (e.g. suspended/deactivated), while historical certificate records remain preserved. Public QR exposes only privacy-safe qualification/status, not full address, mobile or KYC. | Not implemented yet. |

## D. Partner Conduct & Repeated Rejection

References: **Partner Conduct, Common Mistakes, Suspension & Deactivation**, baseline page 10.

| Baseline reference | Confirmed amendment / clarification | Implementation status |
|---|---|---|
| Repeated Rejection Escalation Rules 10–15 | Repeated booking-offer rejection may lead to temporary suspension to protect fair opportunity for other eligible Partners. Legitimate declines (busy/unavailable, wrong service eligibility, unsafe conditions) are excluded. No-response is recorded separately from explicit rejection. | Existing matching/offer enforcement requires further audit; no new thresholds or durations invented. |
| Escalation after temporary suspension | Progressive escalation beyond the confirmed temporary suspension remains subject to the baseline's pending policy details and must not be guessed. | Pending exact thresholds, durations, evidence and appeal rules. |

## E. Service Workflow Architecture — Technical Amendment

**Architecture & Launch Rule 21** requires a central Supabase backend and prohibits unnecessary database/RLS recreation. A versioned service-workflow configuration foundation has been added:

- Each service category can hold a JSON workflow configuration and workflow version.
- New bookings snapshot the active configuration/version at creation.
- Snapshot fields are protected against later edits, preserving the workflow that applied when the booking was created.
- Updating a service workflow increments its version.
- This is only an extensible technical foundation. It does **not** decide the detailed workflow of any deferred service and does not activate new services.

**Implementation:** migrations applied to the live Supabase project and migration files are in the implementation branch. Regression tests pending.

## F. OTP Backend Correction Found During Reconciliation

The first OTP-only implementation added `customer_login` and `partner_login` as allowed challenge purposes, but the database function `create_taskbuddy_phone_otp_challenge` still accepted only signup purposes. This mismatch could block login OTP challenge creation.

**Correction:** migration `allow_app_bound_login_otp_challenges` updates the function to accept the four valid purposes while enforcing strict app/purpose binding:
- customer app: customer_signup or customer_login
- partner app: partner_signup or partner_login

The function remains server-role-only (service_role EXECUTE; anon/authenticated denied). Live migration applied. Transactional validation was run without retaining test challenge rows. Full SMS-provider and session E2E tests remain pending.

## G. Register Governance & Open Items

1. This log supplements the baseline PDF; it does not silently renumber or overwrite its rules.
2. Where the baseline uses section-local numbering, references must include section name + rule number.
3. No detailed service workflows are to be finalized in this reconciliation phase.
4. Rule 202 remains proposed/pending unless separately approved.
5. Do not merge the implementation PR or deploy Apps/Edge Functions without completed regression checks and explicit deployment approval.
6. The next reconciliation pass must continue through Booking, Matching, Payments, Wallet, Refunds, Rewards, Safety, Support, Admin/RBAC, Audit and Launch controls.
7. Any pending threshold, fee, timing, penalty, eligibility document or financial parameter must remain pending until explicitly decided.
