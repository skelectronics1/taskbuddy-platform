import { chromium } from "playwright";
import { readFile } from "node:fs/promises";

const app = process.argv[2];
const baseUrl = process.argv[3] || "http://127.0.0.1:4173";
const contracts = {
  customer: {
    title: "TaskBuddy",
    visible: ["#phone"],
    present: ["#otp", "#loginEmail", "#gender", "#customerLocationText", "#customerHomeAddress", "#customerSetHomeAddress", "#customerUseHomeLocation", "#customerPickMap", "#bookingPickMap", "#customerMapPicker", "#customerGoogleMap", "#customerGoogleMapWeb", "#customerMapSearch", "#customerOpenHomeMap", "#bookingReview", ".tb-market-hero", ".tb-booking-flow"]
  },
  partner: {
    title: "TaskBuddy Partner",
    visible: ["#phone"],
    present: ["#otp", "#partnerLocationCard", "#partnerLocationStatus", "#partnerUseCurrentLocation", "#partnerPermissionIntro", "#partnerPermissionAllow", "#partnerPermissionSkip", "#partnerLocationPermissionStatus"]
  },
  founder: {
    title: "Unified Admin Workspace | TaskBuddy",
    visible: ["#admin-login-id", "#admin-password"],
    present: ["#admin-nav-search", "#tb-admin-splash"]
  }
};
const contract = contracts[app];
if (!contract) throw new Error("Usage: node scripts/taskbuddy-browser-smoke.mjs <customer|partner|founder> [url]");

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.stack || error.message));
  // Keep the smoke test offline from production services: no auth, OTP, payment or database calls.
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1" || url.hostname === "localhost") return route.continue();
    if (url.hostname.endsWith("supabase.co")) {
      if (url.pathname.endsWith("/rest/v1/taskbuddy_feature_controls") && url.searchParams.get("feature_key") === "eq.maps_provider") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ enabled: true }) });
      }
      return route.abort();
    }
    return route.continue();
  });
  const response = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!response?.ok()) throw new Error(`Web entrypoint returned HTTP ${response?.status() ?? "no response"}`);
  await page.waitForFunction(() => document.readyState === "complete", null, { timeout: 15000 });
  await page.waitForFunction(() => !!window.taskbuddyLifecycle, null, { timeout: 5000 });
  if (await page.evaluate(() => window.taskbuddyLifecycle.role) !== (app === "founder" ? "admin" : app)) throw new Error("Shared app lifecycle bridge did not initialize for the current role.");
  if ((await page.title()).trim() !== contract.title) {
    throw new Error(`Unexpected page title: ${await page.title()}`);
  }
  // First-launch onboarding overlays are tested separately; remove them here so role UI controls can be exercised offline.
  await page.evaluate(() => {
    document.querySelectorAll(".tb-language-overlay,.tb-permission-overlay,.tb-gold-overlay,#taskbuddy-splash").forEach(element => element.remove());
    localStorage.setItem("tb-language-selected", "yes");
    localStorage.setItem("tb-permission-intro-seen", "yes");
  });
  if (app === "partner") {
    const partnerSource = await readFile("apps/partner/index.html", "utf8");
    for (const token of ['id="partnerProfileFolders"', 'data-partner-profile-folder="details"', 'data-partner-profile-folder="identity"', 'data-partner-profile-folder="security"', 'data-partner-profile-folder="preferences"', "function activatePartnerProfileFolder", 'partnerProfileFolders?.hidden']) {
      if (!partnerSource.includes(token)) throw new Error("Partner dedicated profile-screen contract missing: " + token);
    }
    await page.locator("#partnerPermissionIntro").waitFor({ state: "visible", timeout: 5000 });
    await page.locator("#partnerPermissionSkip").click();
    await page.locator("#partnerPermissionIntro").waitFor({ state: "hidden", timeout: 5000 });
  }
  for (const selector of contract.present) {
    if (await page.locator(selector).count() < 1) throw new Error(`Missing required UI control: ${selector}`);
  }
  for (const selector of contract.visible) {
    await page.locator(selector).first().waitFor({ state: "visible", timeout: 10000 });
  }
  if (app === "customer") {
    const profileModule = await readFile("apps/customer/modules/profile/customer-workspace.js", "utf8");
    for (const token of ['aria-label="Customer account folders"', 'data-tab="profile"', 'data-panel="profile"', "const showFolderMenu=", "window.taskbuddyCustomerCentreBack="]) {
      if (!profileModule.includes(token)) throw new Error("Customer dedicated account-screen contract missing: " + token);
    }
    if (!profileModule.includes('folderMenu.hidden=true') || !profileModule.includes('folderMenu.hidden=false')) {
      throw new Error("Customer account folder selection must switch between the folder index and one dedicated section screen.");
    }
    for (const selector of ["#customerLocationText", "#customerHomeAddress", "#customerSetHomeAddress", "#customerUseHomeLocation", "#customerPickMap", "#bookingPickMap", "#customerMapPicker", "#customerGoogleMap", "#customerOpenHomeMap", "#bookingReview", ".tb-market-hero", ".tb-booking-flow"]) {
      if (await page.locator(selector).count() !== 1) throw new Error("Customer marketplace/location/booking control must exist exactly once: " + selector);
    }
    if (!(await page.locator("#customerPickMap").isHidden()) || !(await page.locator("#bookingPickMap").isHidden()) || await page.locator("#customerMapPicker").isVisible()) {
      throw new Error("Android-restricted native map controls must remain hidden in browser builds.");
    }
    const mapsSource = await readFile("apps/customer/index.html", "utf8");
    for (const token of ["taskbuddy-customer-service-location", "setOnMapClickListener", "setOnMarkerDragEndListener", 'source==="map-pin"']) {
      if (!mapsSource.includes(token)) throw new Error("Customer native map pin-picker contract missing: " + token);
    }
    await page.locator("#dashboard").evaluate(element => element.classList.remove("hidden"));
    const dashboardModule = await readFile("apps/customer/modules/dashboard/customer-dashboard.js", "utf8");
    for (const token of ["export function mountCustomerDashboard", "tb-map-first-home", "Where do you need help?", "Search area, street, building or landmark", "Open full map"]) {
      if (!dashboardModule.includes(token)) throw new Error("Customer map-first home contract missing: " + token);
    }
    const dashboardEntrySource = await readFile("apps/customer/index.html", "utf8");
    if (!dashboardEntrySource.includes('import { mountCustomerDashboard } from "./modules/dashboard/customer-dashboard.js";') || !dashboardEntrySource.includes('mountCustomerDashboard({ dashboard: $("dashboard") });')) {
      throw new Error("Customer map-first dashboard module is not connected to the canonical Customer entrypoint.");
    }
    const mapHome = page.locator("#dashboard .tb-home-location");
    if (!(await mapHome.evaluate(element => element.classList.contains("tb-map-first-home")))) {
      throw new Error("Customer Home did not mount the location-first map/search composition.");
    }
    for (const selector of ["#customerHomeAddress", "#customerSetHomeAddress", "#customerPickMap", "#customerUseHomeLocation", "#customerOpenHomeMap"]) {
      if (await mapHome.locator(selector).count() !== 1) throw new Error("Map-first Home control missing or duplicated: " + selector);
    }
    if (await mapHome.locator("#customerHomeAddress").getAttribute("placeholder") !== "Search area, street, building or landmark") {
      throw new Error("Customer Home location field is not presented as a place-search input.");
    }
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      const layout = await mapHome.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const controls = [...element.querySelectorAll("input,button")].filter(node => node.getClientRects().length > 0).map(node => {
          const r = node.getBoundingClientRect();
          return {left:r.left,right:r.right,width:r.width};
        });
        return {left:rect.left,right:rect.right,viewport:document.documentElement.clientWidth,controls};
      });
      if (layout.left < 0 || layout.right > layout.viewport || layout.controls.some(item => item.width < 1 || item.left < 0 || item.right > layout.viewport)) {
        throw new Error("Customer map-first Home overflows the viewport at " + width + "px: " + JSON.stringify(layout));
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#customerHomeAddress").fill("House 12, Boring Road, Patna, Bihar 800001");
    await page.locator("#customerSetHomeAddress").click();
    const selectedAddress = await page.locator("#bookingAddress").inputValue();
    if (selectedAddress !== "House 12, Boring Road, Patna, Bihar 800001") {
      throw new Error("Customer manual location selection did not populate the booking address.");
    }
    if (await page.locator("#customerOpenHomeMap").evaluate(element => element.tagName) !== "BUTTON" || await page.locator("#customerOpenHomeMap").getAttribute("href")) {
      throw new Error("Customer location action must remain an in-app button, not an external map handoff.");
    }
    await page.evaluate(() => Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition(success) { success({ coords: { latitude: 25.5941, longitude: 85.1376 } }); } }
    }));
    await page.locator("#customerUseHomeLocation").click();
    await page.waitForFunction(() => document.querySelector("#customerLocationText")?.textContent === "Current location detected");
    if (await page.locator("#bookingAddress").inputValue() !== "") throw new Error("A fresh GPS point did not clear the previous address.");
    if (!(await page.locator("#customerLocationHint").textContent()).includes("25.594100") || await page.locator("#customerOpenHomeMap").getAttribute("href")) throw new Error("Customer GPS selection did not update the in-app location state or exposed an external map link.");
    await page.locator("#customerHomeAddress").fill("House 12, Boring Road, Patna, Bihar 800001");
    await page.locator("#customerSetHomeAddress").click();
    if (await page.locator("#bookingAddress").inputValue() !== "House 12, Boring Road, Patna, Bihar 800001") throw new Error("Manual address fallback stopped working after GPS selection.");
    await page.locator('[data-customer-nav="bookings"]').click();
    if (!(await page.locator("#myBookingsPanel").isVisible()) || !(await page.locator("#customerHomeScreen").isHidden())) throw new Error("Customer Bookings tab did not open its separate screen.");
    await page.locator('[data-customer-nav="support"]').click();
    if (!(await page.locator("#customerSupportPanel").isVisible()) || !(await page.locator("#customerHomeScreen").isHidden())) throw new Error("Customer Support tab did not open its separate screen.");
    const supportContrast = await page.locator("#customerSupportPanel").evaluate(panel => {
      const color = node => getComputedStyle(node).color;
      const bg = node => getComputedStyle(node).backgroundColor;
      const label = panel.querySelector("label");
      const heading = panel.querySelector("h3");
      const input = panel.querySelector("input");
      const rgb = value => (value.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
      const lum = value => rgb(value).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*v,0);
      const ratio = (a,b) => {const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
      return {label:color(label),heading:color(heading),input:color(input),labelBg:bg(panel),inputBg:bg(input),labelRatio:ratio(color(label),bg(panel)),headingRatio:ratio(color(heading),bg(panel)),inputRatio:ratio(color(input),bg(input))};
    });
    if (supportContrast.labelRatio < 4.5 || supportContrast.headingRatio < 4.5 || supportContrast.inputRatio < 4.5) {
      throw new Error("Customer Support text contrast is below WCAG AA: " + JSON.stringify(supportContrast));
    }
    if (!supportContrast.label.includes("23, 54, 83") || !supportContrast.input.includes("23, 54, 83")) {
      throw new Error("Customer Support labels and fields must use the approved dark-on-light palette: " + JSON.stringify(supportContrast));
    }
    await page.locator('[data-customer-nav="profile"]').click();
    if (!(await page.locator("#customerScreenBack").isVisible())) throw new Error("Customer nested screen is missing its visible Back control.");
    await page.locator("#customerScreenBack").click();
    if (!(await page.locator('[data-customer-nav="support"]').evaluate(element => element.classList.contains("active")))) throw new Error("Customer in-app Back button did not return to the previous screen.");
    await page.locator('[data-customer-nav="profile"]').click();
    if (!(await page.locator('[data-customer-nav="profile"]').evaluate(element => element.classList.contains("active")))  || !(await page.locator("#customerHomeScreen").isHidden())) {
      throw new Error("Customer Profile tab did not open its own screen and active state.");
    }
    await page.goBack({waitUntil:"domcontentloaded"}).catch(()=>{});
    await page.waitForTimeout(50);
    if (!(await page.locator('[data-customer-nav="support"]').evaluate(element => element.classList.contains("active")))) throw new Error("Customer Back navigation did not restore the previous Support screen.");
    const gender = page.locator("#gender");
    if ((await gender.getAttribute("required")) === null) throw new Error("Customer signup gender must be required.");
    const values = await gender.locator("option").evaluateAll(options => options.map(option => option.value).filter(Boolean));
    const expected = ["male", "female", "other", "prefer_not_to_say"];
    if (JSON.stringify(values) !== JSON.stringify(expected)) {
      throw new Error("Customer signup gender options do not match the approved database enum.");
    }
    const customerUiSource = await readFile("apps/customer/index.html", "utf8");
    for (const token of ['customerBottomNav.querySelectorAll', 'activateCustomerScreen', 'window.taskbuddyHandleBack', 'window.taskbuddyGetScreen']) {
      if (!customerUiSource.includes(token)) throw new Error("Customer bottom-navigation action is not wired: " + token);
    }
    const profileSource = await readFile("apps/customer/modules/profile/customer-workspace.js", "utf8");
    for (const token of ['name="gender"', 'date_of_birth,gender', 'date_of_birth:dob,gender']) {
      if (!profileSource.includes(token)) throw new Error("Customer Profile gender load/edit/save contract missing: " + token);
    }
    const signupApi = await readFile("supabase/functions/taskbuddy-create-app-account/index.ts", "utf8");
    if (!signupApi.includes('body.gender') || !signupApi.includes('date_of_birth: dob, gender')) {
      throw new Error("Customer account-creation API does not validate and persist gender.");
    }
  }
  if (app === "partner") {
    const partnerUiSource = await readFile("apps/partner/index.html", "utf8");
    if (!partnerUiSource.includes('partnerBottomNav?.querySelectorAll') || !partnerUiSource.includes("window.taskbuddyHandleBack")) throw new Error("Partner bottom navigation and Back actions are not wired.");
    for (const selector of ["#partnerLocationCard", "#partnerLocationStatus", "#partnerUseCurrentLocation"]) {
      if (await page.locator(selector).count() !== 1) throw new Error("Partner location control must exist exactly once: " + selector);
    }
  }
  if (app === "partner") {
    await page.locator("#home").evaluate(element => element.classList.remove("hidden"));
    await page.evaluate(() => Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition(success) { success({ coords: { latitude: 25.5941, longitude: 85.1376 } }); } }
    }));
    await page.locator("#partnerUseCurrentLocation").click();
    await page.waitForFunction(() => document.querySelector("#partnerLocationStatus")?.textContent.includes("25.59410"));
    await page.locator('[data-partner-nav="jobs"]').click();
    if (!(await page.locator("#partnerScreenBack").isVisible())) throw new Error("Partner nested screen is missing its visible Back control.");
    await page.locator("#partnerScreenBack").click();
    if (!(await page.locator('[data-partner-nav="home"]').evaluate(element => element.classList.contains("active")))) throw new Error("Partner in-app Back button did not return to Home.");
    await page.locator('[data-partner-nav="jobs"]').click();
    if (!(await page.locator('[data-partner-nav="jobs"]').evaluate(element => element.classList.contains("active")))) {
      throw new Error("Partner Jobs tab did not update its active state after selection.");
    }
    if (!(await page.locator("#partner-offers-list").isVisible()) || await page.locator("#partner-profile-card").isVisible()) {
      throw new Error("Partner Jobs must open its own screen and hide the Profile screen.");
    }
    await page.locator('[data-partner-nav="profile"]').click();
    if (!(await page.locator("#partner-profile-card").isVisible()) || await page.locator("#partner-offers-list").isVisible()) {
      throw new Error("Partner Profile must open its own screen and hide the Jobs screen.");
    }
    if (!(await page.locator("#partnerProfileFolders").isVisible())) throw new Error("Partner Profile must open on its folder index.");
    await page.locator('[data-partner-profile-folder="verification"]').click();
    if (!(await page.locator('[data-partner-profile-screen="verification"]').isVisible())) throw new Error("Partner Verification & Skills must open as a dedicated profile screen.");
    const verificationPlacement = await page.locator('[data-partner-profile-screen="verification"]').evaluate(panel => ({
      folderIndexHidden: document.querySelector("#partnerProfileFolders").hidden,
      elementsInside: ["personalKycCard", "partner-live-photo-card", "essentialSkillsSection", "vehicleRcCard"].every(id => {
        const node = document.getElementById(id);
        return !!node && panel.contains(node);
      }),
      screenVisible: !panel.hidden
    }));
    if (!verificationPlacement.folderIndexHidden || !verificationPlacement.elementsInside || !verificationPlacement.screenVisible) {
      throw new Error("Partner Verification & Skills must contain KYC, live photo, skills and vehicle RC inside its dedicated screen: " + JSON.stringify(verificationPlacement));
    }
    await page.locator("#partnerProfileFolderBack").click();
    if (!(await page.locator("#partnerProfileFolders").isVisible()) || await page.locator('[data-partner-profile-screen="verification"]').isVisible()) throw new Error("Partner profile folder Back did not return to the folder index.");
    await page.locator('[data-partner-nav="earnings"]').click();
    if (!(await page.locator("#partner-earnings-card").isVisible())) {
      throw new Error("Partner Earnings screen did not open.");
    }
    await page.goBack({waitUntil:"domcontentloaded"}).catch(()=>{});
    await page.waitForTimeout(50);
    if (!(await page.locator('[data-partner-nav="profile"]').evaluate(element => element.classList.contains("active")))) throw new Error("Partner Back navigation did not restore the previous Profile screen.");
  }
  if (app === "founder") {
    const modules = await page.locator("#admin-nav [data-module]").evaluateAll(nodes => nodes.map(node => node.dataset.module));
    for (const required of ["overview", "diagnostics", "customers", "partners", "bookings", "services", "areas", "feature-controls", "booking-controls", "ota-control", "support", "feedback", "alerts", "kyc", "approvals", "audit", "finance", "profit-loss", "reports"]) {
      if (!modules.includes(required)) throw new Error("Founder/Admin navigation is missing module: " + required);
    }
    if (await page.locator("#admin-back-button").count() !== 1 || await page.locator("#admin-home-button").count() !== 1) {
      throw new Error("Founder/Admin mobile Back and Home controls must both be present.");
    }
  }
  if (app === "partner") {
    const destinations = ["partner-workspace", "partner-offers-list", "partner-job-history-card", "partner-earnings-card", "partner-profile-card", "partner-support-card"];
    for (const id of destinations) if (await page.locator("#" + id).count() !== 1) throw new Error("Partner navigation destination is missing: #" + id);
  }
  const responsiveLayouts = [];
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForTimeout(40);
    const layout = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyHeight: document.body.scrollHeight
    }));
    if (layout.documentWidth > layout.viewportWidth + 2) {
      throw new Error(`Horizontal overflow at ${width}px: ${JSON.stringify(layout)}`);
    }
    responsiveLayouts.push(layout);
  }
  const layout = responsiveLayouts.find(item => item.viewportWidth === 390) || responsiveLayouts[2];
  if (app === "customer") {
    await page.locator('[data-customer-nav="support"]').click();
    await page.setViewportSize({ width: 320, height: 844 });
    const supportFit = await page.locator("#customerSupportPanel").evaluate(panel => {
      const button=panel.querySelector("#submitSupportTicket");
      const labels=[...panel.querySelectorAll("label")];
      return {
        panelClientWidth:panel.clientWidth,panelScrollWidth:panel.scrollWidth,
        buttonClientWidth:button.clientWidth,buttonScrollWidth:button.scrollWidth,
        buttonClientHeight:button.clientHeight,buttonScrollHeight:button.scrollHeight,
        labelsInside:labels.every(label=>{const a=label.getBoundingClientRect(),b=panel.getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1;})
      };
    });
    if (supportFit.panelScrollWidth>supportFit.panelClientWidth+1 || supportFit.buttonScrollWidth>supportFit.buttonClientWidth+1 || supportFit.buttonScrollHeight>supportFit.buttonClientHeight+4 || !supportFit.labelsInside) {
      throw new Error("Customer Support form is clipped at 320px: " + JSON.stringify(supportFit));
    }
  }
  if (pageErrors.length) throw new Error(`Uncaught browser errors: ${pageErrors.join(" | ")}`);
  console.log(JSON.stringify({ app, result: "PASS", title: contract.title, controls: [...contract.visible, ...contract.present], responsiveLayouts }));
} finally {
  await browser.close();
}
