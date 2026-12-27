# TaskBuddy Maps & Navigation — Production Acceptance Specification

**Status:** Proposed implementation contract; not a declaration that every feature is implemented.
**Date:** 2026-12-27
**Applies to:** Customer Android, Partner Android, Supabase backend, Founder/Admin controls.

## Product requirement

TaskBuddy maps must behave like a real navigation product, not a decorative map or simulated route. All route geometry, distance, ETA, maneuvers, traffic indicators, and live positions must come from an authoritative provider or verified device telemetry. Never draw a guessed road route, fabricate ETA, interpolate a vehicle position as if it were GPS, or silently fall back to an external Maps intent.

## Provider architecture

1. **Customer map:** retain Google Maps SDK for Android through the existing Capacitor map integration for map display, location selection, pickup/drop pins, live partner marker, camera movement, and route polyline rendering.
2. **Partner navigation:** integrate Google's native Android Navigation SDK for in-app turn-by-turn guidance. The Navigation SDK includes its own map layer and replaces the Maps SDK in that Android app; do not bundle both SDKs in Partner. Replace the Partner map integration deliberately and verify generated Capacitor Android dependency resolution before release.
3. **Route computation:** use Google Routes API through a server-side Supabase Edge Function for authoritative route, route token where applicable, distance, duration, traffic-aware ETA and route polyline. Keep web-service credentials server-side; never ship a Routes API server key in HTML, APK assets, or client JavaScript.
4. **Live tracking:** Partner device GPS publishes only through the guarded taskbuddy_publish_booking_location RPC. Customer reads only the assigned active booking's authorized live-location record through RLS and Realtime.
5. **3D:** enable supported Google Maps 3D camera/tilt/building presentation only where the selected native SDK, map style, device GPU and regional map data support it. 3D is progressive enhancement; it must never affect route correctness or hide maneuver/ETA information.

## Booking journey

- Before booking: Customer can set current location from a fresh GPS fix, search a place/address, or place/adjust a map pin. Show selected address and coordinates; require explicit confirmation when GPS accuracy is poor.
- Booking creation: persist immutable booking pickup coordinates and destination/drop coordinates (where the service has a destination). Preserve place IDs/address metadata when available. Do not use a later device location as a substitute for the confirmed pickup pin.
- Partner offer: do not disclose customer private contact details or live location before the Partner accepts the offer.
- After acceptance: Partner sees the confirmed pickup pin and can start in-app navigation to pickup.
- En route: Partner publishes timestamped GPS fixes; Customer sees the real latest Partner position, accuracy/freshness state, and a provider-derived route/ETA. If GPS or network is stale, show “Location updating” / last-updated time rather than moving a fake marker.
- Pickup and service: booking state transitions control which route is active. For a service with a drop destination, after pickup/service completion workflow permits it, navigate to the confirmed drop pin. Never replace the destination without an authorized booking update.
- Arrival: Navigation SDK arrival/maneuver events inform UI; booking completion remains governed by TaskBuddy's existing OTP and server-side state machine, not map arrival alone.

## Navigation capabilities required

- Road-snapped route with correct origin, destination and supported travel mode.
- Turn cards, maneuver icons/text, remaining distance, ETA and arrival time.
- Reroute on provider route deviation; explicit rerouting state while a new route is computed.
- Traffic-aware route/ETA where supported and enabled.
- Map recenter/follow mode, manual pan, compass/orientation, day/night style, route overview.
- Voice guidance and mute controls, using the Navigation SDK's supported guidance.
- Correct two-wheeler mode for eligible Pickup & Drop bookings where Google supports it; do not silently use a different mode if unsupported.
- Offline/network-loss and GPS-loss states; never present stale instructions as current.
- Customer live map shows partner location and route context, but does not claim to provide the Partner's own turn-by-turn navigation.

## Location and privacy safeguards

- Ask Android foreground location permission with an in-context explanation. Request background location only if the approved product design and Android policy require it; navigation should use a visible foreground service/notification while active.
- Start Partner tracking only for an accepted, active assignment. Stop on sign-out, assignment change, cancellation, completion, permission revocation, or Admin maps disable.
- Validate latitude/longitude, booking ownership, Partner role, active status, and timestamp on the server. Reject out-of-order or implausibly old fixes.
- Display GPS accuracy and freshness. Define a stale threshold and do not infer movement from speed/heading when the fix is stale.
- RLS must restrict live location reads to the active booking's customer, assigned Partner, and authorized Admin role. No public/anonymous access.
- Avoid persisting a long location history by default. The live table is latest-position state; any future audit/history retention needs a separate retention and access policy.

## Configuration and cost controls

- Founder/Admin maps switch must gate Customer map, Partner tracking, route computation and Navigation entry consistently. Turning it off must stop active watchers and prevent new route requests.
- Keep API keys separated by platform/API restrictions and environment. The existing unrestricted key must not be treated as production-secure; rotate/restrict before public release without ever pasting the value into chat.
- Enable billing, Maps SDK for Android, Navigation SDK, Routes API and any required Places API in the correct Google Cloud project. Validate quotas, billing alerts and request error handling.
- Use server-side route caching only when the origin/destination/mode and freshness semantics make it safe; never return a cached ETA as live traffic.
- Record provider status, request latency, errors, GPS freshness, route version and app version in privacy-minimized diagnostics.

## Release gates (all required before marking complete)

1. Dependency audit proves Partner APK contains Navigation SDK and does not contain the conflicting Maps SDK; Customer APK continues to contain Maps SDK.
2. Generated Android Gradle/AGP/Kotlin versions are compatible with the selected Navigation SDK version. Do not upgrade Gradle toolchain blindly.
3. Google Navigation Terms are presented/accepted as required; attribution and Google branding/legal requirements are met.
4. Routes API integration is server-side, authenticated, rate-limited, validates coordinates/mode, and returns provider route ID/token, polyline, distance, duration and supported maneuvers.
5. Real Android devices: GPS permission denied/granted/revoked, approximate/precise location, app background/foreground, screen lock, network loss/restore, GPS drift, reroute, arrival, cancellation and app restart.
6. Two-account end-to-end test: Customer creates confirmed pickup/drop; Partner accepts; Partner navigates to pickup; Customer sees only that assigned Partner's real live position; service/drop route transitions correctly; completion OTP remains authoritative.
7. Test Patna/Jamshedpur and at least one rural/low-connectivity route; verify Google coverage and two-wheeler mode availability before promising the mode.
8. CI artifacts, Doctor, browser smoke, Android build and device acceptance all pass. No production merge/deploy before release gates pass.

## Current implementation checkpoint

The live-location database/RPC and initial foreground GPS publish/Realtime display foundation are implemented on feature/maps-live-tracking-foundation-20261227. This is not yet full navigation. Native Navigation SDK, Routes API route computation, road polyline, maneuver/voice guidance, rerouting, foreground service continuity, confirmed pickup/drop end-to-end wiring, 3D validation and physical-device acceptance remain release blockers.