/* TaskBuddy Customer Marketplace Dashboard
 * Presentation layer only: existing Supabase workflows and booking handlers remain the source of truth.
 */
const $ = (id) => document.getElementById(id);

function actionButton(label, icon, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.innerHTML = '<span class="tb-market-action-icon" aria-hidden="true"></span><span class="tb-market-action-label"></span>';
  button.querySelector(".tb-market-action-icon").textContent = icon;
  button.querySelector(".tb-market-action-label").textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

export function initCustomerMarketplaceDashboard() {
  const dashboard = $("dashboard");
  if (!dashboard || dashboard.dataset.marketplaceReady === "1") return;
  dashboard.dataset.marketplaceReady = "1";
  dashboard.classList.add("tb-marketplace-dashboard");

  const greeting = $("dashGreeting");
  const searchLabel = dashboard.querySelector('label[for="serviceSearch"]');
  const search = $("serviceSearch");
  const grid = $("serviceGrid");
  const selection = $("serviceSelection");
  const bookingDraft = $("bookingDraft");
  const tools = dashboard.querySelector(".customer-tools");
  const workspace = $("customerWorkspace");
  const nav = $("customer-bottom-nav");
  if (!greeting || !search || !grid || !selection || !bookingDraft || !tools || !workspace || !nav) return;

  const topbar = document.createElement("header");
  topbar.className = "tb-market-topbar";
  topbar.innerHTML = `
    <div class="tb-market-brand">
      <span class="tb-market-logo" aria-hidden="true">T</span>
      <span><strong>TaskBuddy</strong><small>Everyday help. Trusted local partners.</small></span>
    </div>
    <span class="tb-market-secure"><span aria-hidden="true">✦</span> Secure service</span>
  `;
  dashboard.insertBefore(topbar, dashboard.firstChild);

  const intro = document.createElement("section");
  intro.className = "tb-market-hero";
  intro.innerHTML = `
    <div class="tb-market-hero-copy">
      <span class="tb-market-kicker">YOUR EVERYDAY HELPER</span>
      <h2>Life gets busy.<br><em>We've got your back.</em></h2>
      <p>Find help for everyday tasks, home needs and important errands — all in one place.</p>
      <button type="button" class="tb-market-primary" data-market-explore>
        Explore services <span aria-hidden="true">↗</span>
      </button>
    </div>
    <div class="tb-market-orbit" aria-hidden="true">
      <span class="tb-orbit-ring"></span><span class="tb-orbit-core">TB</span>
      <span class="tb-orbit-float tb-orbit-home">⌂</span>
      <span class="tb-orbit-float tb-orbit-box">▣</span>
      <span class="tb-orbit-float tb-orbit-spark">✦</span>
    </div>
    <div class="tb-market-hero-glow" aria-hidden="true"></div>
  `;
  const dashHead = dashboard.querySelector(".dash-head");
  if (dashHead) {
    dashHead.classList.add("tb-market-welcome");
    dashHead.querySelector(".eyebrow")?.remove();
    const introText = dashHead.querySelector("p");
    if (introText) introText.textContent = "Good to see you. What can we help you with today?";
    const heroCopy = intro.querySelector(".tb-market-hero-copy");
    if (heroCopy) heroCopy.prepend(greeting);
    greeting.classList.add("tb-market-greeting");
    dashHead.replaceWith(intro);
  } else dashboard.insertBefore(intro, topbar.nextSibling);

  const searchWrap = document.createElement("section");
  searchWrap.className = "tb-market-search-wrap";
  if (searchLabel) searchLabel.textContent = "What do you need help with?";
  search.placeholder = "Try cleaning, pickup, hospital help…";
  search.setAttribute("aria-label", "Search TaskBuddy services");
  if (searchLabel) searchWrap.append(searchLabel);
  searchWrap.append(search);
  dashboard.insertBefore(searchWrap, grid);

  const serviceHeading = document.createElement("div");
  serviceHeading.className = "tb-market-section-heading";
  serviceHeading.innerHTML = '<div><span class="tb-market-kicker">FIND YOUR HELP</span><h3>Explore services</h3><p>Choose what you need. We'll guide you through the next steps.</p></div><span class="tb-market-section-mark" aria-hidden="true">✦</span>';
  grid.parentNode.insertBefore(serviceHeading, grid);
  grid.classList.add("tb-market-service-grid");

  const trust = document.createElement("div");
  trust.className = "tb-market-trust-strip";
  trust.innerHTML = '<span>✓ Clear task details</span><span>✓ Secure account</span><span>✓ Booking updates</span>';
  grid.parentNode.insertBefore(trust, selection);

  selection.classList.add("tb-market-availability");
  selection.setAttribute("role", "status");

  const quick = document.createElement("section");
  quick.className = "tb-market-quick-actions";
  quick.innerHTML = '<div class="tb-market-section-heading"><div><span class="tb-market-kicker">YOUR TASKBUDDY</span><h3>Manage everything</h3></div></div>';
  const quickGrid = document.createElement("div");
  quickGrid.className = "tb-market-quick-grid";
  quickGrid.append(
    actionButton("My bookings", "▣", "tb-market-action tb-market-action-blue", () => $("myBookingsButton")?.click()),
    actionButton("Help & support", "♡", "tb-market-action tb-market-action-light", () => $("customerSupportButton")?.click())
  );
  quick.append(quickGrid);
  tools.parentNode.insertBefore(quick, tools);
  tools.querySelector(".demo-actions")?.classList.add("tb-market-legacy-actions");

  const how = document.createElement("section");
  how.className = "tb-market-how";
  how.innerHTML = `
    <div class="tb-market-section-heading"><div><span class="tb-market-kicker">SIMPLE BY DESIGN</span><h3>How TaskBuddy works</h3></div></div>
    <div class="tb-market-steps">
      <article><span>01</span><strong>Choose a service</strong><p>Pick the type of help you need.</p></article>
      <article><span>02</span><strong>Share your task</strong><p>Tell us the details, address and preferred time.</p></article>
      <article><span>03</span><strong>Follow updates</strong><p>Keep track of your request in My Bookings.</p></article>
    </div>
  `;
  workspace.parentNode.insertBefore(how, workspace);

  const accountHeading = document.createElement("div");
  accountHeading.className = "tb-market-section-heading tb-market-account-heading";
  accountHeading.innerHTML = '<div><span class="tb-market-kicker">YOUR DETAILS</span><h3>Account & preferences</h3><p>Manage your profile and saved information.</p></div>';
  workspace.parentNode.insertBefore(accountHeading, workspace);

  const explore = intro.querySelector("[data-market-explore]");
  explore?.addEventListener("click", () => searchWrap.scrollIntoView({ behavior: "smooth", block: "start" }));

  const addressButton = actionButton("Add service address", "⌖", "tb-market-action tb-market-action-address", () => {
    $("bookingAddress")?.scrollIntoView({ behavior: "smooth", block: "center" });
    $("bookingAddress")?.focus({ preventScroll: true });
  });
  const addressCard = document.createElement("div");
  addressCard.className = "tb-market-address-hint";
  addressCard.innerHTML = '<span class="tb-market-address-pin" aria-hidden="true">⌖</span><span><strong>Where do you need help?</strong><small>Your service address is added when you create a request.</small></span>';
  addressCard.append(addressButton);
  searchWrap.append(addressCard);

  nav.querySelectorAll("[data-customer-nav]").forEach((button) => {
    const tab = button.dataset.customerNav;
    const icon = button.querySelector(".tb-nav-icon");
    if (!icon) return;
    icon.textContent = ({ home: "⌂", bookings: "▣", support: "♡", profile: "◉" })[tab] || "•";
  });

  grid.querySelectorAll(".service-card").forEach((card, index) => {
    card.style.setProperty("--tb-card-index", String(index));
    card.setAttribute("aria-label", "Choose " + (card.querySelector("strong")?.textContent || "service"));
  });

  dashboard.classList.add("tb-marketplace-ready");
}
