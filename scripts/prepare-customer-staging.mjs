import { readFile, writeFile } from "node:fs/promises";

const expectedUrl = "https://ikiwbynlobyyquiwwymp.supabase.co";
const url = (process.env.STAGING_SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.STAGING_SUPABASE_PUBLISHABLE_KEY || "";
if (url !== expectedUrl) throw new Error("Staging build blocked: STAGING_SUPABASE_URL must point to the approved Staging Supabase project.");
if (!key.startsWith("sb_publishable_")) throw new Error("Staging build blocked: a Staging sb_publishable_ key is required.");

const productionOrigin = new URL("https://pmfsdxdtaeoahibvcqnx.supabase.co").origin;
const stagingOrigin = new URL(url).origin;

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

const path = "apps/customer/index.html";
let html = await readFile(path, "utf8");
const rewritten = rewriteProjectOrigins(html);
if (rewritten.replacements < 1) throw new Error("Expected Production Supabase URL marker not found; refusing an unreviewed build.");
html = rewritten.content;
const keyMatches = [...html.matchAll(/sb_publishable_[A-Za-z0-9_-]+/g)];
if (keyMatches.length < 1) throw new Error("No Supabase publishable key marker found in Customer HTML.");
html = html.replace(/sb_publishable_[A-Za-z0-9_-]+/g, key);
if (!/is_prod\s*:\s*true/.test(html)) throw new Error("Production telemetry marker not found; refusing to assume the build is Staging.");
html = html.replace(/is_prod\s*:\s*true/g, "is_prod: false");
if (containsProjectOrigin(html, productionOrigin)) throw new Error("Production backend reference remains after Staging transformation.");
await writeFile(path, html, "utf8");
console.log("Staging source isolated: approved project origin, Staging publishable key, production telemetry disabled.");
