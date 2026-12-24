#!/usr/bin/env node
/**
 * TaskBuddy Master Meta-Scanner.
 * Coordinates registered read-only scanners with dependency ordering,
 * duplicate-run exclusion, fault isolation and a durable JSON report.
 */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { validateRegistry, createExecutionPlan, executePlan, writeReport } from "./taskbuddy-scanner-coordinator.mjs";

const root = process.cwd();
const registryPath = path.join(root, "docs/architecture/SCANNER_REGISTRY.json");
let registry;
try { registry = JSON.parse(fs.readFileSync(registryPath, "utf8")); }
catch (error) { console.error("[REGISTRY-ERROR] Cannot read registry: " + error.message); process.exit(2); }

const errors = validateRegistry(registry);
if (errors.length) {
  for (const error of errors) console.error("[REGISTRY-ERROR] " + error);
  process.exit(2);
}
const runAll = process.argv.includes("--all");
const scannerArg = process.argv.indexOf("--scanner");
const requestedIds = scannerArg >= 0 ? [process.argv[scannerArg + 1]].filter(Boolean) : [];
const dryRun = process.argv.includes("--dry-run");
let plan;
try { plan = createExecutionPlan(registry, { runAll, requestedIds }); }
catch (error) { console.error("[PLAN-ERROR] " + error.message); process.exit(2); }

console.log("TaskBuddy Master Meta-Scanner — coordinated read-only orchestration");
console.log("Mode: " + (requestedIds.length ? "INDIVIDUAL SCANNER" : runAll ? "RUN ALL IMPLEMENTED LOCAL SCANNERS" : "DEFAULT SAFE SCAN"));
console.log("Registry validation: PASS (" + registry.scanners.length + " unique IDs)");
console.log("Execution order: " + (plan.ordered.map((s) => s.id).join(" -> ") || "none"));
console.log("Coordination: sequential execution, dependency gates, exclusive global run lock and per-resource locks.");
if (dryRun) {
  console.log("Dry run: no scanner was executed.");
  console.log("External/CI: " + plan.external.length + " | Not available: " + plan.unavailable.length);
  process.exit(0);
}
const runId = randomUUID();
const report = await executePlan(plan, { root, runId });
const reportPath = writeReport(report, root);
console.log("\n=== MASTER SCANNER SUMMARY ===");
console.log(JSON.stringify(report.summary));
console.log("JSON report: " + path.relative(root, reportPath));
console.log("A PASS confirms only the registered checks; it is not a guarantee of complete app/security health.");
if (report.summary.failed) process.exitCode = 1;
