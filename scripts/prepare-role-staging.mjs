import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const apps = {
  partner: { root: "apps/partner", expectedFiles: ["index.html"], appId: "com.taskbuddy.partner.staging", sourceAppId: "com.taskbuddy.partner" },
  founder: { root: "apps/founder", expectedFiles: ["index.html", "admin.js"], appId: "com.taskbuddy.admin.staging", sourceAppId: "com.taskbuddy.admin" }
};
const name = process.argv[2];
const app = apps[name];
if (!app) throw new Error("Usage: node scripts/prepare-role-staging.mjs <partner|founder>");
const stagingUrl = "https://ikiwbynlobyyquiwwymp.supabase.co";
const productionUrl = "https://pmfsdxdtaeoahibvcqnx.supabase.co";
const stagingKey = process.env.STAGING_SUPABASE_PUBLISHABLE_KEY || "";
if (process.env.TASKBUDDY_STAGING_BUILD !== "1") throw new Error("Staging build flag missing; refusing to transform app assets.");
if (process.env.STAGING_SUPABASE_URL !== stagingUrl) throw new Error("Staging project URL does not match the approved isolated project.");
if (!stagingKey.startsWith("sb_publishable_")) throw new Error("Staging publishable key is missing or invalid.");

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === "android" || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (/\.(html|js|ts|json|webmanifest)$/i.test(entry.name)) files.push(path);
  }
  return files;
}
const files = await walk(app.root);
let urlCount = 0, keyCount = 0, telemetryCount = 0;
for (const path of files) {
  let content = await readFile(path, "utf8");
  if (path.endsWith("capacitor.config.ts")) {
    if (!content.includes("appId: '" + app.sourceAppId + "'")) throw new Error("Expected production Capacitor appId marker missing in " + path);
    content = content.replace("appId: '" + app.sourceAppId + "'", "appId: '" + app.appId + "'");
  }
  if (content.includes(productionUrl)) {
    const matches = content.split(productionUrl).length - 1;
    urlCount += matches;
    content = content.replaceAll(productionUrl, stagingUrl);
  }
  if (/sb_publishable_[A-Za-z0-9_-]+/.test(content)) {
    const matches = [...content.matchAll(/sb_publishable_[A-Za-z0-9_-]+/g)].length;
    keyCount += matches;
    content = content.replace(/sb_publishable_[A-Za-z0-9_-]+/g, stagingKey);
  }
  if (/is_prod\s*:\s*true/.test(content)) {
    const matches = [...content.matchAll(/is_prod\s*:\s*true/g)].length;
    telemetryCount += matches;
    content = content.replace(/is_prod\s*:\s*true/g, "is_prod: false");
  }
  if (content !== await readFile(path, "utf8")) await writeFile(path, content, "utf8");
}
for (const path of app.expectedFiles) {
  const content = await readFile(join(app.root, path), "utf8");
  if (path === "index.html" && !content.includes(stagingUrl)) throw new Error("Staging OTA endpoint missing in " + path);
  if (path === "admin.js" && (!content.includes(stagingUrl) || !content.includes(stagingKey))) throw new Error("Admin Supabase client was not isolated.");
}
if (urlCount < 2 || keyCount < 1) throw new Error("Expected Production Supabase URL/key markers were not found; refusing an incomplete Staging transform.");
for (const path of files) {
  const content = await readFile(path, "utf8");
  if (path.endsWith("capacitor.config.ts") && !content.includes("appId: '" + app.appId + "'")) throw new Error("Staging Android appId missing in " + path);
  if (content.includes(productionUrl)) throw new Error("Production Supabase URL remains in " + path);
  if (/is_prod\s*:\s*true/.test(content)) throw new Error("Production telemetry marker remains in " + path);
}
console.log(JSON.stringify({ app: name, appId: app.appId, stagingProject: "ikiwbynlobyyquiwwymp", productionUrlReferencesReplaced: urlCount, publishableKeyReferencesReplaced: keyCount, telemetryFlagsDisabled: telemetryCount }));
