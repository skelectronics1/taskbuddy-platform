# TaskBuddy Google Maps Integration Readiness

**Status:** Configuration blocked pending Google Cloud project access, billing confirmation, and native Android application identifiers. No API key is stored in this repository.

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


## Branch update — 2026-12-18

The current UI branch feat/premium-ui-location-experience-20261218 makes one-time Customer GPS capture visible and independent of the maps_provider feature switch. This is intentional: GPS permission/current-position capture does not require a Google Maps API key. Customer can also enter an area/address manually. The full service address remains required and must be confirmed before a booking is submitted.

The Customer and Partner app-open checks inspect permission status without triggering an OS prompt. The user initiates GPS capture explicitly. The Partner's GPS readiness check only reads the device position for the visible confirmation; it does not transmit or persist the coordinates.

**Still blocked on Google Cloud configuration and device verification:** embedded native map rendering, interactive pin selection on this branch, Places autocomplete, reverse geocoding and Routes/ETA. Do not set the production maps_provider switch to enabled until the restricted Android key, enabled APIs, billing/quota controls and physical-device tile tests are confirmed. A Google Maps URL handoff is not an embedded map or address autocomplete.

## Verified Android identifiers — 2026-12-18

The Capacitor app configurations declare these Android application IDs:

| App | Application ID |
|---|---|
| Customer | `com.taskbuddy.customer` |
| Partner | `com.taskbuddy.partner` |
| Founder/Admin | `com.taskbuddy.admin` |

The Android CI workflow restores a stable repository debug keystore and prints its certificate fingerprint during the build. The verified debug SHA-1 fingerprint is:

`4C:3B:27:76:B4:06:37:79:60:4D:FB:8A:74:CA:E3:A5:9D:A4:15:7D`

This fingerprint is for the CI debug signing identity only. It is not a release/Play App Signing fingerprint. Before release, obtain the Play App Signing certificate SHA-1 (or the actual release keystore SHA-1) and add that identity to the relevant Android key restrictions. Do not assume debug and release fingerprints are interchangeable.

## Restricted key layout to create in the owner's Google Cloud project

Create separate Android keys (do not reuse a browser/server key):

- `TASKBUDDY_MAPS_ANDROID_CUSTOMER`: application restriction `com.taskbuddy.customer`; allow only Maps SDK for Android and, if the selected native Places SDK integration is used, Places API (New).
- `TASKBUDDY_MAPS_ANDROID_PARTNER`: application restriction `com.taskbuddy.partner`; allow only the Android map/Places APIs actually used by Partner.
- `TASKBUDDY_MAPS_ANDROID_ADMIN`: application restriction `com.taskbuddy.admin`; enable only if the private Admin app actually renders maps or uses Places.
- A separate website key is required only if the private Admin website actually embeds Maps JavaScript API. Restrict it to exact approved Admin hostnames and Maps JavaScript API; never use an Android-restricted key in a browser.

For server-side Geocoding API or Routes API web-service calls, use a separate server key restricted by the fixed egress IP where available and by the exact APIs required. Prefer calling these services from a protected backend, not exposing a server key in app bundles. Do not mix website, Android and server keys because application restriction types are not interchangeable.

Do not enable or select APIs speculatively. First confirm whether the implementation uses native Places SDK or Places API web service, and whether geocoding/routes are called from the backend. Set quotas and budget alerts before enabling production traffic.

## Remaining owner-provided setup values

- Google Cloud project ID (not the API key).
- Billing enabled/confirmed and budget alert amount.
- Confirmation that the owner can create API keys and enable APIs in that project.
- After release signing is established: release/Play App Signing SHA-1 fingerprints.

No Google Cloud project ID, billing state, API enablement, or key has been verified by repository access in this change. No production Maps feature switch has been enabled.
