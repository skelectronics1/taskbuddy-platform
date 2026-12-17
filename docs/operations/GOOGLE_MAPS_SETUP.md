# TaskBuddy Google Maps Integration Readiness

**Status (17 Dec 2026):** Staging Maps UI and mutual-consent live-location code are in PR #42. Google Cloud project `taskbuddy-maps` and a Maps Platform API key have been created, but application/API restrictions and billing state are NOT VERIFIED. The three app `maps-config.js` placeholders are intentionally blank. Maps feature switches remain OFF; no live map request or device test has passed. No API key is stored in this repository.

## What is already decided

- Customer booking address can be selected using a one-time device location or a Google Maps pin.
- The selected coordinates and resolved address must be shown to the Customer for review and remain editable.
- One-time address capture is separate from Rule 198 active-booking mutual live location tracking.
- Live tracking requires device location permission, a secure authenticated backend channel (for example, Supabase Realtime or an equivalent controlled service), authorization, consent, and lifecycle handling. A Maps API key alone does not provide live tracking.
- Location permission is checked when Customer and Partner apps open. Do not repeatedly prompt when already granted; explain and guide when denied/revoked. Manual address entry and unrelated app functions should remain usable where possible.

## Required Google Cloud setup

1. Owner creates or selects a dedicated Google Cloud project for TaskBuddy.
2. Enable billing on that project (Google Maps Platform APIs are generally billing-enabled services; verify current pricing/quotas before activation).
3. Enable only the APIs needed by the selected implementation. Likely candidates are Maps SDK for Android for native Android map rendering and Places API/Geocoding API only if the chosen address search/reverse-geocoding flow requires them. Do not enable APIs speculatively.
4. Create separate API keys for Android and any web-based development/testing surface if one is genuinely required. Never reuse an unrestricted key.
5. Restrict the Android key by the final Android application ID/package name and signing certificate SHA-1 fingerprint (debug and release identities may differ). Restrict the API list to only the APIs that key needs.
6. Keep keys in the appropriate local/build secret configuration. Never commit keys, service-role credentials, or unrestricted secrets to Git. Do not send the key in ChatGPT messages.
7. Set quotas, budget alerts and usage monitoring before enabling production traffic.
8. Test map rendering, pin selection, permission denial, address editing, geocoding failures, network loss and key-restriction failures on real Android devices.

## Current blockers

- The repository's product specification records the Google Maps API key as blank and Maps/reverse geocoding as not operational.
- The repository documentation says native Android projects have not yet been generated. Therefore the final package/application ID and release signing SHA-1 are not yet available for a secure Android key restriction.
- The Customer map/address UI described in the specification is not evidence that a production Maps SDK integration is complete.
- Partner and Founder/Admin apps are placeholders, not finished authenticated apps. Do not claim end-to-end live tracking is deployed.
- No Google Cloud project, billing status, API enablement, key, quota, or device test has been verified in this change.

## Implementation sequence

1. Generate and build the approved Customer and Partner native Android projects; record their application IDs and signing fingerprints securely.
2. Confirm the exact map UX and choose the minimum API set (native Maps SDK vs. a web map embedded in a WebView must be an explicit technical decision).
3. Owner creates the restricted key in Google Cloud Console and configures it through protected build secrets.
4. Implement and test Customer one-time location/pin/address resolution.
5. Separately implement Rule 198 mutual live location using authenticated, consent-aware backend updates; stop updates at booking completion/cancellation and enforce role-scoped visibility.
6. Implement the approved app-open permission check in both apps.
7. Complete real-device, security, quota and failure-mode tests before any production release.

## Owner inputs needed to unblock

- Access to the TaskBuddy Google Cloud project (or confirmation that a dedicated project should be created).
- Confirmation that billing can be enabled and budget limits set.
- Once native builds exist: final Customer/Partner application IDs and debug/release SHA-1 fingerprints.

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
