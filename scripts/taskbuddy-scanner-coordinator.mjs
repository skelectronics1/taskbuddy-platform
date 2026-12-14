#!/usr/bin/env node
/**
 * TaskBuddy scanner coordinator.
 * Deterministic dependency ordering, exclusive run lock, resource-lock validation,
 * fault isolation, bounded timeout, per-scanner results and machine-readable report.
 * Scanners are read-only; this coordinator never repairs or deploys.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

export function validateRegistry(registry) {
  const errors = [];
  if (!Number.isInteger(registry?.version) || registry.version < 1 || !Array.isArray(registry.scanners)) {
    return ["Registry must contain a positive integer version and scanners array."];
  }
  const byId = new Map();
  for (const scanner of registry.scanners) {
    if (!scanner || typeof scanner !== "object") { errors.push("Every scanner entry must be an object."); continue; }
    if (typeof scanner.id !== "string" || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(scanner.id)) errors.push("Invalid scanner id: " + String(scanner.id));
    if (byId.has(scanner.id)) errors.push("Duplicate scanner id: " + scanner.id);
    byId.set(scanner.id, scanner);
    if (!["implemented", "planned"].includes(scanner.status)) errors.push(scanner.id + ": invalid status.");
    if (typeof scanner.name !== "string" || !scanner.name.trim()) errors.push(scanner.id + ": name is required.");
    if (scanner.status === "implemented" && (!scanner.entrypoint || typeof scanner.entrypoint !== "string")) errors.push(scanner.id + ": implemented scanner requires an entrypoint.");
    if (scanner.run === true && (scanner.command !== "node" || !Array.isArray(scanner.args) || scanner.args[0] !== scanner.entrypoint)) errors.push(scanner.id + ": local runner only permits node with the registered entrypoint as args[0].");
    if (scanner.status === "planned" && scanner.run === true) errors.push(scanner.id + ": planned scanner cannot be runnable.");
    if (scanner.status === "implemented" && typeof scanner.run !== "boolean") errors.push(scanner.id + ": run must be explicitly true or false.");
    for (const file of [scanner.entrypoint, ...(scanner.requiredFiles || [])].filter(Boolean)) {
      if (path.isAbsolute(file) || file.split(/[\\/]/).includes("..")) errors.push(scanner.id + ": unsafe repository path " + file);
    }
    for (const group of scanner.resourceGroups || []) {
      if (typeof group !== "string" || !/^[a-z0-9][a-z0-9:_-]{1,63}$/.test(group)) errors.push(scanner.id + ": invalid resource group " + String(group));
    }
    if (scanner.dependsOn && !Array.isArray(scanner.dependsOn)) errors.push(scanner.id + ": dependsOn must be an array.");
  }
  for (const scanner of registry.scanners) {
    for (const dependency of scanner.dependsOn || []) {
      if (!byId.has(dependency)) errors.push(scanner.id + ": unknown dependency " + dependency);
      else if (byId.get(dependency).status !== "implemented") errors.push(scanner.id + ": dependency is not implemented: " + dependency);
    }
  }
  return errors;
}

export function createExecutionPlan(registry, { runAll = false, requestedIds = [] } = {}) {
  const byId = new Map(registry.scanners.map((s) => [s.id, s]));
  const selected = new Set();
  const unavailable = registry.scanners.filter((s) => s.status === "planned").map((s) => ({ id: s.id, status: "not_available", reason: s.note || "Implementation pending." }));
  const external = registry.scanners.filter((s) => s.status === "implemented" && s.run === false).map((s) => ({ id: s.id, status: "external", reason: s.note || "Runs outside the local coordinator." }));
  const addWithDependencies = (id) => {
    const scanner = byId.get(id);
    if (!scanner) throw new Error("Unknown scanner requested: " + id);
    if (scanner.status !== "implemented" || scanner.run !== true) throw new Error("Scanner is not locally runnable: " + id);
    if (selected.has(id)) return;
    selected.add(id);
    for (const dependency of scanner.dependsOn || []) {
      const dep = byId.get(dependency);
      if (dep?.run === true) addWithDependencies(dependency);
      else throw new Error(id + ": dependency is not locally runnable: " + dependency);
    }
  };
  if (requestedIds.length) requestedIds.forEach(addWithDependencies);
  else registry.scanners.filter((s) => s.status === "implemented" && s.run === true && (runAll || s.defaultRun !== false)).forEach((s) => addWithDependencies(s.id));

  const ordered = [];
  const temporary = new Set(), permanent = new Set();
  const visit = (id) => {
    if (permanent.has(id)) return;
    if (temporary.has(id)) throw new Error("Dependency cycle detected at scanner: " + id);
    temporary.add(id);
    const scanner = byId.get(id);
    for (const dep of scanner.dependsOn || []) if (selected.has(dep)) visit(dep);
    temporary.delete(id); permanent.add(id); ordered.push(scanner);
  };
  for (const id of selected) visit(id);
  return { ordered, external, unavailable };
}

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === "EPERM"; }
}

function acquireLock(root, runId) {
  const lockPath = path.join(root, ".taskbuddy-scanner.lock");
  const acquire = () => {
    const fd = fs.openSync(lockPath, "wx", 0o600);
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, runId, startedAt: new Date().toISOString() }));
    return () => { try { fs.closeSync(fd); } catch {} try { fs.unlinkSync(lockPath); } catch {} };
  };
  try { return acquire(); }
  catch (error) {
    if (error.code !== "EEXIST") throw error;
    try {
      const current = JSON.parse(fs.readFileSync(lockPath, "utf8"));
      if (pidAlive(current.pid)) throw new Error("Another scanner run is active (run " + (current.runId || "unknown") + ").");
      fs.unlinkSync(lockPath);
      return acquire();
    } catch (readError) {
      if (readError.message?.startsWith("Another scanner run")) throw readError;
      throw new Error("Scanner lock exists and could not be safely reclaimed: " + readError.message);
    }
  }
}

function runChild(scanner, root, timeoutMs) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(scanner.command, scanner.args, { cwd: root, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "", timedOut = false;
    child.stdout.on("data", (chunk) => { stdout += chunk.toString(); process.stdout.write(chunk); });
    child.stderr.on("data", (chunk) => { stderr += chunk.toString(); process.stderr.write(chunk); });
    const timer = setTimeout(() => { timedOut = true; child.kill("SIGTERM"); }, timeoutMs);
    child.on("error", (error) => { clearTimeout(timer); resolve({ status: "failed", reason: error.message, durationMs: Date.now() - started, stdout, stderr }); });
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      resolve({ status: code === 0 && !timedOut ? "passed" : "failed", exitCode: code, signal, timedOut, durationMs: Date.now() - started, stdout, stderr, ...(timedOut ? { reason: "timeout" } : {}) });
    });
  });
}

export async function executePlan(plan, { root = process.cwd(), timeoutMs = 10 * 60 * 1000, runId = randomUUID() } = {}) {
  const startedAt = new Date().toISOString();
  const release = acquireLock(root, runId);
  const results = [];
  const statuses = new Map();
  const resourceOwners = new Map();
  try {
    for (const scanner of plan.ordered) {
      const failedDependency = (scanner.dependsOn || []).find((id) => statuses.get(id) !== "passed");
      if (failedDependency) {
        const result = { id: scanner.id, status: "skipped", reason: "dependency did not pass: " + failedDependency };
        results.push(result); statuses.set(scanner.id, "skipped"); continue;
      }
      const groups = scanner.resourceGroups || [];
      const conflict = groups.find((group) => resourceOwners.has(group));
      if (conflict) {
        const result = { id: scanner.id, status: "skipped", reason: "resource lock conflict: " + conflict };
        results.push(result); statuses.set(scanner.id, "skipped"); continue;
      }
      for (const group of groups) resourceOwners.set(group, scanner.id);
      const missing = [scanner.entrypoint, ...(scanner.requiredFiles || [])].filter((file) => !fs.existsSync(path.join(root, file)));
      let result;
      if (missing.length) result = { id: scanner.id, status: "failed", reason: "missing files", missing };
      else {
        console.log("\n[RUN] " + scanner.name + " (" + scanner.id + ")");
        result = { id: scanner.id, ...(await runChild(scanner, root, Math.min(timeoutMs, scanner.timeoutMs || timeoutMs))) };
      }
      results.push(result); statuses.set(scanner.id, result.status);
      for (const group of groups) resourceOwners.delete(group);
      console.log("[" + result.status.toUpperCase() + "] " + scanner.id);
    }
  } finally { release(); }
  const all = [...results, ...plan.external, ...plan.unavailable];
  return {
    schemaVersion: 1, runId, startedAt,
    host: os.platform(), node: process.version,
    summary: {
      executed: results.length,
      passed: results.filter((r) => r.status === "passed").length,
      failed: results.filter((r) => r.status === "failed").length,
      skipped: results.filter((r) => r.status === "skipped").length,
      external: plan.external.length,
      unavailable: plan.unavailable.length
    },
    results: all,
    safety: { readOnly: true, autoRepair: false, databaseMutation: false, financialActions: false, merge: false, deployment: false }
  };
}

export function writeReport(report, root = process.cwd()) {
  const reportPath = process.env.TASKBUDDY_SCANNER_REPORT || path.join(root, ".taskbuddy-reports", "latest.json");
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  if (process.env.GITHUB_STEP_SUMMARY) {
    const s = report.summary;
    const lines = [
      "## TaskBuddy Master Scanner Report",
      "",
      "| Run | Executed | Passed | Failed | Skipped | External | Not available |",
      "|---|---:|---:|---:|---:|---:|---:|",
      "| " + report.runId + " | " + s.executed + " | " + s.passed + " | " + s.failed + " | " + s.skipped + " | " + s.external + " | " + s.unavailable + " |",
      "",
      "| Scanner | Status | Reason |",
      "|---|---|---|",
      ...report.results.map((r) => "| " + r.id + " | " + r.status + " | " + String(r.reason || "").replaceAll("|", "\\|") + " |"),
      "",
      "Read-only scan. No auto-repair, live database mutation, financial action, merge or deployment."
    ];
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
  }
  return reportPath;
}
