import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = new Set([
  "https://taskbuddy-founder-private.pages.dev",
  "https://3872ae21.taskbuddy-founder-private.pages.dev",
  "https://taskbuddy-platform.pages.dev",
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
]);
const OWNER = "skelectronics1";
const REPO = "taskbuddy-platform";
const REF = "rules-alignment-implementation";
const WORKFLOWS: Record<string, string> = {
  quality: "taskbuddy-quality-gates.yml",
  security: "security.yml",
  android: "android-debug-build.yml",
  sentinel: "taskbuddy-external-sentinel.yml",
  performance: "taskbuddy-performance-probe.yml",
};
const SCANNER_WORKFLOW: Record<string, string> = {
  "repository-doctor": "quality",
  "quality-gates": "quality",
  "payment-safety": "quality",
  "supabase-connection": "quality",
  "gap-register-integrity": "quality",
  "database-catalog": "quality",
  "payment-catalog": "quality",
  "security-ci": "security",
  "watchtower": "security",
  "external-sentinel": "sentinel",
  "performance-load": "performance",
  "speed-booster": "quality",
};

const json = (body: unknown, status: number, origin: string | null) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": origin && ORIGINS.has(origin) ? origin : "https://taskbuddy-founder-private.pages.dev",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  },
});

async function github(token: string, path: string, method = "GET", payload?: unknown) {
  const response = await fetch("https://api.github.com/repos/" + OWNER + "/" + REPO + path, {
    method,
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(method !== "GET" && method !== "DELETE" ? { "Content-Type": "application/json" } : {}),
    },
    ...(method !== "GET" && method !== "DELETE" ? { body: JSON.stringify(payload ?? { ref: REF }) } : {}),
  });
  if (!response.ok && response.status !== 204) {
    const body = await response.text();
    const error = new Error("GitHub Actions request failed (" + response.status + "): " + body.slice(0, 300));
    (error as any).status = response.status;
    throw error;
  }
  return response.status === 204 ? null : await response.json();
}

function errorStatus(error: unknown): number | null {
  return typeof error === "object" && error !== null && "status" in error
    ? Number((error as any).status) : null;
}
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "GitHub request failed.";
}

// Workflow files must exist on the repository's default branch for GitHub's
// workflow-dispatch API. Checking this separately avoids treating an absent
// optional workflow as a failure of the entire scanner dashboard.
async function workflowAvailability(token: string, file: string) {
  try {
    const meta = await github(token, "/actions/workflows/" + encodeURIComponent(file));
    return { available: meta?.state === "active", workflow_id: meta?.id ?? null, state: meta?.state ?? "unknown", reason: meta?.state === "active" ? null : "Workflow exists but is not active on the repository default branch." };
  } catch (error) {
    if (errorStatus(error) === 404) {
      return { available: false, workflow_id: null, state: "missing", reason: "Workflow file is not available on the repository default branch yet." };
    }
    return { available: false, workflow_id: null, state: "error", reason: errorMessage(error) };
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: {
    "Access-Control-Allow-Origin": origin && ORIGINS.has(origin) ? origin : "https://taskbuddy-founder-private.pages.dev",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin"
  }});
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (origin && !ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403, origin);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const authorization = req.headers.get("Authorization");
    if (!url || !anon || !authorization?.startsWith("Bearer ")) return json({ error: "Authenticated Admin session required." }, 401, origin);
    const auth = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await auth.auth.getUser(authorization.slice(7));
    if (error || !data.user) return json({ error: "Admin session could not be verified." }, 401, origin);

    const user = data.user;
    const role = String(user.app_metadata?.taskbuddy_role ?? "");
    const active = role === "admin" || (role === "department_admin" && user.app_metadata?.taskbuddy_admin_status === "active");
    const permissions = Array.isArray(user.app_metadata?.taskbuddy_permissions) ? user.app_metadata.taskbuddy_permissions : [];
    if (!active) return json({ error: "Active Admin permission required." }, 403, origin);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "status");
    const canRead = role === "admin" || permissions.includes("scanners.read") || permissions.includes("scanners.control") || permissions.includes("diagnostics.read");
    const canControl = role === "admin" || permissions.includes("scanners.control");
    if (action === "status") {
      if (!canRead) return json({ error: "Scanner read permission required." }, 403, origin);
    } else if (!canControl) {
      return json({ error: "Scanner control permission has not been delegated to this Admin." }, 403, origin);
    }

    const token = Deno.env.get("TASKBUDDY_GITHUB_ACTIONS_TOKEN");
    if (!token) return json({
      success: false, configured: false,
      error: "Scanner control backend is not connected yet. Configure TASKBUDDY_GITHUB_ACTIONS_TOKEN in Supabase Edge Function secrets with repository Actions read/write and Variables read/write permissions.",
      requiredSecret: "TASKBUDDY_GITHUB_ACTIONS_TOKEN", branch: REF
    }, 503, origin);
    const githubToken: string = token;

    async function readAutoMonitoring() {
      try {
        const variable = await github(githubToken, "/actions/variables/TASKBUDDY_AUTO_MONITORING");
        return { enabled: String(variable.value).toLowerCase() !== "false", configurable: true, error: null };
      } catch (error) {
        const status = errorStatus(error);
        if (status === 404) return { enabled: true, configurable: true, error: null };
        if (status === 403) return { enabled: true, configurable: false, error: "GitHub token lacks repository Variables read permission." };
        return { enabled: true, configurable: false, error: errorMessage(error) };
      }
    }

    if (action === "set_auto_monitoring") {
      if (typeof body.enabled !== "boolean") return json({ error: "enabled must be a boolean." }, 400, origin);
      const value = body.enabled ? "true" : "false";
      let exists = false;
      try { await github(githubToken, "/actions/variables/TASKBUDDY_AUTO_MONITORING"); exists = true; }
      catch (error) {
        if (errorStatus(error) !== 404) throw error;
      }
      if (exists) await github(githubToken, "/actions/variables/TASKBUDDY_AUTO_MONITORING", "PATCH", { value });
      else await github(githubToken, "/actions/variables", "POST", { name: "TASKBUDDY_AUTO_MONITORING", value });
      return json({ success: true, enabled: body.enabled, message: body.enabled ? "Scheduled Auto-Monitoring resumed. PR/push/manual scans remain available." : "Scheduled Auto-Monitoring paused. PR/push/manual scans remain available." }, 200, origin);
    }

    if (action === "status") {
      const [monitoring, workflows] = await Promise.all([
        readAutoMonitoring(),
        Promise.all(Object.entries(WORKFLOWS).map(async ([key, file]) => {
          const availability = await workflowAvailability(githubToken, file);
          if (!availability.available) {
            return { key, workflow: file, ...availability, runs: [], telemetry_error: availability.reason };
          }
          try {
            const result = await github(githubToken, "/actions/workflows/" + encodeURIComponent(file) + "/runs?branch=" + encodeURIComponent(REF) + "&per_page=5");
            const recentRuns = (result.workflow_runs ?? []).slice(0, 5);
            const runs = await Promise.all(recentRuns.map(async (run: any, index: number) => {
              let jobs: any[] = [];
              if (index < 3) {
                try {
                  const jobResult = await github(githubToken, "/actions/runs/" + run.id + "/jobs?per_page=100");
                  jobs = (jobResult.jobs ?? []).map((job: any) => ({
                    id: job.id, name: job.name, status: job.status, conclusion: job.conclusion,
                    started_at: job.started_at, completed_at: job.completed_at,
                    steps: (job.steps ?? []).map((step: any) => ({
                      name: step.name, status: step.status, conclusion: step.conclusion,
                      number: step.number, started_at: step.started_at, completed_at: step.completed_at
                    }))
                  }));
                } catch (error) {
                  jobs = [];
                  run.jobs_error = errorMessage(error);
                }
              }
              return {
                id: run.id, name: run.name, status: run.status, conclusion: run.conclusion,
                event: run.event, created_at: run.created_at, updated_at: run.updated_at,
                html_url: run.html_url, head_sha: run.head_sha, jobs
              };
            }));
            return { key, workflow: file, ...availability, runs, telemetry_error: null };
          } catch (error) {
            return { key, workflow: file, ...availability, runs: [], telemetry_error: errorMessage(error) };
          }
        }))
      ]);
      const unavailable = workflows.filter((item: any) => !item.available || item.telemetry_error);
      return json({
        success: true, configured: true, branch: REF, workflows,
        autoMonitoringEnabled: monitoring.enabled,
        autoMonitoringConfigurable: monitoring.configurable,
        autoMonitoringError: monitoring.error,
        degraded: unavailable.length > 0 || !!monitoring.error,
        unavailableWorkflows: unavailable.map((item: any) => ({ key: item.key, workflow: item.workflow, reason: item.telemetry_error ?? item.reason }))
      }, 200, origin);
    }

    async function hasActiveRun(file: string) {
      const availability = await workflowAvailability(githubToken, file);
      if (!availability.available) return { active: false, availability };
      try {
        const result = await github(githubToken, "/actions/workflows/" + encodeURIComponent(file) + "/runs?branch=" + encodeURIComponent(REF) + "&per_page=20");
        return {
          active: (result.workflow_runs ?? []).some((run: any) => ["queued", "in_progress", "waiting", "requested"].includes(String(run.status))),
          availability
        };
      } catch (error) {
        return {
          active: false,
          availability: { ...availability, available: false, state: "error", reason: errorMessage(error) }
        };
      }
    }

    if (action === "run_all") {
      const preflight = await Promise.all(Object.values(WORKFLOWS).map(async file => ({ file, ...(await hasActiveRun(file)) })));
      const active = preflight.filter(item => item.active).map(item => item.file);
      if (active.length) return json({ success: false, error: "One or more available scanner workflows are already running. No new scan was started.", active_workflows: active }, 409, origin);

      const available = preflight.filter(item => item.availability.available);
      const unavailable = preflight.filter(item => !item.availability.available).map(item => ({ workflow: item.file, reason: item.availability.reason }));
      if (!available.length) return json({ success: false, error: "No scanner workflows are currently available on the repository default branch.", dispatched: [], unavailable }, 424, origin);

      const results: Array<{ workflow: string; status: string; error?: string }> = [];
      for (const item of available) {
        try {
          await github(githubToken, "/actions/workflows/" + encodeURIComponent(item.file) + "/dispatches", "POST", { ref: REF });
          results.push({ workflow: item.file, status: "queued" });
        } catch (error) {
          results.push({ workflow: item.file, status: "failed", error: errorMessage(error) });
        }
      }
      const queued = results.filter(item => item.status === "queued").map(item => item.workflow);
      const failed = results.filter(item => item.status === "failed");
      return json({
        success: queued.length > 0 && failed.length === 0,
        partial: failed.length > 0,
        message: failed.length ? "Some available workflows were queued; others failed. Review each result before retrying." : "All available scanner workflows were queued. Workflows not yet present on the default branch were safely skipped.",
        dispatched: queued, results, unavailable, branch: REF
      }, failed.length ? 207 : 200, origin);
    }

    if (action === "run_one") {
      const scannerId = String(body.scanner_id ?? "");
      const key = SCANNER_WORKFLOW[scannerId];
      if (!key) return json({ error: "This scanner is not individually runnable from Admin yet.", scanner_id: scannerId }, 400, origin);
      const file = WORKFLOWS[key];
      const check = await hasActiveRun(file);
      if (!check.availability.available) return json({
        success: false, error: "This scanner workflow is not available on the repository default branch yet; no scan was started.",
        scanner_id: scannerId, workflow: file, reason: check.availability.reason
      }, 424, origin);
      if (check.active) return json({ error: "This scanner workflow is already running. Refresh status before retrying.", scanner_id: scannerId, workflow: file }, 409, origin);
      await github(githubToken, "/actions/workflows/" + encodeURIComponent(file) + "/dispatches", "POST", key === "quality" ? { ref: REF, inputs: { scanner_id: scannerId } } : { ref: REF });
      return json({ success: true, message: key === "quality" ? "Selected scanner queued." : "Security workflow queued.", scanner_id: scannerId, workflow: file, branch: REF }, 200, origin);
    }

    if (action === "cancel_run") {
      const runId = Number(body.run_id);
      if (!Number.isSafeInteger(runId) || runId <= 0) return json({ error: "Invalid workflow run ID." }, 400, origin);
      const run = await github(githubToken, "/actions/runs/" + runId);
      const allowedPaths = new Set(Object.values(WORKFLOWS).map(file => ".github/workflows/" + file));
      if (!allowedPaths.has(String(run.path ?? "")) || String(run.head_branch ?? "") !== REF) {
        return json({ error: "This run is outside the approved TaskBuddy scanner branch/workflows." }, 403, origin);
      }
      const response = await fetch("https://api.github.com/repos/" + OWNER + "/" + REPO + "/actions/runs/" + runId + "/cancel", {
        method: "POST", headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }
      });
      if (!response.ok && response.status !== 202) throw new Error("GitHub could not cancel this run (" + response.status + ").");
      return json({ success: true, message: "Cancellation requested.", run_id: runId }, 200, origin);
    }

    return json({ error: "Unsupported scanner action." }, 400, origin);
  } catch (error) {
    return json({ error: errorMessage(error) }, 500, origin);
  }
});
