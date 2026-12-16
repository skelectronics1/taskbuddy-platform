# Scanner test prerequisites

These runners are intentionally fail-closed and do not silently claim a production integration.

## External Sentinel
- Configure `TASKBUDDY_SENTINEL_URLS` as comma-separated, credential-free HTTPS health endpoints.
- The runner uses GET only, at most 20 URLs, and an 8-second default timeout.
- A dedicated alert route (GitHub issue/notification destination) and independent scheduler are still required before it is an independent failure-domain monitor.

## Performance / Load
- Use a dedicated staging or benchmark environment only.
- Set `TASKBUDDY_LOAD_TEST_TARGET` and explicitly set `TASKBUDDY_LOAD_TEST_APPROVED=true`.
- Hard limits: 50 GET requests, concurrency 5, 8-second request timeout. No credentials or request bodies.
- This is a bounded smoke benchmark, not a full stress test or production capacity certification.

## Upload Malware Quarantine
- Set `TASKBUDDY_QUARANTINE_SCAN_DIR` to a private staging directory and install ClamAV.
- The runner scans files in place and never promotes, deletes, or moves them.
- Production readiness additionally requires a private Supabase Storage quarantine bucket, upload metadata lifecycle, service-side worker, clean-result promotion, rejection handling, and audited access policies. No production bucket or RLS policy is changed by this patch.

## Android UI / Device E2E
- Requires a maintained emulator/device matrix, stable non-production test accounts, deterministic test data, and an instrumented UI automation suite.
- APK compilation and malware scanning are not equivalent to end-to-end UI coverage. Keep this scanner unavailable until those tests exist.
