# TaskBuddy extended quality gates

## Purpose
Catch defects during testing and make failures actionable without broad rewrites. These checks are read-only; they do not repair files, mutate Supabase, deploy apps or merge pull requests.

## Commands
- `npm run quality:scan`: check relative source imports, local scripts/stylesheets referenced by Customer/Partner/Founder HTML entry points, feature ownership paths, and SQL migration filename/version hygiene.
- `npm run doctor`: run the existing repository consistency and JavaScript syntax checks.
- `npm run doctor -- --feature <feature-key>`: print the indexed owner files for one feature.
- GitHub Actions **TaskBuddy extended quality gates**: runs the quality scanner, Doctor, all three web builds, and Deno type-checks every Supabase Edge Function entry point.
- GitHub Actions **Security checks**: CodeQL, Gitleaks and npm dependency audit.

## What each gate can detect
| Gate | Detects | Does not prove |
|---|---|---|
| Relative import scan | Missing local module targets in supported JS/TS import syntax | Correct business logic or runtime loading |
| HTML asset scan | Missing local script and stylesheet references in app entry points | Every dynamically assembled URL or Android packaged asset |
| Feature ownership scan | Invalid/missing paths in the feature-to-code index | Complete runtime separation of legacy modules |
| Migration hygiene | Empty SQL files and duplicate 14-digit migration versions | PostgreSQL semantic validity or safety of applying a migration |
| Deno check | TypeScript/type errors visible to Deno in Edge Function entry points | Deployed secrets, provider connectivity or live database behavior |
| Web builds | Build-time errors in Customer, Partner and Founder/Admin | Real OTP, payment, push, KYC or booking E2E behavior |
| Security checks | Selected code vulnerabilities, exposed secrets and dependency advisories | Absence of every security weakness |

## Failure-to-fix workflow
1. Open the failed GitHub Actions job and identify the exact file, line and check.
2. For a feature-owned error, run `npm run doctor -- --feature <feature-key>` and use `docs/architecture/FEATURE_MODULE_INDEX.json` to find its client/backend owner.
3. Reproduce against the same commit and app version. Correlate runtime events using request ID, timestamp and feature; do not use stack line numbers from a different build.
4. Make the smallest fix in the owning module or explicitly shared contract. Avoid editing unrelated screens and avoid broad catch-and-ignore handlers.
5. Re-run the targeted check, all three web builds, Doctor, security checks and relevant regression/E2E tests before considering the fix complete.

## Safe boundaries
- These scanners report findings; they do not auto-edit code. Automated fixes can introduce secondary defects and require review.
- SQL migrations are never applied by these checks. Use a disposable/test database and PostgreSQL/Supabase migration validation before any live migration.
- No production deployment, branch merge, live DB mutation, paid provider activation or Admin UI redesign is authorized by a green scan.
- Offline/pre-login failures, provider-side delivery failures, Android device-specific behavior and live integration errors require separate device/provider/E2E checks. Authenticated telemetry may not capture events before login or when the network/diagnostics endpoint is unavailable.
- A clean scan reduces risk but cannot guarantee a bug-free application.


## Existing migration-history findings
The first CI scan identified three pre-existing duplicate filename-version pairs: `20261212170000`, `20261212171000` and `20261212172000`. A read-only Supabase migration-history check showed these version IDs are not recorded as applied in the live project's migration history; several matching migration names exist there under different applied version IDs. The scanner allowlists only those exact existing filename pairs as warnings so they remain visible without blocking unrelated checks. Any additional duplicate version, or any change to the allowlisted filenames, fails the scanner. Do not rename, delete or reorder these legacy SQL files until their SQL contents and live schema history have been reconciled.
