# TaskBuddy modularity and fault-isolation standard

## Objective
A defect in one feature must not disable an unrelated feature or require a whole-app rewrite. Preserve the existing Customer, Partner and Founder/Admin experience; in particular, do not redesign the Founder/Admin interface to implement modularity.

## Required boundaries
1. **Feature ownership:** every feature has a named owner folder/module and an entry in `docs/architecture/FEATURE_MODULE_INDEX.json`. The index is the first stop for diagnosis.
2. **Small, explicit interfaces:** feature modules expose narrow functions and receive dependencies/configuration as arguments. Avoid hidden globals and cross-feature DOM manipulation.
3. **Failure containment:** optional features (SAARTHI, maps/live location, chat, notifications, rewards, referrals, etc.) must fail closed and show a feature-level unavailable/retry state. They must not prevent app boot, login, booking core, or unrelated screens from loading.
4. **Core workflow protection:** auth, booking state transitions, eligibility, payment verification and authorization remain server-enforced. Client UI isolation must never bypass RLS, Edge Function role checks, or database constraints.
5. **No cascading imports:** a feature should not import another feature's UI implementation. Shared code belongs in a small shared package with an explicit contract.
6. **Database compatibility:** schema changes are additive/backward-compatible where possible. No destructive rename/drop or live manual schema edit. Use reviewed migrations and regression tests.
7. **Independent verification:** each feature change adds a targeted test/check, then runs Doctor, relevant app build, security checks and cross-app regression gates. A module's tests must not require unrelated provider credentials.
8. **Controlled rollout:** use existing feature controls/flags where available. A failed optional integration can be disabled without hiding or corrupting unrelated features. Do not enable paid providers or external delivery without approval.
9. **Versioned diagnostics:** errors carry app, version, feature/screen, stable error code, timestamp and request/correlation ID; redact credentials, OTPs, personal data and request bodies. Keep event access private.
10. **Recovery:** each feature documents its owner, dependencies, health check, test command, rollback/disable method and data impact.

## Diagnostic-to-code navigation
- Start with the event's **feature**, **screen**, **error code**, **app version**, **request ID** and stack trace.
- Run `npm run doctor -- --feature <feature-key>` to print the owning client files and backend functions from the feature index.
- Use the first-party stack trace line/column to open the exact file and location in the matching commit. Do not use a line number from a different app version.
- Correlate the request ID/time with Supabase function/Postgres logs. If no event exists, inspect login/signup and provider logs because session-authenticated telemetry may not capture pre-login failures.
- Fix only the owning module or its explicit shared contract. Add a regression test proving unrelated feature modules still load.

## Feature isolation acceptance checklist
- [ ] Feature module has one clear owner and is listed in the feature index.
- [ ] Failure is caught at the feature boundary; no uncaught startup exception.
- [ ] Unavailable feature does not block app startup, authentication, or unrelated core journeys.
- [ ] Server authorization and business rules remain enforced.
- [ ] Error is safely reported with feature key and correlation ID.
- [ ] Doctor resolves feature key to source and backend paths.
- [ ] Targeted test and relevant app build pass.
- [ ] Android `www` copies are synchronized where applicable.
- [ ] Rollback/disable and data compatibility are documented.

## Non-goals
- Do not split the repository into microservices merely for appearance.
- Do not duplicate Supabase projects or create another diagnostics platform.
- Do not add broad catch-and-ignore handlers that hide failures.
- Do not change the Founder/Admin visual design or unrelated screen layout.
- Do not turn a successful static check into a claim of live end-to-end verification.


## Extended scanner gates
Before accepting a module change, run `npm run quality:scan` and `npm run doctor`. CI must also type-check every Supabase Edge Function with Deno, build Customer/Partner/Founder web apps, and run the existing security checks. These checks complement—not replace—feature-specific tests and cross-feature regression tests. A scanner must identify the owning file/line and must never auto-rewrite source or silently suppress a failure.


## Runtime error notification contract
Sanitized runtime diagnostics are stored in `taskbuddy_error_events`. Error and critical events attempt a deduplicated notification to verified Founder Admin accounts through `taskbuddy_notifications`; the existing Admin notification center receives these via Realtime and routes the user to Technical Diagnostics. Diagnostic persistence must succeed independently of notification delivery: an alert failure must never erase or suppress the original error event. Warnings remain searchable but do not create notification noise. Closed-app push and unauthenticated/offline telemetry are outside this contract until a provider and safe capture path are configured.
