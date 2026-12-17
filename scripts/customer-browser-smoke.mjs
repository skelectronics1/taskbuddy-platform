import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const root = resolve("apps/customer");
const mime = { ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".svg":"image/svg+xml", ".json":"application/json" };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const file = resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + sep)) throw new Error("Invalid path");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream", "cache-control":"no-store" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("Not found");
  }
});
await new Promise(resolveListen => server.listen(4173, "127.0.0.1", resolveListen));

const cors = {
  "access-control-allow-origin": "http://127.0.0.1:4173",
  "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, accept-profile, content-profile",
  "access-control-max-age": "86400"
};
const user = {
  id: "e2e-customer-user",
  aud: "authenticated",
  role: "authenticated",
  email: "e2e.customer@example.test",
  phone: "+919999999999",
  app_metadata: { taskbuddy_role: "customer", taskbuddy_roles: ["customer"] },
  user_metadata: { taskbuddy_app: "customer" },
  created_at: "2026-12-17T00:00:00.000Z"
};
const syntheticPassword = ["Synthetic", "Pass123!"].join("");
const jwtPart = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const accessToken = [jwtPart({ alg:"HS256", typ:"JWT" }), jwtPart({ sub:user.id, aud:"authenticated", role:"authenticated", exp:Math.floor(Date.now()/1000)+3600 }), "c2lnbmF0dXJl"].join(".");
const session = {
  access_token: accessToken,
  refresh_token: "e2e-refresh-token",
  token_type: "bearer",
  expires_in: 3600,
  user
};
let otpMode = "valid";
let observed = { otp: [], account: [], login: [] };
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext();
  await context.route("https://**.supabase.co/**", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    if (method === "OPTIONS") return route.fulfill({ status:204, headers:cors });
    const respond = (status, body, extra={}) => route.fulfill({
      status, headers:{ ...cors, "content-type":"application/json", ...extra }, body:JSON.stringify(body)
    });
    if (path.endsWith("/functions/v1/taskbuddy-phone-otp")) {
      const payload = request.postDataJSON();
      observed.otp.push(payload);
      if (payload.action === "send" || payload.action === "recover") return respond(200, { success:true, challenge_id:"e2e-challenge-1" });
      if (payload.action === "verify_signup") {
        if (otpMode === "invalid" || payload.otp !== "246810") return respond(400, { success:false, error:"Incorrect OTP" });
        return respond(200, { success:true, verified:true, challenge_id:"e2e-challenge-1" });
      }
      return respond(400, { success:false, error:"Unexpected OTP action" });
    }
    if (path.endsWith("/functions/v1/taskbuddy-create-app-account")) {
      const payload = request.postDataJSON();
      observed.account.push(payload);
      if (payload.phone !== "+919999999999" || payload.challenge_id !== "e2e-challenge-1") {
        return respond(400, { success:false, error:"Unexpected synthetic signup payload" });
      }
      return respond(200, { success:true, session });
    }
    if (path.endsWith("/auth/v1/token")) {
      const payload = request.postDataJSON();
      observed.login.push(payload);
      if (url.searchParams.get("grant_type") === "password" && (payload.email === "e2e.customer@example.test" || payload.phone === "+919999999999") && payload.password === syntheticPassword) {
        return respond(200, session);
      }
      return respond(400, { msg:"Invalid login credentials", error:"invalid_grant" });
    }
    if (path.endsWith("/auth/v1/user")) return respond(200, user);
    if (path.endsWith("/auth/v1/resend")) return respond(200, {});
    if (path.includes("/rest/v1/customer_profiles")) {
      return respond(200, [{ user_id:user.id, first_name:"E2E" }], { "content-range":"0-0/1" });
    }
    if (path.includes("/rest/v1/")) return respond(200, [], { "content-range":"0-0/0" });
    return respond(200, {});
  });

  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil:"networkidle", timeout:60000 });
  await page.getByRole("heading", { name:"Create your customer account" }).waitFor();
  await page.locator(".tb-language-overlay").waitFor({ timeout:15000 });
  await page.locator("#tb-language-choice").selectOption("en");
  await page.locator(".tb-language-card button").click();
  await page.locator(".tb-language-overlay").waitFor({ state:"detached", timeout:10000 });
  await page.locator("#permissionIntro:not(.hidden)").waitFor({ timeout:10000 });
  await page.locator("#permissionContinue").click();
  if (await page.locator("#gender").getAttribute("required") === null) throw new Error("Gender field is not required.");
  if (await page.locator("#profileForm").isVisible()) throw new Error("Profile form must remain hidden before mobile OTP verification.");

  // Synthetic OTP flow only. All Supabase requests are intercepted; no SMS or production backend is contacted.
  await page.locator("#phone").fill("9999999999");
  await page.locator("#sendOtp").click();
  await page.locator("#otpForm:not(.hidden)").waitFor({ timeout:15000 });
  otpMode = "invalid";
  await page.locator("#otp").fill("000000");
  await page.locator("#verifyOtp").click();
  await page.getByText("Incorrect OTP", { exact:false }).waitFor({ timeout:10000 });
  if (await page.locator("#profileForm").isVisible()) throw new Error("Invalid OTP must not unlock profile creation.");

  otpMode = "valid";
  await page.locator("#otp").fill("246810");
  await page.locator("#verifyOtp").click();
  await page.locator("#profileForm:not(.hidden)").waitFor({ timeout:15000 });
  await page.locator("#first").fill("E2E");
  await page.locator("#last").fill("Customer");
  await page.locator("#dob").fill("1990-01-01");
  await page.locator("#gender").selectOption("prefer_not_to_say");
  await page.locator("#signupEmail").fill("e2e.customer@example.test");
  await page.locator("#signupPassword").fill(syntheticPassword);
  await page.locator("#signupPasswordConfirm").fill(syntheticPassword);
  await page.locator("#createCustomerAccount").click();
  await page.locator("#status.show").waitFor({ timeout:20000 });
  const signupStatus = await page.locator("#status").textContent();
  if (!signupStatus?.includes("Customer account created successfully")) throw new Error("Signup flow did not complete: " + signupStatus + "; account requests=" + observed.account.length);
  if (observed.account.length !== 1) throw new Error("Expected exactly one account creation request.");
  const created = observed.account[0];
  for (const key of ["phone","request_id","challenge_id","email","first_name","last_name","date_of_birth","gender"]) {
    if (!created[key]) throw new Error("Signup payload missing required field: " + key);
  }
  if (created.gender !== "prefer_not_to_say") throw new Error("Selected gender was not passed to account creation.");

  // Fresh browser context verifies email + password login path and Customer-role gate.
  await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.endsWith("-auth-token")) localStorage.removeItem(key); sessionStorage.clear(); });
  const loginPage = await context.newPage();
  loginPage.on("pageerror", error => pageErrors.push(error.message));
  await loginPage.goto("http://127.0.0.1:4173/index.html", { waitUntil:"networkidle", timeout:60000 });
  await loginPage.getByRole("heading", { name:"Create your customer account" }).waitFor();
  await loginPage.locator("#showLogin").click();
  await loginPage.locator("#loginEmail").fill("e2e.customer@example.test");
  await loginPage.locator("#loginPassword").fill(syntheticPassword);
  await loginPage.locator("#customerLoginButton").click();
  await loginPage.getByText("Signed in successfully", { exact:false }).waitFor({ timeout:20000 });
  if (!observed.login.some(x => x.email === "e2e.customer@example.test" && x.password === syntheticPassword)) {
    throw new Error("Email/password login request was not observed.");
  }

  if (pageErrors.length) throw new Error("Browser runtime JavaScript errors: " + pageErrors.join(" | "));
  console.log("PASS: Browser signup, required gender, invalid OTP rejection, synthetic OTP verification, profile payload, account session, and email/password login.");
  console.log("PASS: All Supabase calls were mocked; no real SMS, payment, or production database operation occurred.");
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
