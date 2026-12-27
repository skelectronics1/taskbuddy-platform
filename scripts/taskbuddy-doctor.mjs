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
  "supabase/migrations/20261227233000_booking_live_location_mutual_consent.sql",
  "supabase/migrations/20261227230000_cus092_immutable_booking_identity.sql",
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
const cus092Migration = read("supabase/migrations/20261227230000_cus092_immutable_booking_identity.sql");
if (cus092Migration.includes("private.guard_booking_identity_immutable") && cus092Migration.includes("new.id is distinct from old.id") && cus092Migration.includes("new.booking_number is distinct from old.booking_number") && cus092Migration.includes("before update of id, booking_number") && cus092Migration.includes("security invoker")) ok("CUS-092 internal Booking ID and customer-facing Booking Reference have an immutable database guard");
else fail("CUS-092 immutable Booking ID / Booking Reference database guard is incomplete");

const liveConsentMigration = read("supabase/migrations/20261227233000_booking_live_location_mutual_consent.sql");
if (liveConsentMigration.includes("taskbuddy_set_booking_location_consent") && liveConsentMigration.includes("customer_consented_at is not null") && liveConsentMigration.includes("partner_consented_at is not null") && liveConsentMigration.includes("Mutual Customer and Partner consent is required") && liveConsentMigration.includes("reset_booking_live_location_on_lifecycle_change") && liveConsentMigration.includes("delete from public.booking_live_locations") && liveConsentMigration.includes("captured_at >= now() - interval '5 minutes'") && liveConsentMigration.includes("Booking participants read mutually consented fresh live location")) ok("Live Location requires mutual booking consent and resets on withdrawal/reassignment/completion/cancellation");
else fail("Live Location mutual-consent/lifecycle migration contract is incomplete");

const walletRefundMigration = read("supabase/migrations/20261227235000_customer_wallet_admin_refund_credit.sql");
if (walletRefundMigration.includes("taskbuddy_admin_credit_customer_wallet_refund") && walletRefundMigration.includes("taskbuddy_admin_has_permission('finance.refund_wallet_credit')") && walletRefundMigration.includes("customer_wallet_transactions_owner_read") && walletRefundMigration.includes("REFUND_ALREADY_CREDITED_OR_IDEMPOTENCY_CONFLICT") && walletRefundMigration.includes("admin_audit_log") && walletRefundMigration.includes("guard_customer_wallet_transaction_immutable") && walletRefundMigration.includes("customer_wallet_balances")) ok("Customer wallet refund credits are Admin-permission gated, idempotent, append-only, auditable and customer-readable");
else fail("Customer wallet refund-credit ledger/RPC is missing a required security or audit control");

const customerWalletModule = read("apps/customer/modules/profile/customer-workspace.js");
if (customerWalletModule.includes('data-tab="wallet"') && customerWalletModule.includes("async function loadWallet()") && customerWalletModule.includes("transaction_id") && customerWalletModule.includes("Refund reference:") && customerWalletModule.includes("loadWallet().catch")) ok("Customer Wallet shows balance and transaction/refund history without blocking other Centre features");
else fail("Customer Wallet UI/history integration is incomplete");
if (read("apps/founder/admin.js").includes("taskbuddy_admin_lookup_booking_for_refund") && read("apps/founder/admin.js").includes("taskbuddy_admin_credit_customer_wallet_refund") && read("apps/founder/admin.js").includes("Founder-only control") && read("apps/founder/admin.js") === read("apps/founder/www/admin.js")) ok("Founder Admin refund-credit UI uses booking lookup, audited RPC and identical Android/web source");
else fail("Founder Admin wallet refund-credit UI or source/www parity is incomplete");
if (customerWalletModule === read("apps/customer/www/modules/profile/customer-workspace.js")) ok("Customer wallet module source and Android www copy match");
else fail("Customer wallet module source/www parity mismatch");
const walletRefundMigrationFull = read("supabase/migrations/20261227235000_customer_wallet_admin_refund_credit.sql");
if (walletRefundMigrationFull.includes("taskbuddy_admin_lookup_booking_for_refund") && walletRefundMigrationFull.includes("finance.refund_wallet_credit")) ok("Admin wallet refund booking lookup is permission-gated");
else fail("Admin wallet refund booking lookup permission contract is missing");

const walletPaymentMigration = read("supabase/migrations/20261227235000_customer_wallet_admin_refund_credit.sql");
if (walletPaymentMigration.includes("taskbuddy_customer_pay_booking_from_wallet") && walletPaymentMigration.includes("INSUFFICIENT_WALLET_BALANCE") && walletPaymentMigration.includes("WALLET_PAYMENT_EXCEEDS_CURRENT_BOOKING_DUE") && walletPaymentMigration.includes("pg_advisory_xact_lock") && walletPaymentMigration.includes("service_debit")) ok("Customer wallet payments are atomic, idempotent, booking-scoped and limited by wallet balance and current booking due");
else fail("Customer wallet payment RPC is missing a required balance, due or concurrency guard");
if (walletPaymentMigration.includes("REFUND_EXCEEDS_VERIFIED_PAID_AMOUNT") && walletPaymentMigration.includes("purpose <> 'gateway_test'") && walletPaymentMigration.includes("prior_wallet_refunds")) ok("Admin wallet refunds cannot exceed verified non-test paid amounts net of prior wallet refunds");
else fail("Admin wallet refund verified-paid cap is incomplete");
if (read("apps/customer/index.html").includes("taskbuddy_customer_pay_booking_from_wallet") && read("apps/customer/index.html").includes("Pay from Wallet") && read("apps/customer/index.html").includes("walletBalance")) ok("Customer booking UI supports explicit partial/full wallet payment");
else fail("Customer booking wallet payment UI is not wired to the secure RPC");
if (read("supabase/functions/taskbuddy-cashfree-payments/index.ts").includes("customer_wallet_transactions?select=amount") && read("supabase/functions/taskbuddy-cashfree-payments/index.ts").includes("walletPaidRows")) ok("Cashfree remaining-due calculation includes prior wallet payments");
else fail("Cashfree booking balance calculation does not include wallet debits");

if (!exists("node_modules")) warn("node_modules absent; JavaScript syntax checks ran, dependency checks were not run");
console.log(`\nResult: ${failed} failure(s), ${warned} warning(s).`);
if (failed) process.exitCode = 1;
else console.log("Repository-level checks passed. Run live provider/device tests separately as documented.");
