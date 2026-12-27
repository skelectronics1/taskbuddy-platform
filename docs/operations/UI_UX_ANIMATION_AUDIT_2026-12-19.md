# TaskBuddy UI, Navigation & Animation Audit — 2026-12-19

## Audit scope and evidence

This is a source-code audit of the original integration candidate branch:
- Branch: `integration/original-release-candidate-20261219`
- PR: #53
- Customer: `apps/customer/index.html`
- Partner: `apps/partner/index.html`
- Founder/Admin shell: `apps/founder/index.html`
- Founder/Admin behavior: `apps/founder/admin.js`
- Customer architecture contract: `apps/customer/ARCHITECTURE.md`
- Shared onboarding: `apps/shared/onboarding-ui.js`

The supplied external screen recording was not available as inspectable video frames in this audit session. Consequently, this report does not claim frame-by-frame comparison against the reference recording. No runtime browser/device visual test was performed as part of this source inspection.

## Executive assessment

The candidate already contains meaningful UI foundations: responsive shells, role-specific navigation, back/history handling, permission explainers, a Customer map picker, a Partner location card, reduced-motion CSS, splash transitions, and selected depth/micro-interaction effects.

It is not yet justified to label the UI/animation scope complete or Rapido-equivalent. The Customer home is service-discovery-first with a location panel and map-picker entry point, rather than a map-dominant live home. Partner has a six-destination bottom navigation and a location card, but this source audit does not establish a production live map, live route/ETA, or full tracking experience. The visual depth is mostly CSS gradients, shadows, subtle perspective transforms and small keyframe effects—not a complete 3D interaction system.

## Screen-by-screen source findings

### Customer Android + Website (shared Customer entry source)

**Home / discovery**
- The dashboard contains a service-location panel, GPS action, map-picker action, manual address entry, service hero, service search and service grid.
- The main composition is discovery/service-first. The location panel is not a full-screen map canvas and does not provide a persistent map with pickup/drop search overlays.
- Service availability is described as area-dependent; the active catalogue remains backend-controlled.

**Map / location**
- A full-screen native map-picker container and map host (`#customerGoogleMap`) exist, with safe-area-aware header/footer styling.
- Map selection is opened from an explicit user action; the home view also exposes manual address entry.
- The presence of the map host does not by itself prove Places autocomplete quality, map-key configuration, marker behavior, reverse geocoding, route drawing, ETA accuracy, or browser/native parity. These require runtime tests with valid keys and location permissions.
- The source architecture explicitly says nearest-Partner ranking and fair offer rotation are not implemented yet. Do not present nearest-Partner dispatch as complete.

**Booking**
- The source includes a multi-step booking draft/review presentation and booking status flows.
- UI presence is not evidence of end-to-end authenticated Customer-to-Partner booking completion. Run role-authenticated E2E tests before release.

**Bottom navigation / profile / help**
- Customer has four primary destinations: Home, Bookings, Support and Profile.
- Navigation updates active state, pushes history state, listens to popstate, and exposes a back handler that returns to Home or closes the booking draft.
- The profile is switched as a screen within the shared dashboard; a complete folder-like profile experience must be checked screen-by-screen for every requested subsection and file-style grouping.

**Motion / responsive behavior**
- Source includes splash fade, floating/pulsing background elements, button feedback, service-card hover depth, screen-entry transitions, bottom-navigation entrance and reduced-motion overrides.
- These are useful lightweight effects, but mostly 2D CSS motion with subtle perspective. No source evidence here establishes rich 3D scenes, gesture-driven map transitions or frame-rate performance on physical devices.

### Partner Android

**Home / work**
- The Partner workspace has distinct screen groups for Home, Job Requests, Bookings, Earnings, Profile and Support.
- Screen activation hides unrelated cards, changes the route title, updates selected navigation state and scrolls to the active content.

**Location / map**
- A Partner location card and route-progress visual nodes are present.
- The route nodes are CSS-rendered progress decoration. They must not be mistaken for a real map, live GPS position, route polyline or ETA.
- Real map rendering, permission lifecycle, background/foreground behavior, consent, route/ETA and booking-scoped tracking remain runtime acceptance items.

**Navigation / motion**
- Six bottom-navigation destinations are rendered. Validate label fit, touch target size, accessibility and safe-area spacing on narrow Android screens.
- History/popstate and a screen back handler exist.
- CSS includes route-node pulse, card depth, button feedback, screen polish and reduced-motion behavior. Physical-device checks remain necessary.

**Partner profile / KYC**
- Profile, identity, skill and vehicle-related UI elements exist in the source.
- Validate the actual APITxT/DigiLocker availability, consent, review state, and disabled/manual-upload states separately; UI copy is not proof that the external verification integration is live.

### Founder / Admin private interface

**Login**
- Source provides Founder/Admin-only login, User ID/email recovery paths, password reset and a private workspace.
- Verify actual access controls and private Cloudflare Access behavior separately; UI labels alone do not prove route privacy.

**Navigation / modules**
- Admin navigation is grouped into folders such as data management, app/system controls, operations, security/verification and finance.
- The module search, sticky navigation tools, responsive grids and horizontally scrollable data tables support dense administration workflows.
- The Admin workspace is not shown to have a role bottom-navigation pattern; this is appropriate for a private control center if mobile navigation remains usable.

**Data refresh / back behavior**
- Admin live refresh attempts to preserve current form values, selection, details expansion, scroll and focus while refreshing the active module.
- Admin history stack and back handling are present in the source.
- Test each module's unsaved-form preservation and action confirmation on device; source-level preservation logic can still fail for dynamically replaced controls or module-specific state.

**Motion**
- Admin has a floating orbit splash, fade transition and limited depth effects. Reduced-motion overrides exist.
- Do not describe the Admin workspace as fully 3D based on the splash treatment.

## Prioritized gaps and required completion work

### P0 — Map-first experience and real map verification
1. Define the Customer Home map-first composition: embedded map as the primary canvas, pickup/current-location search field, destination search, saved/recent places, and clear manual-address fallback.
2. Keep map interactions inside TaskBuddy; no external Maps app/browser handoff.
3. Validate Web Places autocomplete and native Android map picker separately while preserving the shared Customer business logic.
4. Test pin drag/selection, reverse-geocoded address, map-key failure fallback, permission denial, GPS unavailable, slow network and small-screen layout.
5. Partner map must distinguish a decorative route-progress component from a real map. Implement/verify real map, partner position, booking route and ETA only when backed by authorized live data and consent.
6. Keep Rule 198 live tracking booking-scoped, consent-based and automatically stopped on completion. Do not enable background location by default.

### P1 — Role screen completeness and navigation
1. Produce a screen inventory for every Customer, Partner and Admin module and verify each destination has a real screen, working actions, loading/empty/error/success states and a back path.
2. Check Customer Profile as separate, readable sections/folders; verify all profile, address, history, payment, safety and support actions.
3. Check Partner job lifecycle, availability, service coverage, earnings, profile/KYC and support.
4. Check Admin folder navigation, module search, approval/audit flows, sticky action areas and unsaved-form preservation.
5. Verify Android system Back, in-app Back, browser history, swipe/back gestures where supported, minimize/resume, keyboard visibility and safe areas.

### P1 — Motion and visual system
1. Define a consistent motion token set (duration, easing, distance, reduced-motion fallback) and use it across all three roles.
2. Add transitions only where they clarify state changes: screen enter/exit, drawers, sheets, confirmation dialogs, loading/success/error and booking lifecycle.
3. Use depth/3D selectively for cards, hero and map overlays; avoid heavy continuous animation that harms low-end Android performance.
4. Confirm no clipped text, horizontal overflow, overlapping fixed navigation, keyboard obstruction or low-contrast controls at 320/360/390/430 dp widths.
5. Honor `prefers-reduced-motion` and native accessibility settings.

### P2 — Maintainability and regression protection
1. Customer and Partner entry files are large monolithic HTML files (Customer approximately 143 KB; Partner approximately 124 KB in this branch). Move new UI into owned modules/styles incrementally; do not add another appended CSS/JS patch layer.
2. Customer architecture documentation already says feature logic belongs in modules and the root/`www` entrypoints must remain in parity. Enforce this in changes.
3. Add automated navigation tests for every tab, back action, route state and permission state.
4. Add visual regression snapshots for key screen sizes and role states.
5. Keep Customer Website and Customer Android on the same canonical Customer source and shared regression suite.

## Acceptance matrix (must pass before calling UI/UX complete)

| Area | Required evidence |
|---|---|
| Customer Home | Embedded map-first layout, search-first pickup/destination, manual fallback, no external handoff |
| Customer Map | Places, pin, reverse geocode, permission-denied and missing-key fallback verified on Website and Android |
| Customer Booking | Authenticated end-to-end booking state transitions; no fake/demo success |
| Customer Profile | Every profile subsection opens, saves, validates and returns correctly |
| Partner Map | Real authorized location/map/route/ETA evidence; no decorative route mistaken for live tracking |
| Partner Work | Offer, accept/reject, booking stages, OTP and completion states tested end-to-end |
| Partner Profile/KYC | Consent, upload/verification availability, review states and errors tested |
| Admin | Private access verified; all modules, approvals, audit and refresh preservation tested |
| Navigation | In-app Back, Android system Back, browser history, resume/minimize and keyboard handling |
| Visual | No clipping/overlap at 320/360/390/430 dp and common tablet/web breakpoints |
| Motion | Consistent transitions, reduced-motion support, no jank on physical Android |
| Regression | Shared Customer Website/Android tests and role-specific Partner/Admin tests pass |

## Release status

- This report is a source audit, not visual acceptance.
- CI/browser smoke checks and APK builds previously recorded in PR #53 do not replace physical-device UI, animation, map, authenticated role E2E or live-key verification.
- Keep PR #53 Draft and unmerged until the acceptance matrix and existing security/release gates pass.
- No Production deploy, Supabase mutation, payment/paid SMS/payout activation or public APK distribution is authorized by this audit.

## Owner direction: dedicated screen and file/folder navigation standard (2026-12-19)

The owner clarified that every feature must have its own screen, with related content organized like a clean file/folder structure. Opening Profile must show Profile-specific information only; selecting a profile row opens its own relevant detail/edit screen. The same rule applies to bookings and booking details, wallet, rewards, referral, safety, notifications, support, settings, Partner KYC/earnings/payouts and Admin department modules.

Implementation acceptance:
- No unrelated feature content mixed into one screen; no redundant or filler cards.
- Distinct screen routes and role-specific navigation for Customer, Partner and Founder/Admin.
- Each visible action is wired to its intended operation and has loading, success, empty and error feedback where applicable.
- Back/system Back/history returns to the correct previous screen without losing form or booking context unexpectedly.
- Current-generation TaskBuddy visual system with restrained transitions/depth, responsive layouts, readable text, safe-area handling and reduced-motion support.
- Verify every screen and its primary actions in browser tests and on physical Android devices. External reference video comparison remains pending until its frames can be inspected.

## CI blocker discovered after Partner map update

The latest Android CI run at `e542995cf668bfc5b9f8b3db3d7cc61162cd3ed3` failed all three app jobs at TaskBuddy Doctor because `apps/partner/www/index.html` was stale relative to the maintained `apps/partner/index.html` source. The Partner web entry has now been synchronized in commit `f23dfe77279d3159bbb7d5545ac73f67c6124b1c`. CI must be rerun and pass before APK build status can be claimed. The Security workflow's Gitleaks and CodeQL jobs passed; its diagnostics/dependency job failed on the same Doctor blocker. Booking OTP validation passed.

## Dedicated account/profile screens — implementation update

- Customer Account Centre now opens as a folder-style section list. Selecting Personal Profile, Saved Addresses, Payments & Receipts, Booking & Account Updates, Help & Support, App Feedback, Customer Service Rules, About TaskBuddy or Account & Security opens one dedicated panel and hides the folder list. The All Sections action returns to the account folder list. Browser/system Back integration continues through the existing Customer Centre back hook.
- Partner Profile now opens a folder-style list for Personal & Work Profile, Account Details, Password & Security, App Preferences and Verification & Skills. The Verification & Skills screen contains Personal KYC, KYC live photo, essential skills, supporting skill documents and Vehicle RC; these surfaces no longer sit on the Home dashboard. Each folder opens only its matching screen. The in-screen Back returns to the profile folder list; Android/system Back first returns from a nested profile screen before leaving Profile.
- Canonical Customer and Partner entry/module copies were synchronized to their `www/` counterparts.
- Admin department folders still require action-by-action review; Customer Rewards, Referral and Safety must not be exposed as active until their approved data/actions are implemented.
- Customer, Partner and Founder/Admin debug APK builds, repository secret scan, CodeQL, npm dependency audit, and Booking OTP SQL/type-check workflows passed on the preceding branch head. A new CI run is required for the latest Partner Verification & Skills screen and expanded browser smoke assertions. Physical Android acceptance remains outstanding.

## Partner Verification browser-smoke correction — 2026-12-19
- The first fresh CI run after adding Verification & Skills failed only in the new Partner smoke assertion: it incorrectly required conditionally hidden Skills/RC content to be visible before partner eligibility/API data was loaded.
- Corrected the assertion to verify that Personal KYC, live photo, skills and Vehicle RC nodes are contained by the visible Verification & Skills screen, without overriding their legitimate conditional visibility.
- Fresh CI is required on the correction commit; do not treat Partner APK/browser acceptance as passed until it completes.
