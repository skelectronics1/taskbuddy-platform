# TaskBuddy Scanner Control Architecture

## Purpose
One controlled scanner system, with explicit coverage reporting. The Master Meta-Scanner orchestrates only registered, implemented, read-only local checks. It must never represent planned scanners as active.

## Components
- **Master Meta-Scanner:** validates the scanner registry, verifies required entrypoints, runs registered local scanners, isolates failures and reports exact scanner IDs/results.
- **Scanner Registry:** canonical list of implemented, planned and externally-run scanners.
- **Scheduled Watchtower (partially implemented):** a scheduled job inside `security.yml` checks recent quality/security workflow runs. It shares the security workflow's GitHub Actions failure domain and cannot detect that workflow failing to start.
- **External Sentinel (planned):** separate monitoring/failure domain that checks Watchtower and Meta-Scanner and uses an alternate alert route.
- **Admin Command Center (planned):** Founder/authorized Admin-only controls for Auto Scan, Run All, individual runs, pause/resume, history and alerts. All actions must be server-authorized and audited.
- **Central Diagnostics:** stores evidence, severity, feature/file/function references, timestamps and retest state.
- **Speed Booster (planned):** benchmark-first bottleneck analysis; recommendations and reversible test-environment changes only.

## Safety and reliability requirements
1. A scanner failure must not prevent other independent scanners from running.
2. Use per-scanner timeout, bounded retry, concurrency limits and duplicate-run protection when a durable scheduler is implemented.
3. Heartbeats must be independently checked; a process cannot be the sole verifier of its own health.
4. The current scheduled Watchtower is not independent because it shares the `security.yml` failure domain. The planned External Sentinel must use a genuinely separate scheduler/provider and alternate alert route. No finite design can guarantee detection if all external dependencies fail; report monitoring gaps explicitly.
5. Run All must show implemented, skipped, unavailable and failed scanners separately.
6. Automatic monitoring and full scans are distinct. Use event-driven checks and scheduled deep scans to avoid excessive load.
7. Scanner findings are evidence, not automatic proof of malicious intent. High-risk containment must be pre-authorized, reversible and audited.
8. No scanner may execute payments/refunds/payouts, mutate live data/RLS/Auth/Storage, deploy, merge, or change production settings.
9. All code fixes require owning-module tests and regression retests. No auto-repair of production code.
10. Never expose secrets, OTPs, tokens, payment credentials, KYC contents or personal data in logs or alerts.

## Current runnable integration
Run:
- `npm run scanner:all` — runs implemented local read-only scanners registered for the default safe run.
- `npm run scanner:run-all` — runs all implemented local scanners with a run command.

Database catalog SQL checks remain CI-only and require the masked `SUPABASE_DB_URL` secret. Security and APK scans remain in their GitHub Actions workflows. These are not silently counted as local runs.

## Explicitly not complete yet
Admin controls, true continuous scheduling, an independent Watchtower, External Sentinel, device UI automation, performance/load tests, uploaded-file quarantine malware scanning, live provider E2E and Speed Booster remain pending. The scheduled Watchtower job is only a partial workflow-freshness check.
