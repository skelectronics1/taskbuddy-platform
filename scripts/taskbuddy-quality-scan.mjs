#!/usr/bin/env node
/**
 * TaskBuddy quality scanner. Read-only: never edits source, database or deployments.
 * Checks local imports, app HTML assets, feature ownership paths and migration naming.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
let errors = 0;
let warnings = 0;
const pass = (message) => console.log("[PASS] " + message);
const fail = (message) => { errors++; console.error("[FAIL] " + message); };
const warn = (message) => { warnings++; console.warn("[WARN] " + message); };
const exists = (file) => fs.existsSync(path.join(root, file));
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const ignored = new Set(["node_modules", ".git", "dist", "build", "android", "ios", "www", ".next", "coverage"]);
const sourceExt = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx"]);

function walk(dir, output = []) {
  const absolute = path.join(root, dir);
  if (!fs.existsSync(absolute)) return output;
  for (const item of fs.readdirSync(absolute, { withFileTypes: true })) {
    const relative = path.posix.join(dir, item.name);
    if (item.isDirectory()) {
      if (!ignored.has(item.name)) walk(relative, output);
    } else if (item.isFile()) output.push(relative);
  }
  return output;
}

function resolveLocalImport(fromFile, specifier) {
  const base = path.resolve(root, path.dirname(fromFile), specifier);
  const candidates = [base, ...[...sourceExt, ".json", ".css"].map((ext) => base + ext),
    ...[...sourceExt].map((ext) => path.join(base, "index" + ext))];
  return candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
}

const sourceFiles = [
  ...walk("apps").filter((file) => sourceExt.has(path.extname(file)) && !file.split("/").includes("www")),
  ...walk("scripts").filter((file) => sourceExt.has(path.extname(file))),
  ...walk("supabase/functions").filter((file) => sourceExt.has(path.extname(file))),
];
let importCount = 0;
for (const file of sourceFiles) {
  const source = read(file);
  const patterns = [
    /\b(?:import|export)\s+(?:[^"'()]*?\s+from\s*)?["'](\.\.?\/[^"']+)["']/g,
    /\bimport\s*\(\s*["'](\.\.?\/[^"']+)["']\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      importCount++;
      const specifier = match[1];
      if (!resolveLocalImport(file, specifier)) {
        const line = source.slice(0, match.index).split("\n").length;
        fail("Unresolved local import: " + file + ":" + line + " -> " + specifier);
      }
    }
  }
}
pass("Checked " + importCount + " relative imports across " + sourceFiles.length + " source files");

let htmlReferences = 0;
for (const app of ["customer", "partner", "founder"]) {
  for (const htmlFile of [`apps/${app}/index.html`, `apps/${app}/www/index.html`]) {
    if (!exists(htmlFile)) { fail("Missing app entry point: " + htmlFile); continue; }
    const html = read(htmlFile);
    const tags = html.match(/<(?:script|link)\b[^>]*>/gi) || [];
    for (const tag of tags) {
      const isScript = /^<script\b/i.test(tag);
      const isStylesheet = /^<link\b/i.test(tag) && /rel\s*=\s*["']stylesheet["']/i.test(tag);
      if (!isScript && !isStylesheet) continue;
      const attr = tag.match(isScript ? /\bsrc\s*=\s*["']([^"']+)["']/i : /\bhref\s*=\s*["']([^"']+)["']/i);
      if (!attr) continue;
      const value = attr[1].trim();
      if (!value || /^(?:[a-z]+:|\/\/|#)/i.test(value)) continue;
      htmlReferences++;
      const clean = value.split(/[?#]/, 1)[0];
      const resolved = clean.startsWith("/")
        ? path.join(root, "apps", app, clean.slice(1))
        : path.resolve(root, path.dirname(htmlFile), clean);
      if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
        const line = html.slice(0, html.indexOf(tag)).split("\n").length;
        fail("Missing local " + (isScript ? "script" : "stylesheet") + ": " + htmlFile + ":" + line + " -> " + value);
      }
    }
  }
}
pass("Checked " + htmlReferences + " local script/stylesheet references in Customer, Partner and Founder entry points");

const indexPath = "docs/architecture/FEATURE_MODULE_INDEX.json";
if (!exists(indexPath)) fail("Missing feature ownership index: " + indexPath);
else {
  let index;
  try { index = JSON.parse(read(indexPath)); }
  catch { fail("Feature ownership index is invalid JSON"); }
  if (index?.features) {
    let ownedPaths = 0;
    for (const [feature, entry] of Object.entries(index.features)) {
      if (!entry.owner || !Array.isArray(entry.paths) || !Array.isArray(entry.backend)) {
        fail("Invalid ownership metadata for feature: " + feature);
        continue;
      }
      for (const file of [...entry.paths, ...entry.backend]) {
        ownedPaths++;
        if (file.startsWith("/") || file.split("/").includes("..")) fail("Unsafe feature path: " + feature + " -> " + file);
        else if (!exists(file)) fail("Feature index points to missing file: " + feature + " -> " + file);
      }
    }
    pass("Validated " + ownedPaths + " owned feature source/backend paths");
  }
}

const migrationDir = "supabase/migrations";
const migrations = walk(migrationDir).filter((file) => file.endsWith(".sql"));
const versions = new Map();
const knownLegacyDuplicateVersions = {
  "20261212170000": [
    "20261212170000_taskbuddy_cashfree_sandbox_payment_orders.sql",
    "20261212170000_taskbuddy_partner_granular_feature_gates.sql",
  ],
  "20261212171000": [
    "20261212171000_require_admin_approved_provider_rc_for_two_wheeler_pickup_drop.sql",
    "20261212171000_taskbuddy_partner_offer_privacy.sql",
  ],
  "20261212172000": [
    "20261212172000_taskbuddy_customer_quote_approval.sql",
    "20261212172000_taskbuddy_partner_acceptance_guard.sql",
  ],
};
for (const file of migrations) {
  const name = path.basename(file);
  const match = name.match(/^(\d{14}|\d{8}_\d{6})_.+\.sql$/);
  if (!match) warn("Migration filename does not use a recognized timestamp convention: " + file);
  else {
    const version = match[1].replace("_", "");
    if (!versions.has(version)) versions.set(version, []);
    versions.get(version).push(name);
  }
  if (!read(file).trim()) fail("Empty SQL migration: " + file);
}
for (const [version, names] of versions) {
  if (names.length < 2) continue;
  const sorted = [...names].sort();
  const allowlisted = knownLegacyDuplicateVersions[version];
  if (allowlisted && JSON.stringify(sorted) === JSON.stringify([...allowlisted].sort())) {
    warn("Known legacy duplicate migration version " + version + ": " + sorted.join(" + ") + ". Do not rename/delete until reconciled with live migration history.");
  } else {
    fail("Duplicate migration version " + version + ": " + sorted.join(" + "));
  }
}
pass("Checked " + migrations.length + " SQL migration files for duplicate versions and empty content");

if (errors) {
  console.error("\nTaskBuddy Quality Scan: " + errors + " error(s), " + warnings + " warning(s).");
  process.exitCode = 1;
} else {
  console.log("\nTaskBuddy Quality Scan: PASS (" + warnings + " warning(s)).");
}
