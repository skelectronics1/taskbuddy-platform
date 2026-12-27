import { readFile, writeFile, copyFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
const apps = {
  customer: { directory: "apps/customer/www", appId: "com.taskbuddy.customer", sourceFiles: ["index.html","manifest.webmanifest","saarthi-widget.js","diagnostics.js","notifications.js","onboarding-ui.js","taskbuddy-icon.svg","modules/profile/customer-workspace.js","modules/services/service-guides.js","modules/services/catalog.js","modules/dashboard/customer-dashboard.js","modules/matching/partner-matching.js","modules/booking/booking-validation.js","modules/booking/booking-start-otp.js","modules/auth/otp-client.js","modules/location/customer-maps-web.js","styles/customer-marketplace.css"] },
  partner: { directory: "apps/partner/www", appId: "com.taskbuddy.partner", sourceFiles: ["index.html","manifest.webmanifest","saarthi-widget.js","diagnostics.js","notifications.js","onboarding-ui.js","taskbuddy-icon.svg","modules/booking/booking-start-otp.js"] },
  founder: { directory: "apps/founder/www", appId: "com.taskbuddy.admin", sourceFiles: ["index.html","manifest.webmanifest","admin.js","booking-controls.js","diagnostics.js","notifications.js","saarthi-widget.js","onboarding-ui.js","taskbuddy-icon.svg"] }
};
const name = process.argv[2], app = apps[name];
if (!app) throw new Error("Usage: node scripts/write-web-version.mjs <customer|partner|founder>");
const commitSha = process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA;
if (!commitSha || !/^[a-f0-9]{7,40}$/i.test(commitSha)) throw new Error("Cloudflare Pages commit SHA missing; refusing an unversioned deploy.");
const root = resolve(app.directory);
await mkdir(root, { recursive: true });
// Customer production output must be built from maintained source, never from a stale build copy.
if (app.sourceFiles) {
  const sourceRoot = resolve("apps", name);
  for (const file of app.sourceFiles) {
    const destination=resolve(root,file);
    await mkdir(dirname(destination),{recursive:true});
    await copyFile(resolve(sourceRoot,file),destination);
  }
}
// Shared runtime permission code is copied into each generated app web root.
// The canonical implementation remains in packages/platform-permissions.
const sharedPermissionSource = resolve("packages/platform-permissions/startup-permissions.js");
const sharedLifecycleSource = resolve("packages/app-lifecycle/app-lifecycle.js");
const sharedPermissionTarget = resolve(root, "packages/platform-permissions/startup-permissions.js");
await mkdir(dirname(sharedPermissionTarget), { recursive: true });
await copyFile(sharedPermissionSource, sharedPermissionTarget);
const sharedLifecycleTarget = resolve(root, "packages/app-lifecycle/app-lifecycle.js");
await mkdir(dirname(sharedLifecycleTarget), { recursive: true });
await copyFile(sharedLifecycleSource, sharedLifecycleTarget);
const indexPath = resolve(root, "index.html");
let html = await readFile(indexPath, "utf8");
if (name === "customer") {
  const mapsKey = (process.env.TASKBUDDY_MAPS_WEB_CUSTOMER || "").trim();
  if (!mapsKey) throw new Error("Missing Cloudflare Pages secret TASKBUDDY_MAPS_WEB_CUSTOMER; refusing to publish Customer without a restricted website Maps key.");
  if (mapsKey.includes("\n") || mapsKey.includes("\r")) throw new Error("Customer website Maps key must be a single-line value.");
  html = html.replace("__TASKBUDDY_MAPS_WEB_CUSTOMER__", mapsKey);
  if (html.includes("__TASKBUDDY_MAPS_WEB_CUSTOMER__")) throw new Error("Customer Maps key placeholder was not replaced.");
}
const packageInfo = JSON.parse(await readFile(resolve("apps", name, "package.json"), "utf8"));
html = html.replace(/Version\s+[0-9.]+/g, "Version " + packageInfo.version);
const marker = '<meta name="taskbuddy-build" content="source">';
if (html.includes(marker)) html = html.replace(marker, '<meta name="taskbuddy-build" content="' + commitSha + '">');
else if (!html.includes('name="taskbuddy-build"')) html = html.replace("</head>", '  <meta name="taskbuddy-build" content="' + commitSha + '">\n</head>');
await writeFile(indexPath, html, "utf8");
const manifest = { app: name, appId: app.appId, commitSha, branch: process.env.CF_PAGES_BRANCH || process.env.GITHUB_REF_NAME || "unknown", deploymentUrl: process.env.CF_PAGES_URL || "", builtAt: new Date().toISOString() };
await writeFile(resolve(root, "version.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log("Generated " + name + " web version " + commitSha.slice(0, 12));
