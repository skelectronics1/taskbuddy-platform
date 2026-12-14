#!/usr/bin/env node
/**
 * External Sentinel: bounded HTTPS GET health checks for explicitly configured public endpoints.
 * No credentials, cookies, request bodies or mutation methods are used.
 */
const raw = process.env.TASKBUDDY_SENTINEL_URLS || "";
const urls = raw.split(/[\s,]+/).filter(Boolean);
if (!urls.length) {
  console.log("[NOT_CONFIGURED] Set TASKBUDDY_SENTINEL_URLS to comma-separated HTTPS health URLs.");
  process.exit(0);
}
if (urls.length > 20) throw new Error("External Sentinel accepts at most 20 URLs.");
const timeoutMs = Math.min(10000, Math.max(1000, Number(process.env.TASKBUDDY_SENTINEL_TIMEOUT_MS || 8000)));
let failed = 0;
for (const rawUrl of urls) {
  let url;
  try { url = new URL(rawUrl); } catch { console.error("[INVALID] " + rawUrl); failed++; continue; }
  if (url.protocol !== "https:" || url.username || url.password || url.search) {
    console.error("[BLOCKED] Only credential-free HTTPS URLs without query strings are allowed: " + url.origin + url.pathname);
    failed++; continue;
  }
  const started = Date.now();
  try {
    const response = await fetch(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(timeoutMs), headers: { "User-Agent": "TaskBuddy-External-Sentinel/1.0" } });
    const ms = Date.now() - started;
    const ok = response.status >= 200 && response.status < 400;
    console.log("[" + (ok ? "PASS" : "FAIL") + "] " + url.origin + url.pathname + " · HTTP " + response.status + " · " + ms + "ms");
    if (!ok) failed++;
    await response.body?.cancel();
  } catch (error) {
    failed++;
    console.error("[FAIL] " + url.origin + url.pathname + " · " + (error?.name === "TimeoutError" ? "timeout" : String(error?.message || error)));
  }
}
console.log("External Sentinel summary: " + (urls.length - failed) + "/" + urls.length + " endpoints healthy.");
if (failed) process.exitCode = 1;
