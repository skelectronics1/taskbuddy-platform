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
const registry = JSON.parse(fs.readFileSync(path.join(root, registryPath), "utf8"));
const requested = process.argv.includes("--all")
  ? registry.scanners.filter((s) => s.status === "implemented" && s.run)
  : registry.scanners.filter((s) => s.status === "implemented" && s.run && s.defaultRun !== false);

let failed = 0;
const results = [];
console.log("TaskBuddy Master Meta-Scanner — read-only local orchestration");
console.log("Mode: " + (process.argv.includes("--all") ? "RUN ALL IMPLEMENTED SCANNERS" : "DEFAULT SAFE SCAN"));
console.log("Registry version: " + registry.version);

for (const scanner of registry.scanners) {
  if (scanner.status !== "implemented") {
    console.log("[NOT-AVAILABLE] " + scanner.id + ": " + scanner.status + " — " + scanner.note);
  } else if (!scanner.run) {
    console.log("[EXTERNAL/CI] " + scanner.id + ": " + scanner.note);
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
  console.log("\n[RUN] " + scanner.name);
  const command = scanner.command || "node";
  const args = scanner.args || [scanner.entrypoint];
  const run = spawnSync(command, args, { cwd: root, stdio: "inherit", env: process.env, timeout: 10 * 60 * 1000 });
  const status = run.status === 0 ? "passed" : "failed";
  results.push({ id: scanner.id, status, exitCode: run.status, signal: run.signal || null });
  if (status === "passed") console.log("[PASS] " + scanner.id);
  else {
    failed++;
    console.error("[FAIL] " + scanner.id + " (exit=" + run.status + ", signal=" + (run.signal || "none") + ")");
  }
}

const unavailable = registry.scanners.filter((s) => s.status !== "implemented").length;
console.log("\n=== META-SCANNER SUMMARY ===");
console.log("Executed: " + results.length + " | Passed: " + results.filter((r) => r.status === "passed").length +
  " | Failed: " + failed + " | Not yet implemented: " + unavailable);
console.log("A scanner PASS means its registered checks passed; it does not certify complete security or production health.");
if (failed) process.exitCode = 1;
