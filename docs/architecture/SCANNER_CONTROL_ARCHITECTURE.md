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
- **Admin Command Center (branch foundation):** Admin navigation and Scanner Center UI are wired to a JWT-protected Edge Function. The function enforces `admin` or explicit `scanners.control` permission and dispatches/reads/cancels only the three allow-listed GitHub Actions workflows on `rules-alignment-implementation`. Runtime is inactive until the Edge Function is deployed and `TASKBUDDY_GITHUB_ACTIONS_TOKEN` (Actions read/write scope) is configured. Admin Auto-Monitoring pause/resume is implemented through the repository variable `TASKBUDDY_AUTO_MONITORING`; scheduled workflows honor it while PR, push and manual scans remain enabled. Durable control audit and finer per-scanner progress/history remain pending.
- **Central Diagnostics:** findings with app/module, screen/API, file/function/line where available, severity, timestamp, evidence, scanner version, run ID and retest status.
- **Speed Booster (implemented static profiler):** measures app HTML/JS/CSS source sizes, identifies large/duplicate assets, emits ranked recommendations and a JSON report. It is read-only; real-device CPU/network/startup measurements remain a separate test requirement.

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
Currently implemented local scanners: repository Doctor, extended quality, payment source checks, Supabase connection configuration, gap-register integrity and Speed Booster static payload profiling. Database/payment catalog SQL and repository/security/APK scans are CI/external. Watchtower is partial. Admin Scanner Center branch code is present but not live until backend deployment and GitHub token configuration. Android UI/device E2E, load/performance, uploaded-file quarantine, independent External Sentinel, live provider E2E and real-device performance benchmarking remain unavailable until test devices/accounts and benchmark workers exist.

## Deployment boundary
Branch-only work. No merge, production deployment, live database mutation, payment action or production configuration change is authorized.
\n## Admin control authorization\n\n- Super Admin (`taskbuddy_role=admin`) may view and operate the scanner controls.\n- Department Admins receive scanner access only through a Founder-issued `scanner_operations` assignment, which grants `scanners.read` and `scanners.control`. Other departments do not inherit these permissions.\n- The Edge Function independently verifies the Supabase JWT, active Admin status and permission before every status, dispatch or cancellation request. Client-side visibility is not an authorization boundary.\n- The controller allow-lists the quality, security and Android workflows and pins dispatch to the implementation branch. It cannot dispatch arbitrary workflows or production deployment.\n- Required backend secret: `TASKBUDDY_GITHUB_ACTIONS_TOKEN`. It must never be exposed to browser code.\n- Individual Admin scanner runs pass a registered scanner ID to the quality workflow. Local scanners execute through the Master Meta-Scanner single-scanner mode; database/payment catalog scans select only their corresponding SQL file. Security CI remains a workflow-group run.\n- Manual control, Auto-Monitoring pause/resume and scan execution are implemented as branch code only; no live function deployment or secret configuration has occurred. The GitHub token needs Actions read/write and Variables read/write repository permissions.\n