#!/usr/bin/env node
/**
 * TaskBuddy Speed Booster — read-only static performance profiler.
 * Measures shipped HTML/JS/CSS source sizes and duplicate assets, then emits
 * ranked, actionable recommendations. It never rewrites files or tunes production.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP_ROOTS = ["apps/customer", "apps/partner", "apps/founder"];
const EXTENSIONS = new Set([".html", ".js", ".mjs", ".css"]);
const DEFAULT_BUDGETS = Object.freeze({
  totalSourceBytes: 5 * 1024 * 1024,
  totalJavaScriptBytes: 3 * 1024 * 1024,
  singleJavaScriptBytes: 350 * 1024,
  singleHtmlBytes: 300 * 1024,
});

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist" || entry.name === "build") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile() && EXTENSIONS.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

export function analyzeFiles(files, budgets = DEFAULT_BUDGETS) {
  const assets = files.map(file => {
    const buffer = fs.readFileSync(file);
    return {
      path: path.relative(ROOT, file).split(path.sep).join("/"),
      extension: path.extname(file).toLowerCase(),
      bytes: buffer.length,
      sha256: createHash("sha256").update(buffer).digest("hex"),
    };
  }).sort((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path));

  const totalSourceBytes = assets.reduce((sum, item) => sum + item.bytes, 0);
  const totalJavaScriptBytes = assets.filter(item => [".js", ".mjs"].includes(item.extension)).reduce((sum, item) => sum + item.bytes, 0);
  const duplicates = new Map();
  for (const item of assets) {
    if (!duplicates.has(item.sha256)) duplicates.set(item.sha256, []);
    duplicates.get(item.sha256).push(item.path);
  }
  const duplicateGroups = [...duplicates.values()].filter(group => group.length > 1);
  const recommendations = [];
  if (totalSourceBytes > budgets.totalSourceBytes) recommendations.push({ priority: "high", area: "overall payload", finding: "Total HTML/JS/CSS source exceeds the configured budget.", action: "Split large screens into lazy-loaded modules and remove unused source only after dependency and route tests." });
  if (totalJavaScriptBytes > budgets.totalJavaScriptBytes) recommendations.push({ priority: "high", area: "JavaScript payload", finding: "Combined JavaScript source exceeds the configured budget.", action: "Profile route-level imports, defer non-critical modules and verify tree-shaking before changing bundles." });
  for (const item of assets.filter(x => [".js", ".mjs"].includes(x.extension) && x.bytes > budgets.singleJavaScriptBytes)) {
    recommendations.push({ priority: "medium", area: item.path, finding: "Large JavaScript file: " + Math.round(item.bytes / 1024) + " KiB.", action: "Inspect module boundaries and split by feature; preserve existing auth, navigation and offline behavior." });
  }
  for (const item of assets.filter(x => x.extension === ".html" && x.bytes > budgets.singleHtmlBytes)) {
    recommendations.push({ priority: "medium", area: item.path, finding: "Large HTML document: " + Math.round(item.bytes / 1024) + " KiB.", action: "Move non-critical inline logic/styles into versioned assets and validate CSP, cache and startup flows." });
  }
  if (duplicateGroups.length) {
    recommendations.push({ priority: "low", area: "duplicate assets", finding: duplicateGroups.length + " identical file group(s) detected.", action: "Review whether duplicated www/source copies are intentionally synchronized before deduplicating; do not remove platform-required copies blindly." });
  }
  if (!recommendations.length) recommendations.push({ priority: "info", area: "baseline", finding: "No configured static payload budget was exceeded.", action: "Capture real-device startup and interaction timings before attempting further optimization." });

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    mode: "read-only-static-analysis",
    budgets,
    summary: { files: assets.length, totalSourceBytes, totalJavaScriptBytes, duplicateGroups: duplicateGroups.length, recommendations: recommendations.length },
    largestAssets: assets.slice(0, 15).map(({ path, extension, bytes }) => ({ path, extension, bytes })),
    duplicateGroups,
    recommendations,
    limitations: [
      "Static source sizes are not downloaded transfer sizes or runtime performance measurements.",
      "No Android device, network waterfall, memory, CPU, API latency or user interaction benchmark is performed.",
      "Recommendations require human review; this scanner never edits code or changes production settings."
    ]
  };
}

export function collectPerformanceSnapshot(root = ROOT) {
  const files = APP_ROOTS.flatMap(app => walk(path.join(root, app)));
  return analyzeFiles(files);
}

function main() {
  const report = collectPerformanceSnapshot();
  const outputDir = path.join(ROOT, ".taskbuddy-reports");
  fs.mkdirSync(outputDir, { recursive: true });
  const reportPath = path.join(outputDir, "speed-booster-latest.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  console.log("TaskBuddy Speed Booster — read-only static performance profile");
  console.log(JSON.stringify(report.summary, null, 2));
  for (const item of report.recommendations) console.log("[" + item.priority.toUpperCase() + "] " + item.area + ": " + item.finding + " → " + item.action);
  console.log("JSON report: " + path.relative(ROOT, reportPath));
  console.log("No files, database records, production settings or deployments were changed.");
  if (process.argv.includes("--strict") && report.recommendations.some(x => ["high", "medium"].includes(x.priority))) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
