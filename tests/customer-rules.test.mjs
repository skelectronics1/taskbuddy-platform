import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");
const profileSource = read("apps/customer/modules/profile/customer-workspace.js");
const profileAndroid = read("apps/customer/www/modules/profile/customer-workspace.js");
const customerSource = read("apps/customer/index.html");
const customerAndroid = read("apps/customer/www/index.html");
const otpFunction = read("supabase/functions/taskbuddy-phone-otp/index.ts");
const accountFunction = read("supabase/functions/taskbuddy-create-app-account/index.ts");
const bookingReadinessMigration = read("supabase/migrations/20261224090000_enforce_booking_workflow_and_partner_coverage.sql");
const founderAdminSource = read("apps/founder/admin.js");
const founderAdminBundle = read("apps/founder/www/admin.js");
const partnerKycGuardMigration = read("supabase/migrations/20261224091000_require_verified_partner_kyc_for_activation.sql");
const partnerTrainingGateMigration = read("supabase/migrations/20261224085500_partner_training_gate_foundation.sql");
const bookingDispatch = read("supabase/functions/taskbuddy-booking-dispatch/index.ts");
const partnerOffers = read("supabase/functions/taskbuddy-partner-offers/index.ts");
const cashfreePayments = read("supabase/functions/taskbuddy-cashfree-payments/index.ts");
const supabaseConfig = read("supabase/config.toml");
const customerCatalog = read("apps/customer/modules/services/catalog.js");
const customerCatalogBundle = read("apps/customer/www/modules/services/catalog.js");

test("Customer web source and Android bundle mirrors stay identical", () => {
  assert.equal(profileSource, profileAndroid);
  assert.equal(customerSource, customerAndroid);
});

test("Customer signup and profile editing require a supported gender value", () => {
  assert.match(customerSource, /<select id="gender" required>/);
  assert.match(profileSource, /<select name="gender" required>/);
  assert.match(profileSource, /if\(!\["male","female","other","prefer_not_to_say"\]\.includes\(gender\)\)/);
  assert.match(profileSource, /gender,updated_at:/);
});

test("Customer and Partner authentication preserve user-chosen passwords with signup-only mobile OTP", () => {
  assert.match(customerSource, /id="signupPassword"[^>]+type="password"/);
  assert.match(customerSource, /id="loginPassword"[^>]+type="password"/);
  assert.match(customerSource, /supabase\.auth\.signInWithPassword\(credentials\)/);
  assert.doesNotMatch(customerSource, /Send login OTP|Verify OTP &amp; Sign in/);
  assert.match(accountFunction, /const password = String\(body\.password \?\? ""\)/);
  assert.match(accountFunction, /password\.length < 12/);
  assert.doesNotMatch(accountFunction, /TbOtp-/);
  assert.doesNotMatch(otpFunction, /send_login|customer_login|partner_login/);
  assert.doesNotMatch(customerSource, /Google Sign.?in/i);
});

test("Customer account creation requires an app-bound verified OTP and complete profile before Auth user creation", () => {
  const challengeCheck = accountFunction.indexOf("verifiedChallenge");
  const genderCheck = accountFunction.indexOf('includes(gender)');
  const authCreate = accountFunction.indexOf("auth.admin.createUser");
  assert.ok(challengeCheck >= 0 && genderCheck >= 0 && authCreate >= 0);
  assert.ok(challengeCheck < authCreate, "OTP challenge must be checked before Auth user creation");
  assert.ok(genderCheck < authCreate, "gender must be validated before Auth user creation");
  assert.match(accountFunction, /first_name: first, last_name: last, date_of_birth: dob, gender/);
});

test("Customer email verification messages do not expose an obsolete password-reset path", () => {
  assert.doesNotMatch(customerSource, /password reset or verification link/i);
  assert.match(customerSource, /email verification link could not be opened/i);
});

test("Booking creation fails closed until service workflow and eligible Partner coverage are configured", () => {
  assert.match(bookingReadinessMigration, /SERVICE_WORKFLOW_NOT_CONFIGURED/);
  assert.match(bookingReadinessMigration, /BOOKING_PARTNER_COVERAGE_UNAVAILABLE/);
  assert.match(bookingReadinessMigration, /onboarding_status = 'verified'/);
  assert.match(bookingReadinessMigration, /availability_status = 'available'/);
  assert.match(bookingReadinessMigration, /vehicle_type = 'cycle'/);
  assert.match(bookingReadinessMigration, /identity_type = 'vehicle_rc'/);
  assert.match(bookingReadinessMigration, /identity_type = 'driving_license'/);
  assert.match(bookingReadinessMigration, /pet_care_opt_in = true/);
  assert.match(bookingReadinessMigration, /d.status = 'approved'/);
});

test("Partner activation is blocked when KYC provider is OFF and does not require universal PAN/DL", () => {
  assert.equal(founderAdminSource, founderAdminBundle);
  assert.match(founderAdminSource, /const required=\["aadhaar"\]/);
  assert.match(founderAdminSource, /Partner KYC provider is OFF: Partner activation is blocked/);
  assert.doesNotMatch(founderAdminSource, /manual activation mode \(KYC provider paused\)/);
  assert.match(partnerKycGuardMigration, /feature_key='partner_kyc_provider' and enabled/);
  assert.match(partnerKycGuardMigration, /identity_type = 'aadhaar'/);
  assert.doesNotMatch(partnerKycGuardMigration, /identity_type = 'pan'/);
  assert.doesNotMatch(partnerKycGuardMigration, /identity_type = 'driving_license'/);
});

test("Mandatory Partner training is fail-closed for offers, assignments and booking eligibility", () => {
  assert.match(partnerTrainingGateMigration, /create table if not exists public\.partner_training_completions/);
  assert.match(partnerTrainingGateMigration, /enable row level security/);
  assert.match(partnerTrainingGateMigration, /revoke all on table public\.partner_training_completions from public, anon, authenticated/);
  assert.match(partnerTrainingGateMigration, /PARTNER_TRAINING_NOT_PASSED/);
  assert.match(partnerTrainingGateMigration, /certificate_issued_at is not null/);
  assert.match(bookingReadinessMigration, /public\.partner_training_completions/);
  assert.match(bookingDispatch, /from\("partner_training_completions"\)/);
  assert.match(bookingDispatch, /partner_job_acceptance/);
  assert.match(partnerOffers, /from\("partner_training_completions"\)/);
  assert.match(partnerOffers, /Complete the current mandatory TaskBuddy training/);
});

test("Customer catalog keeps services visible but disables booking until a workflow is configured", () => {
  assert.equal(customerCatalog, customerCatalogBundle);
  assert.match(customerCatalog, /category\.workflow_config/);
  assert.match(customerCatalog, /Service setup in progress/);
  assert.match(customerCatalog, /!workflowConfigured/);
  assert.match(customerCatalog, /next\.disabled=.*workflowConfigured/);
});

test("Cashfree checkout returns to the canonical Customer website and remains sandbox-gated", () => {
  assert.match(cashfreePayments, /const APP_URL = "https:\/\/taskbuddy-customer\.pages\.dev"/);
  assert.match(cashfreePayments, /https:\/\/sandbox\.cashfree\.com\/pg/);
  assert.match(cashfreePayments, /feature_key=eq\.cashfree_payments/);
  assert.match(cashfreePayments, /verifyWebhook/);
});

test("Cashfree payment and Partner KYC Edge Function JWT settings are declared", () => {
  assert.match(supabaseConfig, /\[functions\.taskbuddy-cashfree-payments\]\s+verify_jwt = false/);
  assert.match(supabaseConfig, /\[functions\.taskbuddy-kyc-rc-verify\]\s+verify_jwt = true/);
});
