#!/usr/bin/env node
/**
 * Strictly bounded GET-only performance probe.
 * Requires explicit approval and a dedicated test target; never runs against arbitrary production hosts by default.
 */
const target = process.env.TASKBUDDY_LOAD_TEST_TARGET || "";
if (!target || process.env.TASKBUDDY_LOAD_TEST_APPROVED !== "true") {
  console.log("[NOT_CONFIGURED] Set TASKBUDDY_LOAD_TEST_TARGET and TASKBUDDY_LOAD_TEST_APPROVED=true after approving a controlled test environment.");
  process.exit(0);
}
const url = new URL(target);
if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) throw new Error("Target must be a credential-free HTTPS URL without query or fragment.");
const requests = Math.min(50, Math.max(1, Number(process.env.TASKBUDDY_LOAD_TEST_REQUESTS || 20)));
const concurrency = Math.min(5, Math.max(1, Number(process.env.TASKBUDDY_LOAD_TEST_CONCURRENCY || 2)));
const timeoutMs = 8000;
const durations = [], statuses = [];
let next = 0;
async function worker() {
  while (true) {
    const index = next++;
    if (index >= requests) return;
    const started = performance.now();
    try {
      const response = await fetch(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(timeoutMs), headers: { "User-Agent": "TaskBuddy-Controlled-Load-Probe/1.0" } });
      statuses.push(response.status); durations.push(performance.now() - started); await response.body?.cancel();
    } catch { statuses.push(0); durations.push(performance.now() - started); }
  }
}
await Promise.all(Array.from({length: concurrency}, worker));
const sorted = [...durations].sort((a,b)=>a-b);
const percentile = p => sorted[Math.min(sorted.length-1, Math.ceil(sorted.length*p)-1)] || 0;
const failures = statuses.filter(s => s < 200 || s >= 400).length;
console.log(JSON.stringify({target:url.origin+url.pathname,requests,concurrency,failures,p50Ms:Math.round(percentile(.5)),p95Ms:Math.round(percentile(.95)),maxMs:Math.round(Math.max(...durations)),httpStatuses:statuses.reduce((a,s)=>(a[s]=(a[s]||0)+1,a),{})},null,2));
if (failures) process.exitCode = 1;
