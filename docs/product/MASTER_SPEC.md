# TaskBuddy — Product Foundation Specification

**Product tagline:** Everyday help. Trusted local partners.  
**Status:** Foundation draft — approved decisions are recorded below; unresolved historical rules must be recovered and verified before implementation.  
**Last updated:** 2026-12-09

## 1. Product direction

TaskBuddy is a local-services platform connecting Customers with eligible, verified Partners. It is being rebuilt from scratch as three distinct Android-first responsive web applications/PWAs:

1. Customer App
2. Partner App
3. Founder/Admin App

The apps have separate navigation, information architecture, visual identity and role-specific workflows. Shared domain rules and backend contracts may be reused; app experiences must not be collapsed into one generic portal.

## 2. Rebuild boundary

- Create a new, independent Supabase project, schema, authentication configuration, storage, Edge Functions, policies and notification infrastructure.
- Do not reuse or connect the previous Apper backend, database, tables, policies, auth, storage or deployment.
- Do not connect TaskBuddy to MAHADEV/DRAGON USDT or VALMO in any way.
- Keep the previous Apper project intact unless the owner explicitly authorizes a separate change.
- Never commit credentials, service-role keys, private keys, access tokens or production secrets.

## 3. User roles and applications

### Customer
Discover available services; manage profile and addresses; create and manage bookings; review price breakdown and scope; track booking progress; communicate through supported channels; access bills, history, support and feedback.

### Partner
Complete onboarding and verification; declare skills and service areas; manage availability; receive only eligible requests; accept/reject according to the approved workflow; perform work; update booking status with required evidence; view earnings, payouts, support and feedback.

### Founder/Admin
Manage platform configuration, categories, areas, Customers, Partners, verification, bookings, disputes, support, pricing governance, payments, payouts, reports, safety and audit records. AI may assist with triage, summaries and recommendations, but high-impact decisions require authorized human approval.

There is no assumption that staff departments are active at launch. Founder is the initial operational authority; staff roles and departments remain governed by their own approval/status.

## 4. Confirmed service categories

The previously recorded category set includes:

- Home Services
- Hospital Assistance
- Government Office Assistance / Official Work
- Document & Form Assistance
- Office & Business Assistance
- Pickup & Drop
- Senior Citizen Assistance
- Other Personal Tasks

Category activation is controlled by launch readiness and the authoritative rule register. A category being listed does not by itself mean it is active in every area.

## 5. Universal restrictions and safety boundaries

- All bank-related work/services are prohibited.
- Illegal activity, bribery, unauthorized access to private data/property, dangerous or restricted goods, medical treatment by unqualified persons, and unlicensed legal/financial work are prohibited.
- Hospital assistance is assistance/support, not diagnosis, medical treatment or representation as a licensed clinician.
- Customer provides cleaning materials, tools and consumables for cleaning tasks unless an approved category-specific rule says otherwise.
- Never expose a Customer's sensitive information to an unrelated Partner or another Customer.
- Escalate safety incidents and suspected unlawful requests; preserve relevant audit evidence.

## 6. Pricing and scope principles

- Do not apply hourly pricing universally.
- Hourly pricing is limited to Driving, Pet Care and genuinely time-based services where approved.
- Home Shifting, Cleaning and workload-based home services use fixed/scope-based pricing rather than an automatic hourly model.
- Show the Customer a clear price breakdown and the basis for the estimate before confirmation.
- Changes to approved scope or price require Customer approval; no silent substitutions or hidden fees.
- Any AI-generated price is an estimate/recommendation under approved pricing rules, not an unchecked authority to charge.

## 7. Confirmed service-specific decisions

### Pickup & Drop
Launch scope is Cycle/Two-Wheeler only. Three- and four-wheeler delivery is not part of the approved launch scope.

### Pet Care
Partner participation is opt-in; only eligible opted-in Partners should receive applicable requests.

### Home Shifting
Customer arranges and pays for the truck/tempo. Estimate/pricing may consider items, weight, floors, lift/stairs, distance, effort, time, difficulty and required Partner count. Multiple Partners may be required. Unloading, room placement and arrangement may be included in the approved scope. Partners verify items; scope/price changes require Customer approval. Payout is based on the approved workload; no hidden fees.

### Driving
Customer-owned vehicle only. The Customer selects a Two-Wheeler or Four-Wheeler driver. Only a Partner with a valid, verified licence for the matching vehicle category may receive that request. The Partner supplies driving service; the Customer supplies the vehicle.

### Partner request notifications
A Partner booking/request notification must prominently show the exact service category.

## 8. Booking history and feedback

- Customer booking search/filter includes Booking ID and Partner name search; date and service-category filters; separate Pending, Completed and Cancelled lists; and access to past booking details, bill and available photos.
- Customer & Partner App Feedback is for technical/usability problems (bugs, errors, broken screens, confusing app behaviour). AI can categorize and group recurring reports and show the Founder affected feature, frequency and impact. Founder prioritizes fixes. Reporter can see status and resolution. Service-quality feedback remains a separate workflow.

## 8.1 Customer location selection and permission onboarding

**Owner-approved product decision (2026-12-10):**

- In the Customer booking flow, the Customer can request a one-time current-device location or choose the service location by moving/selecting a pin on Google Maps.
- The selected pin's coordinates and resolved address are shown for Customer review; the address remains editable before the request is reviewed.
- A location used to prepare a booking is not continuous/background tracking. Any live location sharing with a Partner during an active booking requires a separately approved workflow, clear purpose, explicit Customer consent and visible sharing controls.
- On first app open, show a short permission/privacy introduction explaining Location, Photos/Camera and Notifications.
- Request operating-system/browser permissions only at the point the Customer invokes the relevant feature: location when they tap current location; photo/camera access when an attachment/capture feature is used; notifications only after the Customer opts into booking alerts.
- Do not request Contacts, Microphone or background-location access for the current Customer booking flow.
- A denied permission must not block manual address entry or other unrelated app functions.
- Google Maps browser API key must be restricted to TaskBuddy web origins and only the required Maps JavaScript and Geocoding APIs. Never commit a server-side or unrestricted credential.

**Implementation status:** Permission introduction and booking-form GPS/map-picker controls are present in the Customer frontend. Actual embedded Google Map and reverse geocoding remain pending a restricted Google Maps browser API key and configuration; end-to-end Android permission testing is also pending. Do not describe this feature as live/deployed until tested on the Customer PWA.

## 9. Launch strategy and readiness

Do not expand the service catalogue or activate unapproved ideas while the launch set is being prepared. Prioritize activating, testing and preparing already-finalized launch services. Public launch depends on sufficient verified Partner coverage in selected categories and launch areas.

Partner readiness must include:
- identity and eligibility verification;
- skills and required licences/certifications where relevant;
- vehicle/equipment readiness where relevant;
- availability and service-area coverage;
- backup capacity for operational resilience.

Do not publicly activate a service/area merely because the UI or database supports it.

## 10. AI governance

AI can assist with classification, routing suggestions, summaries, anomaly detection and operational insights. It must not autonomously make high-impact decisions such as final Partner rejection, safety determinations, disputes, refunds, payout holds, account suspension, or policy exceptions. Such actions require a clearly authorized human decision and an auditable record.

## 11. Status discipline

Every product rule and feature must have exactly one explicit status:
- **Final** — approved and may be implemented subject to dependencies and safety review.
- **Pending** — not approved; do not activate or silently implement as final.
- **Future** — intentionally deferred/inactive; do not expose as a live launch feature.

Historical reference: Rules 197–198 are Pending; Rule 201 (Furniture Assembly/Installation) is Future/inactive. Utility bill payment was explicitly removed from TaskBuddy scope by owner instruction on 2026-12-09; do not design, implement, market or activate it unless the owner explicitly reverses this decision. The full text and statuses of all other historical rules must be recovered from prior source records before they are represented as verified.

## 12. Acceptance principle

A feature is not complete merely because a screen exists. Completion requires:
1. approved rule and status;
2. documented user flow and edge cases;
3. server-side authorization and validation;
4. database constraints/RLS where applicable;
5. auditability for consequential actions;
6. automated tests and manual Android-device testing;
7. error, loading, empty and offline/poor-network states;
8. privacy and safety review;
9. verified deployment configuration.
