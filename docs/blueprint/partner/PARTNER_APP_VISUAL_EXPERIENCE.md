# Partner App — Animated 3D Experience Parity

Status: Founder-confirmed product requirement; CSS 3D-depth and original sound controls integrated; physical-device acceptance pending.
Date: 2026-12-28
Applies to: TaskBuddy Partner Android app and its maintained Android WebView assets.

## Requirement

The complete Partner experience must meet the visual and interaction quality of the Customer Android app's animated experience. This applies from first launch through every authenticated and operational screen, not only the dashboard.

## Screen coverage

- Splash, app branding, welcome and first-launch states.
- Signup, sign-in, password recovery, phone verification/OTP and session states.
- Personal KYC, live-face capture, Admin-review status, post-approval skills verification and profile setup.
- Availability, Partner dashboard, job offers, offer countdown, booking details and acceptance.
- Navigation/maps, arrival, work-start OTP, service progress, completion and customer communication.
- Earnings, payout history, cash-credit limit/refill, training, ratings, support, Saarthi, profile and settings.
- Loading, empty, success, warning, offline, permission-denied and recoverable-error states.

## Visual and motion system

- Keep Partner identity as **TaskBuddy Partner** and preserve its role-specific dark navy/teal surface with lime/orange accents.
- Use the shared TaskBuddy motion/depth language: perspective, layered elevation, glass surfaces, soft shadows, animated screen entry, polished button feedback and tactile card transitions.
- Preserve readable typography, safe-area spacing, responsive layouts and non-clipped text on small Android screens.
- Use meaningful animation; avoid motion that distracts during active work or while driving.
- Original synthesized sound cues are integrated in Customer and Partner with role-specific persistent on/off controls. Success events map to distinct booking, assignment, travel, work-start, payment and completion cues; Partner incoming offers have a deduplicated warm arpeggio.
- Audio starts only after a user gesture, stays silent while backgrounded, and uses device media audio output so Android media volume/mute controls remain authoritative. Status text remains the visual fallback.
- Respect prefers-reduced-motion and provide a usable low-motion experience.
- Keep all behavior, permissions, eligibility and business rules role-specific and enforced by the canonical backend. Visual polish must not imply that an unimplemented feature is live.

## Engineering constraints

- Maintain one canonical Partner app source and its generated apps/partner/www copy; no separate public Partner web app.
- Reuse shared design tokens/components where safe, but do not merge Customer and Partner business logic or data permissions.
- Keep Customer's existing visual theme intact while bringing Partner to the same quality bar.
- Do not enable new production permissions, KYC providers, face authentication, payments or background tracking as a side effect of visual changes.

## Acceptance gates

1. Every screen listed above uses the approved visual language, including login, OTP, KYC and all onboarding states.
2. Customer and Partner source/Android www entry points pass byte-for-byte parity checks.
3. TaskBuddy Doctor verifies required theme tokens, perspective/depth motion, reduced-motion fallback, sound module/source-www parity and Partner cue wiring.
4. CI passes all three Android debug APK builds and security checks.
5. Physical Android device review confirms layout, animation performance, touch targets, keyboard/OTP behavior, sound controls and accessibility.
6. Report CSS depth/micro-motion separately from true 3D character/model assets; never claim full 3D assets are complete unless they are present and verified.
7. Physical-device review confirms sound preference persistence, device media-volume/mute behavior, no background playback, event deduplication and no intrusive alerting.
