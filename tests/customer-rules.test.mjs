import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");
const profileSource = read("apps/customer/modules/profile/customer-workspace.js");
const profileAndroid = read("apps/customer/www/modules/profile/customer-workspace.js");
const customerSource = read("apps/customer/index.html");
const customerAndroid = read("apps/customer/www/index.html");
const partnerSource = read("apps/partner/index.html");
const partnerAndroid = read("apps/partner/www/index.html");
const partnerOffersFunction = read("supabase/functions/taskbuddy-partner-offers/index.ts");
const founderAdminSource = read("apps/founder/admin.js");
const founderAdminAndroid = read("apps/founder/www/admin.js");
const otpFunction = read("supabase/functions/taskbuddy-phone-otp/index.ts");
const accountFunction = read("supabase/functions/taskbuddy-create-app-account/index.ts");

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

test("Customer signup requires mobile OTP, email, password, name, DOB and gender", () => {
  assert.match(customerSource, /<input id="signupPassword" type="password"[^>]+required>/);
  assert.match(customerSource, /taskbuddy_customer_otp_verified/);
  assert.match(customerSource, /challenge_id:challengeId,email,password,gender/);
  assert.match(accountFunction, /password = String\(body\.password/);
  assert.match(accountFunction, /auth\.admin\.createUser\(\{[\s\S]*?phone, email, password, phone_confirm: true, email_confirm: false/);
  assert.match(accountFunction, /verifiedChallenge/);
  assert.doesNotMatch(customerSource, /Google Sign.?in/i);
});

test("Customer login supports email/password and mobile OTP; password recovery is deep-link aware", () => {
  assert.match(customerSource, /signInWithPassword\(\{ email, password \}\)/);
  assert.match(customerSource, /Send login OTP/);
  assert.match(otpFunction, /generateLink\(\{[\s\S]*?type: "magiclink"/);
  const otpLogin = otpFunction.slice(otpFunction.indexOf('if (body.action === "login")'), otpFunction.indexOf("const role = appName;"));
  assert.doesNotMatch(otpLogin, /updateUserById/);
  assert.match(customerSource, /resetPasswordForEmail\(email, \{ redirectTo: customerEmailRedirect \}\)/);
  assert.match(customerSource, /type === "recovery"/);
  assert.match(customerSource, /event === "PASSWORD_RECOVERY"/);
  assert.ok(customerSource.indexOf("event !== \\"PASSWORD_RECOVERY\\"") < customerSource.indexOf("if (window.location.search.includes(\\"token_hash=\\")"), "recovery listener must be registered before callback processing");
  assert.match(customerSource, /updateUser\(\{ password \}\)/);
  assert.match(customerSource, /taskbuddy:\/\/auth\/callback/);
  assert.match(customerSource, /appUrlOpen/);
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

test("Customer Settings exposes all ten approved account sections", () => {
  for (const label of ["1. My Profile","2. Saved Addresses","3. Payment & Wallet","4. Notifications","5. Language","6. Account Security","7. Privacy & Permissions","8. Help & Support","9. Delete Account","10. Logout"]) {
    assert.ok(profileSource.includes(label), "missing settings section: "+label);
  }
  assert.match(profileSource, /preferred_language/);
  assert.match(profileSource, /taskbuddy_notification_preferences/);
  assert.match(profileSource, /taskbuddy_account_deletion_requests|customer_account_deletion_requests/);
});

test("Customer booking form supports search, GPS and a movable service pin", () => {
  assert.match(customerSource, /bookingLocationSearch/);
  assert.match(customerSource, /bookingLocationMap/);
  assert.match(customerSource, /photon\.komoot\.io\/api/);
  assert.match(customerSource, /setSelectedLocation\(lat,lng,"place_search"\)/);
  assert.match(customerSource, /latitude: selectedLocation\?\.lat/);
  assert.match(customerSource, /longitude: selectedLocation\?\.lng/);
});

test("Customer location picker supports explicit place search and draggable map pin", () => {
  assert.match(profileSource, /photon\.komoot\.io\/api/);
  assert.match(profileSource, /marker\.on\("dragend"/);
  assert.match(profileSource, /map\.on\("click"/);
  assert.match(profileSource, /latitude/);
  assert.match(profileSource, /longitude/);
});

test("Customer booking history paginates, hides internal booking identifiers and opens details", () => {
  assert.match(profileSource, /\.range\(from,to\)/);
  assert.match(profileSource, /loadBookingDetails\(booking\)/);
  assert.match(profileSource, /booking_events/);
  assert.match(profileSource, /Print booking summary \/ Save as PDF/);
  assert.match(profileSource, /Print payment receipt\(s\)/);
  assert.doesNotMatch(profileSource, /booking_number\|\|/);
  assert.doesNotMatch(profileSource, /Booking \+String\(booking\.booking_number/);
});

test("Customer notification updates are restricted to read acknowledgement columns", () => {
  assert.match(profileSource, /update\(\{read_at:new Date\(\)\.toISOString\(\)\}\)/);
  const grantMigration = read("supabase/migrations/20261215133000_customer_notification_column_grants.sql");
  assert.match(grantMigration, /grant update\(read_at,seen_at\)/i);
  assert.match(grantMigration, /revoke all on table public\.taskbuddy_notifications/i);
});

test("Customer deletion is a review request, never an immediate Auth user deletion", () => {
  const migration = read("supabase/migrations/20261215130000_customer_settings_and_deletion.sql");
  assert.match(migration, /customer_account_deletion_requests/);
  assert.match(migration, /status='pending'/);
  assert.doesNotMatch(profileSource, /auth\.admin\.deleteUser/);
  assert.match(profileSource, /Your account remains active until the request is reviewed and completed/);
});

test("Staging OTA telemetry uses the non-production Android package IDs", () => {
  assert.match(customerSource, /taskbuddyConfirmAppReady\?\.\("com\.taskbuddy\.customer\.staging"\)/);
  assert.match(partnerSource, /taskbuddyConfirmAppReady\?\.\("com\.taskbuddy\.partner\.staging"\)/);
  assert.match(founderAdminSource, /taskbuddyConfirmAppReady\?\.\("com\.taskbuddy\.admin\.staging"\)/);
  assert.equal(founderAdminSource, founderAdminAndroid);
  const ota = read("supabase/functions/taskbuddy-ota-update/index.ts");
  for (const app of ["customer","partner","admin"]) assert.match(ota,new RegExp("com\\.taskbuddy\\."+app+"\\.staging"));
});

test("Internal booking number is not shown or sent to Customer or Partner offer screens", () => {
  assert.doesNotMatch(customerSource, /booking_number/);
  assert.doesNotMatch(profileSource, /booking_number/);
  assert.doesNotMatch(partnerSource, /booking_number/);
  assert.doesNotMatch(partnerOffersFunction, /booking_number/);
  assert.match(partnerOffersFunction, /return \{offer_id:o\.id,service_name:/);
  assert.equal(partnerSource, partnerAndroid);
  assert.match(partnerSource, /Open assigned service pin in Maps/);
  assert.match(partnerSource, /address_snapshot/);
});

test("Customer email verification and email changes return to the native app", () => {
  assert.match(customerSource, /taskbuddy:\/\/auth\/callback/);
  assert.match(customerSource, /appUrlOpen/);
  assert.match(profileSource, /customerEmailCallbackUrl/);
  assert.match(profileSource, /emailRedirectTo:customerEmailCallbackUrl\(\)/);
});

test("All staging Android apps use the isolated Supabase OTA endpoint and disable automatic bundle updates", () => {
  for (const app of ["customer","partner","founder"]) {
    const config = read("apps/"+app+"/capacitor.config.ts");
    assert.match(config, /ikiwbynlobyyquiwwymp\.supabase\.co/);
    assert.match(config, /autoUpdate: 'none'/);
    assert.match(config, /appId: 'com\.taskbuddy\.(customer|partner|admin)\.staging'/);
    assert.match(config, /appName: .*Staging/);
    assert.doesNotMatch(config, /pmfsdxdtaeoahibvcqnx/);
  }
});

test("Customer signup does not create an account before OTP and required profile validation", () => {
  const otpGate = customerSource.indexOf("taskbuddy_customer_otp_verified");
  const accountCall = customerSource.indexOf("taskbuddy-create-app-account");
  assert.ok(otpGate >= 0 && accountCall > otpGate);
  assert.match(customerSource, /email verification is pending/i);
  assert.match(customerSource, /emailRedirectTo: customerEmailRedirect/);
});
