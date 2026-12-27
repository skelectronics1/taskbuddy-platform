# Customer Dashboard Module

The canonical Customer dashboard composition is implemented here and consumed by both Customer Website and Customer Android through the same entry source.

## Map-first Home contract

- Promote the existing service-location controls before service discovery.
- Keep typed address entry and the explicit Set action available even when Maps is disabled or a key is missing.
- Reuse the existing in-app Website Places picker and native Android Capacitor map picker; do not open external Maps apps or browser tabs.
- Request GPS only from the existing explicit user action. The dashboard mount must not request permission, read GPS, persist coordinates, or share location.
- Keep selected-location text and permission status visible.
- Do not draw decorative/fake map tiles, route lines, Partner positions, or ETA. Real map/route data must come from the approved provider and authorized booking/location state.
- Keep the legacy .tb-market-hero element in the DOM for backward-compatible smoke selectors; the map-first stylesheet hides it from presentation.
- Honor reduced-motion settings and narrow viewport widths.

## Asset parity

The canonical module at apps/customer/modules/dashboard/customer-dashboard.js must be byte-identical to apps/customer/www/modules/dashboard/customer-dashboard.js. TaskBuddy Doctor enforces this. The Customer root and www/index.html entrypoints must also remain byte-identical.

## Acceptance

Passing JavaScript syntax and TaskBuddy Doctor checks is necessary but not sufficient. Browser smoke, real Maps key/provider tests, pin selection/reverse geocoding, GPS granted/denied, manual fallback, physical Android rendering and reduced-motion checks are still required before visual acceptance.
