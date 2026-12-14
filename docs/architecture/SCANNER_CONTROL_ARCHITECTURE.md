# TaskBuddy Scanner Control Architecture

## Purpose
One governed scanner system with truthful coverage reporting. The Master Meta-Scanner orchestrates only registered, implemented, read-only checks. Planned work is never reported as active.

## Coordination algorithm
1. Validate unique scanner IDs, entrypoints, allowed commands, safe paths, resource groups and dependency references.
2. Build a deterministic topological execution plan. Reject unknown dependencies and cycles before running anything.
3. Acquire one exclusive repository-level run lock. A second invocation fails closed instead of duplicating a scan.
4. Execute scanners sequentially in stable dependency order in this first safe release. This intentionally prevents resource contention; resource-group locks are also recorded and enforced.
5. If a dependency fails or is skipped, skip its dependent scanner and explain why. Unrelated scanners continue after a failure.
6. Apply per-scanner bounded timeouts. Do not auto-retry a scanner that reports a real finding; infrastructure retry policy must be separately bounded and audited.
7. Record PASS, FAIL, SKIPPED, EXTERNAL and NOT_AVAILABLE distinctly with run ID, duration, exit code/reason and safe output.
8. Write a machine-readable JSON report and a GitHub Actions job summary. Reports must not contain credentials, OTPs, payment secrets, KYC contents or personal data.
9. Release the run lock on success, failure or interruption. Stale locks may be reclaimed only when their owning process is confirmed not alive.

## Components
- **Master Meta-Scanner:** validates registry and executes the plan.
- **Scanner Coordinator:** dependency graph, duplicate-run lock, resource groups, failure isolation, timeout and report generation.
- **Scanner Registry:** canonical list of local, CI/external and planned scanners.
- **Scheduled Watchtower (partial):** currently inside `security.yml`; shares its failure domain and cannot detect that workflow failing to start.
- **External Sentinel (planned):** must use a separate provider/scheduler and alternate alert route.
- **Admin Command Center (planned):** Founder/explicitly authorized Admin controls for Auto Monitoring, Run All, individual scans, pause/resume, progress, history and alerts. Requires server-side authorization and audit.
- **Central Diagnostics:** findings with app/module, screen/API, file/function/line where available, severity, timestamp, evidence, scanner version, run ID and retest status.
- **Speed Booster (planned):** benchmark-first recommendations and test-environment comparisons only.

## Safety requirements
- Scanner workers are read-only. They cannot repair code, apply SQL, mutate live Supabase/RLS/Auth/Storage, execute payments/refunds/payouts, merge or deploy.
- A failed scanner never hides other independent results.
- A finding is evidence for review, not automatic proof of abuse.
- No automatic suspension, fee, financial or business-policy change based only on a score.
- Every scan reports its limitations and unavailable coverage.

## Commands
- `npm run scanner:all` — default safe local scanners.
- `npm run scanner:run-all` — all implemented local scanners.
- `npm run scanner:single -- payment-safety` — one registered local scanner.
- `npm run scanner:dry-run` — validate and preview the full plan without executing scanners.
- `npm run scanner:test` — coordinator unit tests.

Database catalog SQL and Security/APK workflows run in GitHub Actions, not as local shell children. They must be displayed as EXTERNAL/CI, not falsely counted as locally executed.

## Coverage status
Currently implemented local scanners: repository Doctor, extended quality, payment source checks and Supabase connection configuration. Database/payment catalog SQL and repository/security/APK scans are CI/external. Watchtower is partial. Android UI/device E2E, load/performance, uploaded-file quarantine, independent External Sentinel, live provider E2E, Speed Booster and the Founder/Admin Command Center remain planned until runnable tests and evidence exist.

## Deployment boundary
Branch-only work. No merge, production deployment, live database mutation, payment action or production configuration change is authorized.
