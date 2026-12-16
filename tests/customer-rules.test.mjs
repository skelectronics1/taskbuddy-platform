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

test("Customer authentication UI is mobile OTP-only, with no user password field", () => {
  assert.match(customerSource, /Send login OTP/);
  assert.match(customerSource, /Verify OTP &amp; Sign in/);
  assert.doesNotMatch(customerSource, /<input[^>]+type=["']password["']/i);
  assert.doesNotMatch(customerSource, /Google Sign.?in/i);
  assert.match(otpFunction, /sign in using your registered mobile number and OTP/i);
  assert.doesNotMatch(otpFunction, /sign in with your email and password/i);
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
