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
  "apps/customer/index.html", "apps/partner/index.html", "apps/founder/index.html",
  "apps/customer/www/index.html", "apps/partner/www/index.html", "apps/founder/www/index.html",
  "supabase/config.toml",
  "supabase/migrations/20261227140000_taskbuddy_growth_and_partner_finance_ledgers.sql",
  "supabase/migrations/20261213120000_partner_live_photo_and_face_auth_control.sql",
  "supabase/migrations/20261213120100_require_reviewed_partner_live_photo_for_activation.sql",
  "supabase/migrations/20261213130000_taskbuddy_shared_user_preferences.sql",
  "supabase/migrations/20261213140000_taskbuddy_role_specific_welcome_timestamps.sql",
  "supabase/migrations/20261214103000_enforce_booking_start_otp_for_partner.sql",
  "apps/app-versions.json", "CHANGELOG.md", "docs/architecture/CONNECTION_MAP.md",
  "docs/operations/DEBUGGING_PLAYBOOK.md",
  "apps/customer/diagnostics.js", "apps/partner/diagnostics.js", "apps/founder/diagnostics.js",
  "supabase/functions/taskbuddy-error-ingest/index.ts",
  "supabase/functions/taskbuddy-phone-otp/index.ts",
  "supabase/functions/saarthi-chat/index.ts",
  "supabase/migrations/20261212231020_taskbuddy_central_error_diagnostics.sql",
  "apps/founder/www/admin.js", "apps/founder/www/booking-controls.js",
  "apps/customer/notifications.js", "apps/partner/notifications.js", "apps/founder/notifications.js",
  "apps/customer/onboarding-ui.js", "apps/partner/onboarding-ui.js", "apps/founder/onboarding-ui.js",
  "apps/customer/www/onboarding-ui.js", "apps/partner/www/onboarding-ui.js", "apps/founder/www/onboarding-ui.js",
  "apps/customer/www/notifications.js", "apps/partner/www/notifications.js", "apps/founder/www/notifications.js",
  "apps/customer/www/saarthi-widget.js", "apps/partner/www/saarthi-widget.js", "apps/founder/www/saarthi-widget.js"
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
const adminManagementFunction = "supabase/functions/department-admin-management/index.ts";
if (exists(adminManagementFunction) && read(adminManagementFunction).includes('"https://localhost"')) ok("Founder/Admin Edge Function allows secure Android WebView origin");
else fail("Founder/Admin Edge Function is missing the secure Android WebView origin");
for (const fn of ["bootstrap-founder-admin","saarthi-chat","saarthi-alert-ingest","partner-kyc-review","taskbuddy-error-ingest"]) {
  const section = cfg.split("[functions." + fn + "]")[1]?.split("\n\n")[0] || "";
  /verify_jwt\s*=\s*(true|false)/.test(section) ? ok("JWT setting declared for " + fn) : fail("JWT setting missing for " + fn);
}

const jsFiles = [
  "apps/customer/saarthi-widget.js", "apps/partner/saarthi-widget.js", "apps/founder/saarthi-widget.js",
  "apps/customer/rules-guide.js", "apps/partner/rules-guide.js",
  "apps/customer/diagnostics.js", "apps/partner/diagnostics.js", "apps/founder/diagnostics.js",
  "apps/customer/notifications.js", "apps/partner/notifications.js", "apps/founder/notifications.js",
  "apps/customer/onboarding-ui.js", "apps/partner/onboarding-ui.js", "apps/founder/onboarding-ui.js",
  "apps/customer/modules/profile/customer-workspace.js",
  "apps/customer/modules/services/service-guides.js", "apps/customer/modules/services/catalog.js",
  "apps/customer/modules/dashboard/customer-dashboard.js", "apps/customer/modules/booking/booking-validation.js",
  "apps/customer/modules/booking/booking-start-otp.js", "apps/customer/modules/matching/partner-matching.js",
  "apps/customer/modules/auth/otp-client.js",
  "apps/partner/modules/booking/booking-start-otp.js",
  "apps/founder/admin.js"
].filter(exists);
for (const file of jsFiles) {
  const r = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (r.status === 0) ok(`JavaScript syntax: ${file}`);
  else fail(`JavaScript syntax error: ${file}\n${r.stderr || r.stdout}`);
}

for (const app of ["customer","partner","founder"]) {
  const indexSource = `apps/${app}/index.html`, indexWeb = `apps/${app}/www/index.html`;
  if (exists(indexSource) && exists(indexWeb) && read(indexSource) === read(indexWeb)) ok(`${app} source and web/Android entry points match`);
  else fail(`${app} source/www entry point missing or out of sync`);
  const source = `apps/${app}/diagnostics.js`, web = `apps/${app}/www/diagnostics.js`;
  if (exists(source) && exists(web) && read(source) === read(web)) ok(`${app} diagnostics source and web/Android copy match`);
  else fail(`${app} diagnostics source/www copy missing or out of sync`);
  const ns = `apps/${app}/notifications.js`, nw = `apps/${app}/www/notifications.js`;
  if (exists(ns) && exists(nw) && read(ns) === read(nw)) ok(`${app} notifications source and web/Android copy match`);
  else fail(`${app} notifications source/www copy missing or out of sync`);
  const ss = "apps/" + app + "/saarthi-widget.js", sw = "apps/" + app + "/www/saarthi-widget.js";
  if (exists(ss) && exists(sw) && read(ss) === read(sw)) ok(app + " SAARTHI source and web/Android copy match");
  else fail(app + " SAARTHI source/www copy missing or out of sync");
  const saarthi = read(ss);
  const hasHindiSaarthi = [...saarthi].some(ch => { const cp = ch.codePointAt(0); return cp >= 0x0900 && cp <= 0x097f; });
  if (!hasHindiSaarthi) ok(app + " SAARTHI interface is English");
  else fail(app + " SAARTHI interface contains Hindi text");
  const os = "apps/" + app + "/onboarding-ui.js", ow = "apps/" + app + "/www/onboarding-ui.js";
  if (exists(os) && exists(ow) && read(os) === read(ow)) ok(app + " onboarding source and web/Android copy match");
  else fail(app + " onboarding source/www copy missing or out of sync");
}
const customerModulePairs = [
  "modules/profile/customer-workspace.js", "modules/services/service-guides.js", "modules/services/catalog.js",
  "modules/dashboard/customer-dashboard.js", "modules/booking/booking-validation.js",
  "modules/booking/booking-start-otp.js", "modules/matching/partner-matching.js",
  "modules/auth/otp-client.js", "styles/customer-marketplace.css"
];
for (const file of customerModulePairs) {
  const src="apps/customer/"+file, web="apps/customer/www/"+file;
  if (exists(src) && exists(web) && read(src)===read(web)) ok("Customer module source and web/Android copy match: "+file);
  else fail("Customer module source/www copy missing or out of sync: "+file);
}
const partnerModule="modules/booking/booking-start-otp.js";
if (exists("apps/partner/"+partnerModule) && exists("apps/partner/www/"+partnerModule) && read("apps/partner/"+partnerModule)===read("apps/partner/www/"+partnerModule)) ok("Partner work-start OTP module source and web/Android copy match");
else fail("Partner work-start OTP module source/www copy missing or out of sync");
if (exists("apps/founder/admin.js") && exists("apps/founder/www/admin.js") && read("apps/founder/admin.js") === read("apps/founder/www/admin.js")) ok("Founder Admin JS source and web/Android copy match");
else fail("Founder Admin JS source/www copy missing or out of sync");
if (read("scripts/write-web-version.mjs").includes('"diagnostics.js"') && read("scripts/write-web-version.mjs").includes('"notifications.js"') && read("scripts/write-web-version.mjs").includes('"onboarding-ui.js"') && read("scripts/write-web-version.mjs").includes('"modules/profile/customer-workspace.js"') && read("scripts/write-web-version.mjs").includes('"modules/services/catalog.js"') && read("scripts/write-web-version.mjs").includes('"styles/customer-marketplace.css"') && read("scripts/write-web-version.mjs").includes('"modules/booking/booking-start-otp.js"')) ok("Pages and Android builds copy shared runtime and Customer/Partner workflow modules");
else fail("Pages/Android builds do not copy all shared runtime and Customer marketplace modules");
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
if (androidWorkflow.includes("node scripts/write-web-version.mjs") && otaWorkflow.includes("node scripts/write-web-version.mjs") && androidWorkflow.includes("android:scheme=\"taskbuddy\"") && androidWorkflow.includes("android:scheme=\"taskbuddypartner\"")) ok("Android and OTA workflows bundle shared modules and register email verification links");
else fail("Android/OTA workflows do not bundle all shared modules or email callbacks");

if (JSON.parse(read("package.json")).scripts?.["build:admin"] === "node scripts/write-web-version.mjs founder" && read("scripts/write-web-version.mjs").includes('founder: { directory: "apps/founder/www", appId: "com.taskbuddy.admin", sourceFiles:')) ok("Founder Pages build command syncs maintained Admin source");
else fail("Founder Pages build command/source sync is missing");


if (versions?.releaseChannel === "testing" || versions?.releaseChannel === "production") ok("Release channel is " + versions.releaseChannel + "; no Preview channel is configured");
else fail("Release channel must be testing or production, never preview");
const expectedSupabaseUrl = "https://" + versions.backend.projectRef + ".supabase.co";
const backendClients = ["apps/customer/index.html","apps/partner/index.html","apps/founder/admin.js","apps/founder/www/admin.js"];
if (backendClients.every(path => read(path).includes(expectedSupabaseUrl))) ok("Customer, Partner and Admin clients use the same Main Supabase backend");
else fail("App and Admin website Supabase backend URLs do not match the shared project");
const welcomeMigration = read("supabase/migrations/20261213140000_taskbuddy_role_specific_welcome_timestamps.sql");
const faceMigration = read("supabase/migrations/20261213120000_partner_live_photo_and_face_auth_control.sql");
if (welcomeMigration.includes("customer_welcome_seen_at") && welcomeMigration.includes("partner_welcome_seen_at") && welcomeMigration.includes("admin_welcome_seen_at")) ok("Welcome state is tracked separately for each app role");
else fail("Role-specific welcome tracking migration is incomplete");
if (faceMigration.includes("partner_live_photos") && faceMigration.includes("partner-live-photos-private") && faceMigration.includes("Partner Face Authentication") && faceMigration.includes("partner_controls") && faceMigration.includes("false")) ok("Partner KYC photo storage is private and Partner Face Authentication defaults OFF");
else fail("Partner KYC privacy or default face-auth OFF migration is incomplete");
for (const app of ["customer","partner"]) {
  const html = read("apps/" + app + "/index.html");
  const authModule = "apps/" + app + "/modules/auth/otp-client.js";
  const authSource = exists(authModule) ? read(authModule) : html;
  if (html.includes("signInWithPassword") && authSource.includes("taskbuddy-phone-otp") && !html.includes("signInWithOAuth") && !html.includes("linkIdentity")) ok(app + " uses email/password login and verified-phone signup only");
  else fail(app + " authentication is not fully migrated from Google OAuth");
}
const partnerPackage = JSON.parse(read("apps/partner/package.json"));
const partnerHtml = read("apps/partner/index.html");
const customerPackage = JSON.parse(read("apps/customer/package.json"));
const customerHtml = read("apps/customer/index.html");
const livePhotoStart = partnerHtml.indexOf("partner-live-photo-card");
const livePhotoEnd = partnerHtml.indexOf('<div class="home-card hidden" id="essentialSkillsSection">');
const livePhotoSection = partnerHtml.slice(livePhotoStart, livePhotoEnd);
if (partnerPackage.dependencies?.["@capacitor/camera"] && partnerHtml.includes("CameraSource.Camera") && partnerHtml.includes("capture_method:\"in_app_camera\"") && !/type=["']file/i.test(livePhotoSection)) ok("Partner KYC uses native camera-only capture; gallery upload is absent");
else fail("Partner KYC camera-only capture or native camera dependency is missing");
if (customerPackage.dependencies?.["@capacitor/geolocation"] && partnerPackage.dependencies?.["@capacitor/geolocation"] && customerHtml.includes('feature_key","maps_provider"') && !androidWorkflow.includes("Keep disabled location and notification permissions out")) ok("Location permission is available only through feature-gated, user-initiated native access");
else fail("Location permission is missing native support or is not feature-gated");
const saarthiSource = read("supabase/functions/saarthi-chat/index.ts");
if (saarthiSource.includes("taskbuddy_user_preferences") && saarthiSource.includes("languageInstruction")) ok("SAARTHI reads the Customer language preference from the shared backend");
else fail("SAARTHI does not use the saved Customer language preference");
const partnerDispatchSource = read("supabase/functions/taskbuddy-booking-dispatch/index.ts");
const partnerOfferUi = read("apps/partner/index.html");
if (partnerDispatchSource.includes("taskbuddy_partner_offer_settings") && partnerDispatchSource.includes("response_timeout_seconds") && partnerDispatchSource.includes("timeoutSeconds * 1000") && partnerDispatchSource.includes("expires_at: offerExpiresAt")) ok("New Partner offers use the server-controlled timeout (10-second default)");
else fail("Partner dispatch does not enforce the approved 10-second offer response window");
if (partnerOfferUi.includes("data-offer-countdown") && partnerOfferUi.includes("data-expires-at") && partnerOfferUi.includes("Offer expired") && partnerOfferUi.includes("setInterval(updateCountdown,1000)")) ok("Partner app displays a live countdown and disables expired offers");
else fail("Partner offer countdown/expiry UI is incomplete");
const customerBookingForSource = read("apps/customer/index.html");
const partnerAssignedSource = read("apps/partner/index.html");
const partnerOfferEdgeSource = read("supabase/functions/taskbuddy-partner-offers/index.ts");
if (partnerOfferEdgeSource.includes('update({offer_status:"expired"})') && partnerOfferEdgeSource.includes('event_type:"partner_offer_no_response"') && partnerOfferEdgeSource.includes('outcome:"expired_without_response"')) ok("Expired Partner offers are recorded as no-response, distinct from explicit rejection");
else fail("Partner offer timeout is not persisted as a distinct no-response outcome");

if (customerBookingForSource.includes('id="bookingFor"') && customerBookingForSource.includes('id="bookingRecipientName"') && customerBookingForSource.includes('id="bookingRecipientPhone"') && customerBookingForSource.includes("service_recipient: bookingForSelect.value") && customerBookingForSource.includes("Service for: ")) ok("Customer can book a service for another person and see the recipient in booking history");
else fail("Customer booking-for-someone-else flow is incomplete");
if (partnerAssignedSource.includes("b.scope_snapshot?.service_recipient") && partnerAssignedSource.includes('href="tel:') && partnerAssignedSource.includes("recipientPhone")) ok("Assigned Partner can see the service recipient contact for that booking");
else fail("Assigned Partner recipient contact display is missing");
if (!partnerOfferEdgeSource.includes("service_recipient") && !partnerOfferEdgeSource.includes("phone_e164")) ok("Pending Partner offers do not expose the service recipient's private contact details");
else fail("Pending Partner offer payload exposes service recipient contact details before assignment");
const bookingOtpMigration = read("supabase/migrations/20261214150000_service_specific_non_expiring_booking_otp.sql");
const bookingStartOtp = read("supabase/functions/taskbuddy-booking-start-v2/index.ts");
const bookingCompletionOtp = read("supabase/functions/taskbuddy-booking-completion-v2/index.ts");
const customerBookingOtp = read("apps/customer/modules/booking/booking-start-otp.js");
const partnerBookingOtp = read("apps/partner/modules/booking/booking-start-otp.js");
if (["arrival","pickup","delivery","ride_start","completion"].every(stage => bookingOtpMigration.includes("'" + stage + "'")) && bookingOtpMigration.includes("verified_at") && bookingOtpMigration.includes("code_ciphertext") && bookingOtpMigration.includes("extensions.hmac") && !/expires_at\s+timestamptz\s+not null/i.test(bookingOtpMigration)) ok("Service-specific OTP stages use encrypted codes, keyed hashes and no expiry");
else fail("Service-specific OTP migration is missing a required stage or security property");
if (bookingStartOtp.includes("customer_code") && bookingStartOtp.includes("customer_status") && bookingStartOtp.includes("partner_status") && bookingStartOtp.includes("expires: false") && bookingStartOtp.includes("BOOKING_OTP_INVALID")) ok("Booking start API covers Customer retrieval/status and assigned Partner verification without expiry");
else fail("Booking start API is missing a Customer or Partner OTP action");
if (bookingCompletionOtp.includes("taskbuddy_booking_otp_generate_completion") && bookingCompletionOtp.includes("taskbuddy_booking_otp_verify") && bookingCompletionOtp.includes("expires: false")) ok("Completion API uses service-specific completion/delivery OTP verification");
else fail("Completion API is not using the service-specific non-expiring OTP flow");
if (customerBookingOtp.includes("customer_code") && partnerBookingOtp.includes("partner_status") && partnerBookingOtp.includes("action:\"verify\"")) ok("Customer and Partner OTP adapters use the stage-aware API");
else fail("Customer/Partner OTP adapters are out of sync with the stage-aware API");
if (read("supabase/config.toml").includes("[functions.taskbuddy-booking-start-v2]\nverify_jwt = true")) ok("Booking-start Edge Function requires JWT verification");
else fail("Booking-start Edge Function JWT verification is not configured");
if (read("apps/customer/index.html").includes("Ride Start OTP") && read("apps/partner/index.html").includes("Verify ride start") && read("apps/partner/index.html").includes("Complete ride")) ok("Bike Ride uses one Ride Start OTP and a separate non-OTP ride completion action");
else fail("Bike Ride one-stage OTP UI is incomplete");
if (read("apps/customer/index.html").includes('otp_workflow: "two_stage"') && bookingOtpMigration.includes("single_stage") && bookingOtpMigration.includes("enforce_booking_otp_workflow") && bookingOtpMigration.includes("reset_booking_stage_on_partner_reassignment") && bookingOtpMigration.includes("create or replace function private.guard_booking_participant_updates()")) ok("Other Personal Tasks supports Founder/system-selected one-stage or two-stage verification, defaulting safely to two stages");
else fail("Other Personal Tasks OTP workflow metadata is missing");
const otpSource = read("supabase/functions/taskbuddy-phone-otp/index.ts");
if (otpSource.includes("...(existing.user_metadata || {})") && read("supabase/config.toml").includes("[functions.taskbuddy-phone-otp]\nverify_jwt = false")) ok("Phone OTP preserves account metadata and keeps signup endpoint configuration");
else fail("Phone OTP metadata preservation or JWT configuration is missing");
if (!read("apps/founder/index.html").includes("(Preview)")) ok("Admin interface has no Preview label");
else fail("Admin interface still displays a Preview label");
for (const app of ["customer","partner","founder"]) {
  const html = read("apps/" + app + "/index.html");
  const interfaceHtml = app === "customer" ? html.replace(/<section id="languageIntro"[\s\S]*?<\/section>/, "") : html;
  const hasHindi = [...interfaceHtml].some(ch => { const cp = ch.codePointAt(0); return cp >= 0x0900 && cp <= 0x097f; });
  if (html.includes('lang="en"') && !hasHindi) ok(app + " source interface is English");
  else fail(app + " source interface contains non-English text or missing English document language");
  if (app !== "customer" || (read("apps/customer/onboarding-ui.js").includes("function languagePicker") && html.includes("tb-language-selected") && html.includes("taskbuddy:language-selected"))) ok("Customer first-launch language selection is wired to the shared preference table");
  else fail("Customer first-launch language selection is missing");
  const scripts = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)];
  for (let i=0;i<scripts.length;i++) {
    const checked = spawnSync(process.execPath, ["--check","--input-type=module"], { encoding:"utf8", input:scripts[i][1] });
    if (checked.status===0) ok(app + " inline module script " + (i+1) + " syntax");
    else fail(app + " inline module script " + (i+1) + " syntax error: " + (checked.stderr || checked.stdout));
  }
}
for (const app of ["customer","partner"]) {
  const source = "apps/" + app + "/rules-guide.js";
  const web = "apps/" + app + "/www/rules-guide.js";
  const html = read("apps/" + app + "/index.html");
  if (exists(source) && exists(web) && read(source) === read(web) && html.includes('from "./rules-guide.js"') && html.includes('mountTaskBuddyRulesGuide("' + app + '")')) ok(app + " in-app rules guide is bundled, source/www-synced and mounted");
  else fail(app + " in-app rules guide is missing, not mounted or source/www copies differ");
}
const buildCopySource = read("scripts/write-web-version.mjs");
if (buildCopySource.includes('customer: { directory: "apps/customer/www"') && buildCopySource.includes('partner: { directory: "apps/partner/www"') && buildCopySource.includes('"onboarding-ui.js","rules-guide.js"')) ok("Customer and Partner Pages/Android builds copy the in-app rules guide");
else fail("Customer or Partner Pages/Android build source list omits the in-app rules guide");
const founderAdminSource = read("apps/founder/admin.js");
const founderAdminWeb = read("apps/founder/www/admin.js");
const featureControlHandler = founderAdminSource.slice(founderAdminSource.indexOf("async function loadFeatureControls"), founderAdminSource.indexOf("async function loadBookingsAdmin"));
if (founderAdminSource === founderAdminWeb && founderAdminSource.includes('!navigator.onLine||activeModule==="feature-controls"') && founderAdminSource.includes('activeModule!=="feature-controls")moduleStatus.textContent="Realtime connected') && featureControlHandler.includes('moduleStatus.textContent="SUCCESS"') && featureControlHandler.includes('moduleStatus.textContent="FAILED"') && featureControlHandler.includes('toggle.setAttribute("aria-checked",String(next))')) ok("Founder Feature Switch is source/www-synced, excluded from background refresh and reports only SUCCESS/FAILED");
else fail("Founder Feature Switch background-refresh isolation, selected-switch state handling or source/www parity is incomplete");
const growthLedgerMigration = read("supabase/migrations/20261227140000_taskbuddy_growth_and_partner_finance_ledgers.sql");
const growthLedgerTables = [
  "taskbuddy_loyalty_accounts","taskbuddy_loyalty_points_ledger","taskbuddy_membership_tiers",
  "taskbuddy_customer_memberships","taskbuddy_campaigns","taskbuddy_coupons",
  "taskbuddy_coupon_redemptions","taskbuddy_referral_codes","taskbuddy_referral_attributions",
  "taskbuddy_referral_profit_ledger","taskbuddy_partner_cash_credit_accounts",
  "taskbuddy_partner_cash_credit_ledger","taskbuddy_partner_payout_requests",
  "taskbuddy_refund_requests","taskbuddy_partner_offer_settings"
];
for (const table of growthLedgerTables) {
  if (growthLedgerMigration.includes("create table if not exists public." + table)) ok("Growth/finance migration defines " + table);
  else fail("Growth/finance migration is missing " + table);
}
if (growthLedgerMigration.includes("enable row level security") && growthLedgerMigration.includes("to authenticated using (user_id = (select auth.uid()))") && growthLedgerMigration.includes("to service_role")) ok("Growth/finance migration enables RLS and separates owner read from server-only writes");
else fail("Growth/finance migration RLS or service-role-only write controls are incomplete");
if (growthLedgerMigration.includes("1500") && growthLedgerMigration.includes("verified_net_profit") && growthLedgerMigration.includes("interval") === false && growthLedgerMigration.includes("response_timeout_seconds")) ok("Approved cash-credit default, net-profit referral basis and offer timeout setting are represented");
else fail("Growth/finance migration is missing an approved rule invariant");
if (!exists("node_modules")) warn("node_modules absent; JavaScript syntax checks ran, dependency checks were not run");
console.log(`\nResult: ${failed} failure(s), ${warned} warning(s).`);
if (failed) process.exitCode = 1;
else console.log("Repository-level checks passed. Run live provider/device tests separately as documented.");
