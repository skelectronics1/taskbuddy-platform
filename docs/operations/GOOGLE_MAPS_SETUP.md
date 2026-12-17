# TaskBuddy Google Maps Integration Readiness

**Status (17 Dec 2026):** Staging Maps UI and mutual-consent live-location code are in PR #42. Google Cloud project `taskbuddy-maps` and a Maps Platform API key have been created, but application/API restrictions and billing state are NOT VERIFIED. The three app `maps-config.js` placeholders are intentionally blank. Maps feature switches remain OFF; no live map request or device test has passed. No API key is stored in this repository.

## What is already decided

- Customer booking address can be selected using a one-time device location or a Google Maps pin.
- The selected coordinates and resolved address must be shown to the Customer for review and remain editable.
- One-time address capture is separate from Rule 198 active-booking mutual live location tracking.
- Live tracking requires device location permission, a secure authenticated backend channel (for example, Supabase Realtime or an equivalent controlled service), authorization, consent, and lifecycle handling. A Maps API key alone does not provide live tracking.
- Location permission is checked when Customer and Partner apps open. Do not repeatedly prompt when already granted; explain and guide when denied/revoked. Manual address entry and unrelated app functions should remain usable where possible.

## Required Google Cloud setup

1. Use the existing dedicated Google Cloud project `taskbuddy-maps`; project ownership and API access must be confirmed in the Google Cloud Console.
2. Do NOT enable paid billing without explicit Founder budget approval. For a controlled Staging prototype, Google documents a no-cost Maps Demo Key with daily limits; use that option if eligible. A normal project key for paid Maps Platform services requires billing to be enabled.
3. For the current Staging WebView implementation, enable only Maps JavaScript API, Places API (New) and Geocoding API. Do not enable unrelated APIs.
4. Create a Staging-only browser key for the current Maps JavaScript API implementation and a separate Production key later. Never reuse an unrestricted key. If a native Android Maps SDK is selected later, create a separate Android-restricted key.
5. Restrict the browser key by exact HTTPS referrers and restrict its API list to the three APIs above. Capacitor WebViews may omit or reduce the Referer header; verify on a physical device. If WebView referrer restrictions fail, do not weaken them—evaluate the native Android SDK with package name + signing SHA-1 or another approved secure design.
6. Keep keys in the appropriate local/build secret configuration. Never commit keys, service-role credentials, or unrestricted secrets to Git. Do not send the key in ChatGPT messages.
7. Set quotas, budget alerts and usage monitoring before enabling production traffic.
8. Test map rendering, pin selection, permission denial, address editing, geocoding failures, network loss and key-restriction failures on real Android devices.

## Current blockers

- PR #42 adds a Google Maps JavaScript + Places Autocomplete address picker, Partner directions link, mutual-consent live-location UI and Admin booking-location link. The app-local key placeholders are blank, and Maps/Live Location switches remain OFF.
- The current Android app IDs in the build configuration are `com.taskbuddy.customer`, `com.taskbuddy.partner` and `com.taskbuddy.admin`. These are relevant only if a native Android Maps SDK key is used; the current WebView Maps JavaScript key needs website/referrer restriction and physical-device verification.
- The Customer map/address UI described in the specification is not evidence that a production Maps SDK integration is complete.
- Partner and Founder/Admin map UI additions are Staging code only. Do not claim end-to-end live tracking is deployed or physically tested.
- The Google Cloud project and key were created, but API enablement, key restrictions, billing/quota state and physical-device map behavior have not been verified.

## Implementation sequence

1. Configure a no-cost Maps Demo Key for Staging if eligible, or a Staging browser key restricted to the exact HTTPS origins and only Maps JavaScript API, Places API (New) and Geocoding API.
2. Put the approved Staging browser key in the three app-local `maps-config.js` placeholders through the approved source workflow. Never paste it into chat or commit an unrestricted key.
3. Confirm Maps provider and Live Location feature controls remain OFF until the Owner explicitly authorizes a controlled Staging activation.
4. After approval, test Customer autocomplete, GPS, draggable pin and saved coordinates; Partner navigation; Admin booking address link; and mutual consent/withdraw/stop for Customer and assigned Partner.
5. Verify Android WebView Referer behavior on a physical device. If website restriction fails, keep the key restricted and evaluate a native Android Maps SDK key restricted by package + signing SHA-1.
6. Test booking completion/cancellation cleanup, denied GPS permission, offline/retry behavior, app background/termination and quota limits. Current backend cleanup is status-poll driven; closed-app guarantees remain NOT VERIFIED.
7. Do not claim route polylines, distance/ETA, native background tracking or third-party shareable live links are complete until separately implemented and tested.

## Owner inputs needed to unblock

- Add a no-cost Maps Demo Key or a restricted Staging browser key to the three app-local configuration files using the approved source workflow.
- Confirm the Staging usage mode and daily quota; do not enable paid billing unless a budget and spend limit are explicitly approved.
- Provide explicit approval before the Staging `maps_provider` and `live_location_tracking` switches are turned ON.

Do not ask the Owner to paste API keys into chat. Configure secrets directly in the approved Google Cloud/build environment.


## 17 December 2026 — Staging implementation and safe test path

### Implemented in PR #42 (Staging branch only)
- Customer booking screen: Google Maps JavaScript map, Places Autocomplete (New), map-pin selection and coordinate handoff into the existing booking location state. Existing one-time GPS capture remains separate.
- Partner assigned booking: external Google Maps navigation link.
- Customer and assigned Partner: mutual-consent live-location panel. The client starts GPS updates only after the backend confirms both participants consented; the other participant's recent position is shown on the map.
- Founder/Admin: booking address opens Google Maps search; no Admin access to private participant GPS coordinates is added.
- Staging `taskbuddy-booking-live-location` v5 is ACTIVE with JWT verification. It enforces `maps_provider` and `live_location_tracking` server-side, validates Customer/assigned-Partner participation and consent, and deletes location rows when an inactive booking is checked. This cleanup is status-poll driven; a database-trigger/background guarantee for closed apps is NOT VERIFIED.

### Required browser APIs
Restrict the Staging browser key to only:
- Maps JavaScript API
- Places API (New) — required by `PlaceAutocompleteElement`
- Geocoding API — required by the Maps JavaScript Geocoder used for address resolution

Google's current Place Autocomplete documentation requires Places API (New) and uses the `gmp-select` event plus `place.fetchFields()`. See https://developers.google.com/maps/documentation/javascript/place-autocomplete-new. Google recommends both application and API restrictions on keys; unrestricted keys can incur unauthorized charges. See https://developers.google.com/maps/api-security-best-practices.

### No-cost Staging option
Google currently documents a no-cost Maps Demo Key for prototyping core APIs with daily limits and no billing account. This can be considered for a controlled Staging smoke test; it is not a production key or a capacity guarantee. See https://developers.google.com/maps/billing-and-pricing/pricing. Do not enable paid billing or raise quotas without explicit Founder approval.

### Key placement and WebView risk
- The key is placed only in the three app-local `maps-config.js` runtime placeholders; do not paste it into chat or commit an unrestricted key.
- For web use, restrict by exact HTTPS referrers and restrict the APIs to the three services above. Keep Staging and Production keys separate.
- Capacitor Android WebViews may omit or reduce the HTTP Referer header. Verify the actual Staging WebView origin/referrer on a physical device. If Google rejects the web-restricted key, do not weaken restrictions; evaluate a native Android Maps SDK key restricted by package name + signing SHA-1, or an approved secure architecture.
- No key value, API restriction, billing account, quota or Google Maps API request has been verified by this PR.

### Activation gates
1. Populate the app-local Staging key placeholders with a restricted browser/demo key through the approved repository workflow.
2. Confirm Maps JavaScript API, Places API (New) and Geocoding API availability; confirm the expected no-cost/billing mode and quota.
3. Obtain separate Founder approval before enabling Staging `maps_provider` and `live_location_tracking` switches. Both remain OFF now.
4. Test Customer autocomplete, GPS, draggable pin and saved coordinates; test Partner navigation; test mutual consent in both directions, withdraw/stop, booking completion/cancellation cleanup, GPS denial, network loss and WebView key restrictions.
5. Do not claim route polylines, distance/ETA, terminated-app/background tracking or shareable third-party live links are implemented by this change.
