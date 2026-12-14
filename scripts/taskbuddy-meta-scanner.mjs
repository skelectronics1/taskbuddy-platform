#!/usr/bin/env node
/**
 * TaskBuddy Master Meta-Scanner (branch-safe orchestration foundation).
 * Runs only registered local read-only scanners. It never mutates Supabase,
 * payment state, source files, deployments, or production configuration.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const registryPath = "docs/architecture/SCANNER_REGISTRY.json";
const fail = (message) => {
  console.error("[REGISTRY-ERROR] " + message);
  process.exit(2);
};

let registry;
try {
  registry = JSON.parse(fs.readFileSync(path.join(root, registryPath), "utf8"));
} catch (error) {
  fail("Cannot read/parse " + registryPath + ": " + error.message);
}

if (!Number.isInteger(registry.version) || registry.version < 1 || !Array.isArray(registry.scanners)) {
  fail("Registry must contain a positive integer version and scanners array.");
}

const ids = new Set();
const allowedStatuses = new Set(["implemented", "planned"]);
for (const scanner of registry.scanners) {
  if (!scanner || typeof scanner !== "object") fail("Every scanner entry must be an object.");
  if (typeof scanner.id !== "string" || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(scanner.id)) {
    fail("Invalid scanner id: " + String(scanner.id));
  }
  if (ids.has(scanner.id)) fail("Duplicate scanner id: " + scanner.id);
  ids.add(scanner.id);
  if (!allowedStatuses.has(scanner.status)) fail(scanner.id + ": unsupported status " + String(scanner.status));
  if (typeof scanner.name !== "string" || !scanner.name.trim()) fail(scanner.id + ": name is required.");
  if (scanner.status === "implemented") {
    if (typeof scanner.entrypoint !== "string" || !scanner.entrypoint.trim()) {
      fail(scanner.id + ": implemented scanner requires an entrypoint.");
    }
    if (scanner.run === true) {
      if (scanner.command !== "node") fail(scanner.id + ": local runner only permits the node command.");
      if (!Array.isArray(scanner.args) || scanner.args.length === 0 || scanner.args[0] !== scanner.entrypoint) {
        fail(scanner.id + ": local runner args must begin with its registered entrypoint.");
      }
    } else if (scanner.run !== false) {
      fail(scanner.id + ": run must be explicitly true or false.");
    }
  } else if (scanner.run === true) {
    fail(scanner.id + ": planned scanner cannot be locally runnable.");
  }
  for (const file of [scanner.entrypoint, ...(scanner.requiredFiles || [])].filter(Boolean)) {
    if (path.isAbsolute(file) || file.split(/[\\/]/).includes("..")) {
      fail(scanner.id + ": unsafe repository path " + file);
    }
  }
}

const runAll = process.argv.includes("--all");
const requested = registry.scanners.filter((s) =>
  s.status === "implemented" && s.run === true && (runAll || s.defaultRun !== false)
);
const localIds = new Set(requested.map((s) => s.id));
const externallyRun = registry.scanners.filter((s) => s.status === "implemented" && s.run === false);
const unavailable = registry.scanners.filter((s) => s.status === "planned");

let failed = 0;
const results = [];
console.log("TaskBuddy Master Meta-Scanner — read-only local orchestration");
console.log("Mode: " + (runAll ? "RUN ALL IMPLEMENTED LOCAL SCANNERS" : "DEFAULT SAFE SCAN"));
console.log("Registry version: " + registry.version);
console.log("Registry validation: PASS (" + registry.scanners.length + " unique scanner IDs)");

for (const scanner of registry.scanners) {
  if (scanner.status === "planned") {
    console.log("[NOT-AVAILABLE] " + scanner.id + ": " + (scanner.note || "Implementation pending."));
  } else if (scanner.run === false) {
    console.log("[EXTERNAL/CI] " + scanner.id + ": " + (scanner.note || "Executed outside the local Meta-Scanner."));
  } else if (!localIds.has(scanner.id)) {
    console.log("[SKIPPED] " + scanner.id + ": excluded from the default safe scan.");
  }
}

for (const scanner of requested) {
  const missing = [scanner.entrypoint, ...(scanner.requiredFiles || [])]
    .filter((file) => !fs.existsSync(path.join(root, file)));
  if (missing.length) {
    failed++;
    results.push({ id: scanner.id, status: "failed", reason: "missing files", missing });
    console.error("[FAIL] " + scanner.id + ": missing " + missing.join(", "));
    continue;
  }
  console.log("\\n[RUN] " + scanner.name);
  const run = spawnSync(scanner.command, scanner.args, {
    cwd: root, stdio: "inherit", env: process.env, timeout: 10 * 60 * 1000
  });
  if (run.error) {
    failed++;
    results.push({ id: scanner.id, status: "failed", reason: run.error.message });
    console.error("[FAIL] " + scanner.id + ": " + run.error.message);
    continue;
  }
  const status = run.status === 0 ? "passed" : "failed";
  results.push({ id: scanner.id, status, exitCode: run.status, signal: run.signal || null });
  if (status === "passed") console.log("[PASS] " + scanner.id);
  else {
    failed++;
    console.error("[FAIL] " + scanner.id + " (exit=" + run.status + ", signal=" + (run.signal || "none") + ")");
  }
}

console.log("\\n=== META-SCANNER SUMMARY ===");
console.log("Executed: " + results.length + " | Passed: " + results.filter((r) => r.status === "passed").length +
  " | Failed: " + failed + " | External/CI: " + externallyRun.length + " | Planned: " + unavailable.length);
console.log("A scanner PASS means its registered checks passed; it does not certify complete security or production health.");
if (failed) process.exitCode = 1;
