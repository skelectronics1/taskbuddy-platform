#!/usr/bin/env node
/**
 * TaskBuddy local diagnostic. Read-only: never changes source, database or deployments.
 * Run: npm run doctor
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
let failed = 0;
let warned = 0;
const ok = (m) => console.log(`[PASS] ${m}`);
const fail = (m) => { failed++; console.error(`[FAIL] ${m}`); };
const warn = (m) => { warned++; console.warn(`[WARN] ${m}`); };
const exists = (p) => fs.existsSync(path.join(root, p));
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

console.log("TaskBuddy Doctor — read-only repository checks");
console.log("Scope: source/config consistency only; not a live Supabase or device test.\n");

const required = [
  "apps/customer/package.json", "apps/partner/package.json", "apps/founder/package.json",
  "supabase/config.toml",
  "apps/app-versions.json", "CHANGELOG.md", "docs/architecture/CONNECTION_MAP.md",
  "docs/operations/DEBUGGING_PLAYBOOK.md",
  "apps/customer/diagnostics.js", "apps/partner/diagnostics.js", "apps/founder/diagnostics.js",
  "supabase/functions/taskbuddy-error-ingest/index.ts",
  "supabase/migrations/20261212231020_taskbuddy_central_error_diagnostics.sql",
  "apps/founder/www/admin.js", "apps/founder/www/booking-controls.js",
  "apps/customer/notifications.js", "apps/partner/notifications.js", "apps/founder/notifications.js",
  "apps/customer/www/notifications.js", "apps/partner/www/notifications.js", "apps/founder/www/notifications.js"
];
for (const p of required) exists(p) ? ok(`file exists: ${p}`) : fail(`missing required file: ${p}`);

let versions;
try { versions = JSON.parse(read("apps/app-versions.json")); ok("app version register is valid JSON"); }
catch { fail("apps/app-versions.json is invalid JSON"); }

if (versions) {
  const ref = versions.backend?.projectRef;
  const cfg = read("supabase/config.toml");
  if (ref && cfg.includes(`project_id = "${ref}"`)) ok(`Supabase project ref consistent: ${ref}`);
  else fail("Supabase project ref differs between version register and config.toml");
  for (const [key, folder] of [["customer","customer"],["partner","partner"],["founderAdmin","founder"]]) {
    const pkg = JSON.parse(read(`apps/${folder}/package.json`));
    if (pkg.version === versions.apps[key]?.version) ok(`${folder} version matches central register (${pkg.version})`);
    else fail(`${folder} package version does not match apps/app-versions.json`);
  }
}

for (const name of ["customer","partner","founder"]) {
  const src = `apps/${name}/saarthi-widget.js`;
  const www = `apps/${name}/www/saarthi-widget.js`;
  if (exists(src) && exists(www) && read(src) === read(www)) ok(`${name} SAARTHI source and Android www copy match`);
  else fail(`${name} SAARTHI source/www copy missing or out of sync; run the app's documented sync process`);
}
for (const p of [
  "supabase/functions/bootstrap-founder-admin/index.ts",
  "supabase/functions/saarthi-chat/index.ts",
  "supabase/functions/saarthi-alert-ingest/index.ts",
  "supabase/functions/partner-kyc-review/index.ts",
  "supabase/functions/taskbuddy-error-ingest/index.ts"
]) exists(p) ? ok(`Edge Function source exists: ${p}`) : fail(`missing Edge Function source: ${p}`);

const cfg = exists("supabase/config.toml") ? read("supabase/config.toml") : "";
for (const fn of ["bootstrap-founder-admin","saarthi-chat","saarthi-alert-ingest","partner-kyc-review","taskbuddy-error-ingest"]) {
  const hasBlock = new RegExp(`\\[functions\\.${fn}\\]\\s*\\nverify_jwt\\s*=\\s*(true|false)`).test(cfg);
  hasBlock ? ok(`JWT setting declared for ${fn}`) : fail(`JWT setting missing for ${fn}`);
}

const jsFiles = [
  "apps/customer/saarthi-widget.js", "apps/partner/saarthi-widget.js", "apps/founder/saarthi-widget.js",
  "apps/customer/diagnostics.js", "apps/partner/diagnostics.js", "apps/founder/diagnostics.js",
  "apps/customer/notifications.js", "apps/partner/notifications.js", "apps/founder/notifications.js",
  "apps/founder/admin.js"
].filter(exists);
for (const file of jsFiles) {
  const r = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (r.status === 0) ok(`JavaScript syntax: ${file}`);
  else fail(`JavaScript syntax error: ${file}\n${r.stderr || r.stdout}`);
}

for (const app of ["customer","partner","founder"]) {
  const source = `apps/${app}/diagnostics.js`, web = `apps/${app}/www/diagnostics.js`;
  if (exists(source) && exists(web) && read(source) === read(web)) ok(`${app} diagnostics source and web/Android copy match`);
  else fail(`${app} diagnostics source/www copy missing or out of sync`);
  const ns = `apps/${app}/notifications.js`, nw = `apps/${app}/www/notifications.js`;
  if (exists(ns) && exists(nw) && read(ns) === read(nw)) ok(`${app} notifications source and web/Android copy match`);
  else fail(`${app} notifications source/www copy missing or out of sync`);
}
if (exists("apps/founder/admin.js") && exists("apps/founder/www/admin.js") && read("apps/founder/admin.js") === read("apps/founder/www/admin.js")) ok("Founder Admin JS source and web/Android copy match");
else fail("Founder Admin JS source/www copy missing or out of sync");
if (read("scripts/write-web-version.mjs").includes('"diagnostics.js"') && read("scripts/write-web-version.mjs").includes('"notifications.js"')) ok("Pages builds copy diagnostics and notification modules");
else fail("Pages builds do not copy all shared runtime modules");
for (const app of ["customer","partner"]) {
  const html = read(`apps/${app}/index.html`);
  if (html.includes("initTaskBuddyDiagnostics")) ok(`${app} app initializes central diagnostics`);
  else fail(`${app} app does not initialize central diagnostics`);
  if (html.includes("mountTaskBuddyNotifications")) ok(`${app} app initializes secure notifications`);
  else fail(`${app} app does not initialize secure notifications`);
}
if (read("apps/founder/admin.js").includes("initTaskBuddyDiagnostics") && read("apps/founder/index.html").includes("data-module=\"diagnostics\"")) ok("Founder Admin initializes diagnostics and exposes the private Diagnostics module");
else fail("Founder Admin diagnostics module is not wired");
const androidWorkflow = read(".github/workflows/android-debug-build.yml");
const otaWorkflow = read(".github/workflows/taskbuddy-ota-release.yml");
if (androidWorkflow.includes("apps/${{ matrix.app }}/notifications.js") && otaWorkflow.includes("apps/customer/notifications.js") && otaWorkflow.includes("apps/partner/notifications.js") && otaWorkflow.includes("apps/founder/notifications.js")) ok("Android and OTA workflows bundle all three notification modules");
else fail("Android/OTA workflows do not bundle all notification modules");

if (JSON.parse(read("package.json")).scripts?.["build:admin"] === "node scripts/write-web-version.mjs founder" && read("scripts/write-web-version.mjs").includes('founder: { directory: "apps/founder/www", appId: "com.taskbuddy.admin", sourceFiles:')) ok("Founder Pages build command syncs maintained Admin source");
else fail("Founder Pages build command/source sync is missing");

if (!exists("node_modules")) warn("node_modules absent; JavaScript syntax checks ran, dependency checks were not run");
console.log(`\nResult: ${failed} failure(s), ${warned} warning(s).`);
if (failed) process.exitCode = 1;
else console.log("Repository-level checks passed. Run live provider/device tests separately as documented.");
