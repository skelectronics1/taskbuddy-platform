# Partner in-app map implementation and acceptance audit — 2026-12-19

## Verified source facts
- Partner's assigned booking query selects `address_snapshot` from `public.bookings`.
- Customer booking creation stores `latitude`, `longitude`, and `location_source` inside that JSON snapshot when a map pin/GPS point was selected.
- Partner's former route UI was a CSS progress schematic and explicitly said live location tracking was unavailable; it did not provide a real map.
- Partner already depends on `@capacitor/google-maps@9.0.1` and `@capacitor/geolocation@9.0.0`.
- Before this change, the Android workflow injected the Android Maps key only for Customer; no Partner key injection existed.

## Implemented on the original integration branch
- Added a Partner “Open in-app map” action to each assigned booking with finite, valid snapshot coordinates.
- Uses Capacitor Google Maps and places a marker at the booking's persisted service pin.
- Added optional one-time Partner GPS overlay behind a direct tap. It requests location only in that action, adds the current-position marker, and does not write/share the coordinate.
- Checks the existing Admin-controlled `maps_provider` feature flag before map launch.
- Preserves the assigned-address text fallback when a booking lacks coordinates or maps are unavailable.
- Added CI support for a separate `TASKBUDDY_MAPS_ANDROID_PARTNER` secret. It injects the value only into generated Android artifacts/runtime config; no key is committed.

## Explicit limitations
- No road polyline, routing engine, travel distance, navigation instructions or ETA has been implemented. A straight line between pins would be misleading, so none is drawn.
- No continuous/background GPS, Customer/Admin location sharing, or Rule 198 tracking is started.
- Map rendering cannot pass physical-device acceptance until a Partner-restricted Google Maps key is configured and tested with package `com.taskbuddy.partner` plus the signing certificate fingerprint.
- Android emulator installation/launch is skipped in the current CI runner. Browser smoke tests do not validate native Google Maps rendering.

## Required next acceptance
1. Configure `TASKBUDDY_MAPS_ANDROID_PARTNER` as a Google Maps Android key restricted to `com.taskbuddy.partner` and the actual signing certificate SHA-1; enable the required Maps SDK for Android in the Google Cloud project.
2. Run the all-app Android workflow and verify Partner APK build.
3. On a physical Android device, sign in as a Partner and open an assigned booking whose `address_snapshot` contains latitude/longitude.
4. Verify the booking marker, zoom/pan, close/back behavior, and manual address fallback.
5. Tap “Show my location” and verify the permission prompt occurs only then; deny and allow paths must both leave the app usable.
6. Confirm no location row/event is written and no live share is created by the one-time map action.
7. Keep PR #53 Draft/unmerged until the remaining role/authenticated E2E, Customer live map, private Admin, and physical-device acceptance gates pass.
