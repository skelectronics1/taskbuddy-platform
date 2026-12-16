import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const apps = {
  partner: { root: "apps/partner", expectedFiles: ["index.html"], appId: "com.taskbuddy.partner.staging" },
  founder: { root: "apps/founder", expectedFiles: ["index.html", "admin.js"], appId: "com.taskbuddy.admin.staging" }
};
const name = process.argv[2];
const app = apps[name];
if (!app) throw new Error("Usage: node scripts/prepare-role-staging.mjs <partner|founder>");
const stagingUrl = "https://ikiwbynlobyyquiwwymp.supabase.co";
const productionOrigin = new URL("https://pmfsdxdtaeoahibvcqnx.supabase.co").origin;
const stagingOrigin = new URL(stagingUrl).origin;
const stagingKey = process.env.STAGING_SUPABASE_PUBLISHABLE_KEY || "";
if (process.env.TASKBUDDY_STAGING_BUILD !== "1") throw new Error("Staging build flag missing; refusing to transform app assets.");
if (process.env.STAGING_SUPABASE_URL !== stagingUrl) throw new Error("Staging project URL does not match the approved isolated project.");
if (!stagingKey.startsWith("sb_publishable_")) throw new Error("Staging publishable key is missing or invalid.");

function rewriteProjectOrigins(source) {
  let replacements = 0;
  const content = source.replace(/https?:\/\/[^\s"'\x60<>]+/g, (candidate) => {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "https:" || parsed.origin !== productionOrigin) return candidate;
      replacements += 1;
      return candidate.replace(parsed.origin, stagingOrigin);
    } catch {
      return candidate;
    }
  });
  return { content, replacements };
}

function containsProjectOrigin(source, expectedOrigin) {
  const matches = source.match(/https?:\/\/[^\s"'\x60<>]+/g) || [];
  return matches.some((candidate) => {
    try { return new URL(candidate).origin === expectedOrigin; }
    catch { return false; }
  });
}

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
  const original = await readFile(path, "utf8");
  const rewritten = rewriteProjectOrigins(original);
  let content = rewritten.content;
  urlCount += rewritten.replacements;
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
  if (content !== original) await writeFile(path, content, "utf8");
}
for (const expectedPath of app.expectedFiles) {
  const content = await readFile(join(app.root, expectedPath), "utf8");
  if (expectedPath === "index.html" && !containsProjectOrigin(content, stagingOrigin)) throw new Error("Staging OTA endpoint missing in " + expectedPath);
  if (expectedPath === "admin.js" && (!containsProjectOrigin(content, stagingOrigin) || !content.includes(stagingKey))) throw new Error("Admin Supabase client was not isolated.");
}
if (urlCount < 2 || keyCount < 1) throw new Error("Expected Production Supabase URL/key markers were not found; refusing an incomplete Staging transform.");
for (const path of files) {
  const content = await readFile(path, "utf8");
  if (containsProjectOrigin(content, productionOrigin)) throw new Error("Production Supabase URL remains in " + path);
  if (/is_prod\s*:\s*true/.test(content)) throw new Error("Production telemetry marker remains in " + path);
}
console.log(JSON.stringify({ app: name, appId: app.appId, stagingProject: "ikiwbynlobyyquiwwymp", productionUrlReferencesReplaced: urlCount, publishableKeyReferencesReplaced: keyCount, telemetryFlagsDisabled: telemetryCount }));
