import { readFile, writeFile } from "node:fs/promises";

const stagingUrl = process.env.STAGING_SUPABASE_URL ?? "";
const stagingKey = process.env.STAGING_SUPABASE_PUBLISHABLE_KEY ?? "";
if (stagingUrl !== "https://ikiwbynlobyyquiwwymp.supabase.co") {
  throw new Error("Customer staging build blocked: unexpected Staging Supabase URL.");
}
if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(stagingKey)) {
  throw new Error("Customer staging build blocked: missing/invalid publishable key.");
}

const path = "apps/customer/www/index.html";
let html = await readFile(path, "utf8");
const urlPattern = /const SUPABASE_URL = "https:\/\/pmfsdxdtaeoahibvcqnx\.supabase\.co";/g;
const keyPattern = /const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_J_99tH-XeedRtichVq0FqQ_hTsi8OgG";/g;
if ((html.match(urlPattern) ?? []).length !== 1 || (html.match(keyPattern) ?? []).length !== 1) {
  throw new Error("Customer staging build blocked: expected production config anchors were not found exactly once.");
}
html = html.replace(urlPattern, 'const SUPABASE_URL = "' + stagingUrl + '";');
html = html.replace(keyPattern, 'const SUPABASE_PUBLISHABLE_KEY = "' + stagingKey + '";');
if (/pmfsdxdtaeoahibvcqnx|sb_publishable_J_99tH/.test(html)) {
  throw new Error("Customer staging build blocked: Production Supabase configuration remains in the web bundle.");
}
await writeFile(path, html, "utf8");
console.log("Customer web bundle configured for Staging Supabase; key value not logged.");
