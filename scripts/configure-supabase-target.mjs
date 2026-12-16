import fs from "node:fs";
import path from "node:path";

const productionRef = "pmfsdxdtaeoahibvcqnx";
const target = process.env.TASKBUDDY_BUILD_TARGET;
const stagingRef = process.env.TASKBUDDY_STAGING_SUPABASE_PROJECT_REF;
const stagingUrl = process.env.TASKBUDDY_STAGING_SUPABASE_URL;
const stagingKey = process.env.TASKBUDDY_STAGING_SUPABASE_PUBLISHABLE_KEY;

if (target !== "staging") throw new Error("This script only supports the explicitly selected staging build target.");
if (!stagingRef || stagingRef === productionRef) throw new Error("Refusing to build: staging project ref is missing or points to production.");
if (stagingUrl !== `https://${stagingRef}.supabase.co`) throw new Error("Staging URL and project ref do not match.");
if (!stagingKey || !stagingKey.startsWith("sb_publishable_")) throw new Error("A valid staging publishable key is required.");

const root = process.cwd();
const allowedRoots = ["apps/customer", "apps/partner", "apps/founder"];
const textExtensions = new Set([".html",".js",".mjs",".ts",".json",".xml",".css",".toml",".webmanifest",".gradle",".properties",".plist",".txt"]);
const excluded = new Set(["node_modules",".git","build",".gradle","Pods","dist"]);
const replacements = [
  [productionRef, stagingRef],
  [`https://${productionRef}.supabase.co`, stagingUrl]
];
const touched = [];

function visit(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!excluded.has(entry.name)) visit(path.join(dir, entry.name));
      continue;
    }
    if (!entry.isFile() || !textExtensions.has(path.extname(entry.name).toLowerCase())) continue;
    const file = path.join(dir, entry.name);
    let content = fs.readFileSync(file, "utf8");
    const original = content;
    for (const [from, to] of replacements) content = content.split(from).join(to);
    content = content.replace(/sb_publishable_[A-Za-z0-9_-]+/g, stagingKey);
    if (content !== original) {
      fs.writeFileSync(file, content, "utf8");
      touched.push(path.relative(root, file));
    }
  }
}

for (const dir of allowedRoots) visit(path.resolve(root, dir));
for (const file of ["apps/app-versions.json","supabase/config.toml"]) {
  const full = path.resolve(root, file);
  let content = fs.readFileSync(full, "utf8");
  const original = content;
  for (const [from, to] of replacements) content = content.split(from).join(to);
  content = content.replace(/sb_publishable_[A-Za-z0-9_-]+/g, stagingKey);
  if (content !== original) {
    fs.writeFileSync(full, content, "utf8");
    touched.push(file);
  }
}

const versionsPath = path.resolve(root, "apps/app-versions.json");
const versions = JSON.parse(fs.readFileSync(versionsPath, "utf8"));
versions.backend.projectRef = stagingRef;
versions.releaseChannel = "testing";
fs.writeFileSync(versionsPath, JSON.stringify(versions, null, 2) + "\n", "utf8");

const supabaseConfig = fs.readFileSync(path.resolve(root, "supabase/config.toml"), "utf8");
if (!supabaseConfig.includes(`project_id = "${stagingRef}"`)) throw new Error("Supabase CLI config was not switched to staging.");
for (const app of ["customer","partner","founder"]) {
  const appRoot = path.resolve(root, `apps/${app}`);
  const candidates = [];
  function collect(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
      if (entry.isDirectory()) { if (!excluded.has(entry.name)) collect(path.join(dir,entry.name)); }
      else if (entry.isFile() && [".html",".js",".ts"].includes(path.extname(entry.name).toLowerCase())) candidates.push(path.join(dir,entry.name));
    }
  }
  collect(appRoot);
  const joined = candidates.map(f=>fs.readFileSync(f,"utf8")).join("\n");
  if (joined.includes(productionRef)) throw new Error(`${app} still contains a production Supabase project reference.`);
  if (!joined.includes(stagingRef)) throw new Error(`${app} does not contain the staging project reference.`);
}
const allAppText = allowedRoots.flatMap(dir => {
  const files=[];
  function collect(d) {
    for (const e of fs.readdirSync(d,{withFileTypes:true})) {
      if (e.isDirectory()) { if(!excluded.has(e.name)) collect(path.join(d,e.name)); }
      else if(e.isFile() && textExtensions.has(path.extname(e.name).toLowerCase())) files.push(path.join(d,e.name));
    }
  }
  collect(path.resolve(root,dir)); return files;
}).map(f=>fs.readFileSync(f,"utf8")).join("\n");
if (allAppText.includes(productionRef)) throw new Error("Production Supabase reference remains in app assets.");
const clientKeys = [...new Set([...allAppText.matchAll(/sb_publishable_[A-Za-z0-9_-]+/g)].map(m => m[0]))];
if (clientKeys.some(key => key !== stagingKey)) throw new Error("A non-staging Supabase publishable key remains in app assets.");
console.log(JSON.stringify({target:"staging",projectRef:stagingRef,changedFiles:[...new Set(touched)].sort()},null,2));
