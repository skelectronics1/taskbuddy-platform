import { readFile, writeFile } from "node:fs/promises";

const expectedUrl = "https://ikiwbynlobyyquiwwymp.supabase.co";
const url = (process.env.STAGING_SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.STAGING_SUPABASE_PUBLISHABLE_KEY || "";
if (url !== expectedUrl) throw new Error("Staging build blocked: STAGING_SUPABASE_URL must point to the approved Staging Supabase project.");
if (!key.startsWith("sb_publishable_")) throw new Error("Staging build blocked: a Staging sb_publishable_ key is required.");

const path = "apps/customer/index.html";
let html = await readFile(path, "utf8");
const prodUrl = "https://pmfsdxdtaeoahibvcqnx.supabase.co";
if (!html.includes(prodUrl)) throw new Error("Expected Production Supabase URL marker not found; refusing an unreviewed build.");
html = html.replaceAll(prodUrl, url);
const keyMatches = [...html.matchAll(/sb_publishable_[A-Za-z0-9_-]+/g)];
if (keyMatches.length < 1) throw new Error("No Supabase publishable key marker found in Customer HTML.");
html = html.replace(/sb_publishable_[A-Za-z0-9_-]+/g, key);
if (!/is_prod\s*:\s*true/.test(html)) throw new Error("Production telemetry marker not found; refusing to assume the build is Staging.");
html = html.replace(/is_prod\s*:\s*true/g, "is_prod: false");
if (html.includes(prodUrl) || /sb_publishable_[A-Za-z0-9_-]+/.test(html) && html.includes("pmfsdxdtaeoahibvcqnx")) {
  throw new Error("Production backend reference remains after Staging transformation.");
}
await writeFile(path, html, "utf8");

const configPath = "apps/customer/capacitor.config.ts";
let config = await readFile(configPath, "utf8");
if (!config.includes("appId: 'com.taskbuddy.customer'")) throw new Error("Expected Customer production appId marker not found; refusing an unreviewed build.");
if (!config.includes(prodUrl)) throw new Error("Expected Production OTA endpoint marker not found in Capacitor config.");
config = config.replaceAll(prodUrl, url);
config = config.replace("appId: 'com.taskbuddy.customer'", "appId: 'com.taskbuddy.customer.staging'");
if (config.includes(prodUrl) || !config.includes("com.taskbuddy.customer.staging")) throw new Error("Customer Capacitor config is not isolated to Staging.");
await writeFile(configPath, config, "utf8");
console.log("Staging source isolated: Customer Supabase and OTA endpoints, separate Android appId, Staging publishable key, production telemetry disabled.");
