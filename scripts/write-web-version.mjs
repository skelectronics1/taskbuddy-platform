import { readFile, writeFile, copyFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
const apps = {
  customer: { directory: "apps/customer/www", appId: "com.taskbuddy.customer", sourceFiles: ["index.html","manifest.webmanifest","saarthi-widget.js","diagnostics.js","notifications.js","onboarding-ui.js","taskbuddy-icon.svg","modules/profile/customer-workspace.js","modules/services/service-guides.js","modules/services/catalog.js","modules/dashboard/customer-dashboard.js","modules/matching/partner-matching.js","modules/booking/booking-validation.js","modules/booking/booking-start-otp.js","modules/auth/otp-client.js","modules/location/booking-live-location.js","modules/location/taskbuddy-native-map.js","modules/experience/taskbuddy-sound.js","styles/customer-marketplace.css"] },
  partner: { directory: "apps/partner/www", appId: "com.taskbuddy.partner", sourceFiles: ["index.html","manifest.webmanifest","saarthi-widget.js","diagnostics.js","notifications.js","onboarding-ui.js","taskbuddy-icon.svg","modules/booking/booking-start-otp.js","modules/location/booking-live-location.js","modules/location/taskbuddy-native-map.js","modules/experience/taskbuddy-sound.js"] },
  founder: { directory: "apps/founder/www", appId: "com.taskbuddy.admin", sourceFiles: ["index.html","manifest.webmanifest","admin.js","booking-controls.js","diagnostics.js","notifications.js","saarthi-widget.js","onboarding-ui.js","taskbuddy-icon.svg"] }
};
const name = process.argv[2], app = apps[name];
if (!app) throw new Error("Usage: node scripts/write-web-version.mjs <customer|partner|founder>");
const stagingAppIds = {
  customer: "com.taskbuddy.customer.staging",
  partner: "com.taskbuddy.partner.staging",
  founder: "com.taskbuddy.admin.staging"
};
const appId = process.env.TASKBUDDY_STAGING_BUILD === "1" ? stagingAppIds[name] : app.appId;
if (!appId) throw new Error("Staging app identity is not configured for " + name);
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
const indexPath = resolve(root, "index.html");
let html = await readFile(indexPath, "utf8");
const marker = '<meta name="taskbuddy-build" content="source">';
if (html.includes(marker)) html = html.replace(marker, '<meta name="taskbuddy-build" content="' + commitSha + '">');
else if (!html.includes('name="taskbuddy-build"')) html = html.replace("</head>", '  <meta name="taskbuddy-build" content="' + commitSha + '">\n</head>');
await writeFile(indexPath, html, "utf8");
const manifest = { app: name, appId, commitSha, branch: process.env.CF_PAGES_BRANCH || process.env.GITHUB_REF_NAME || "unknown", deploymentUrl: process.env.CF_PAGES_URL || "", builtAt: new Date().toISOString() };
await writeFile(resolve(root, "version.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log("Generated " + name + " web version " + commitSha.slice(0, 12));
