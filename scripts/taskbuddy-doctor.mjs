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
console.log("Scope: source/config consistency only; not a live Supabase, Cloudflare or device test.\n");

const required = [
  "apps/customer/package.json", "apps/partner/package.json", "apps/founder/package.json",
  "apps/admin-web/index.html", "worker/index.js", "supabase/config.toml",
  "apps/app-versions.json", "CHANGELOG.md", "docs/architecture/CONNECTION_MAP.md",
  "docs/operations/DEBUGGING_PLAYBOOK.md"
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
  "supabase/functions/partner-kyc-review/index.ts"
]) exists(p) ? ok(`Edge Function source exists: ${p}`) : fail(`missing Edge Function source: ${p}`);

const cfg = exists("supabase/config.toml") ? read("supabase/config.toml") : "";
for (const fn of ["bootstrap-founder-admin","saarthi-chat","saarthi-alert-ingest","partner-kyc-review"]) {
  const hasBlock = new RegExp(`\\[functions\\.${fn}\\]\\s*\\nverify_jwt\\s*=\\s*(true|false)`).test(cfg);
  hasBlock ? ok(`JWT setting declared for ${fn}`) : fail(`JWT setting missing for ${fn}`);
}

const jsFiles = [
  "worker/index.js", "apps/admin-web/admin.js", "apps/admin-web/saarthi-widget.js",
  "apps/customer/saarthi-widget.js", "apps/partner/saarthi-widget.js", "apps/founder/saarthi-widget.js"
].filter(exists);
for (const file of jsFiles) {
  const r = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (r.status === 0) ok(`JavaScript syntax: ${file}`);
  else fail(`JavaScript syntax error: ${file}\n${r.stderr || r.stdout}`);
}

if (!exists("node_modules")) warn("node_modules absent; JavaScript syntax checks ran, dependency checks were not run");
console.log(`\nResult: ${failed} failure(s), ${warned} warning(s).`);
if (failed) process.exitCode = 1;
else console.log("Repository-level checks passed. Run live provider/device tests separately as documented.");
