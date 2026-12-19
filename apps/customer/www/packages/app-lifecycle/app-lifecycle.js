/* TaskBuddy installed-app navigation and lifecycle bridge.
 * The OS Home gesture is deliberately not intercepted: Android backgrounds the app.
 * We preserve the active route and scroll position; credentials/OTP/file inputs are never persisted.
 */
(function () {
  "use strict";
  const role = document.getElementById("customer-bottom-nav") ? "customer"
    : document.getElementById("partner-bottom-nav") ? "partner"
    : document.getElementById("admin-workspace") ? "admin" : "app";
  const key = "taskbuddy:lifecycle:" + role;
  const scrollIds = role === "customer" ? ["dashboard", "customerHomeScreen", "myBookingsPanel", "customerSupportPanel", "customerWorkspace"]
    : role === "partner" ? ["partner-workspace"]
    : ["admin-content", "admin-workspace"];
  let appPlugin = window.Capacitor?.Plugins?.App || null;
  let restoring = false;
  let lastBackAt = 0;

  function readScreen() {
    try { return window.taskbuddyGetScreen?.() || null; } catch { return null; }
  }
  function snapshot() {
    const state = { screen: readScreen(), scroll: {} };
    for (const id of scrollIds) {
      const node = document.getElementById(id);
      if (node) state.scroll[id] = node.scrollTop || 0;
    }
    try { sessionStorage.setItem(key, JSON.stringify(state)); } catch {}
  }
  function restore() {
    if (restoring) return;
    let state;
    try { state = JSON.parse(sessionStorage.getItem(key) || "null"); } catch { state = null; }
    if (!state) return;
    restoring = true;
    try {
      if (state.screen && typeof window.taskbuddyRestoreScreen === "function") {
        window.taskbuddyRestoreScreen(state.screen);
      }
      requestAnimationFrame(() => {
        for (const [id, top] of Object.entries(state.scroll || {})) {
          const node = document.getElementById(id);
          if (node && Number.isFinite(Number(top))) node.scrollTop = Math.max(0, Number(top));
        }
        restoring = false;
      });
    } catch { restoring = false; }
  }
  function onResume() {
    restore();
    window.dispatchEvent(new Event("taskbuddy:resume"));
  }
  function handleBack(event) {
    let handled = false;
    try { handled = window.taskbuddyHandleBack?.() === true; } catch (error) { console.error("[TaskBuddy navigation] Back handler failed", error); }
    if (handled) return;
    if (event?.canGoBack) { history.back(); return; }
    const now = Date.now();
    if (now - lastBackAt < 1800) {
      try { appPlugin?.exitApp?.(); } catch {}
      return;
    }
    lastBackAt = now;
    const message = "You are on the TaskBuddy home screen. Press Back again to exit, or use the Android Home button to minimize the app.";
    const status = document.getElementById("status") || document.getElementById("partner-work-status") || document.getElementById("admin-module-status");
    if (status) status.textContent = message;
    else if (window.confirm(message + "\nExit TaskBuddy?")) {
      try { appPlugin?.exitApp?.(); } catch {}
    }
  }

  window.addEventListener("pagehide", snapshot);
  window.addEventListener("beforeunload", snapshot);
  window.addEventListener("pageshow", event => { if (event.persisted) restore(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) snapshot();
    else onResume();
  });
  window.addEventListener("taskbuddy:router-ready", restore);
  window.addEventListener("taskbuddy:screen-change", snapshot);
  window.addEventListener("taskbuddy:resume", snapshot);
  async function connectNativeLifecycle() {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    if (!appPlugin?.addListener) {
      try { appPlugin = (await import("https://cdn.jsdelivr.net/npm/@capacitor/app@9.0.0/+esm")).App; }
      catch (error) { console.warn("[TaskBuddy lifecycle] Capacitor App bridge could not be loaded", error); return; }
    }
    if (!appPlugin?.addListener) return;
    try { await appPlugin.addListener("backButton", handleBack); }
    catch (error) { console.warn("[TaskBuddy navigation] Native Back listener unavailable", error); }
    try {
      await appPlugin.addListener("appStateChange", state => {
        if (!state?.isActive) snapshot();
        else onResume();
      });
    } catch (error) { console.warn("[TaskBuddy lifecycle] Resume listener unavailable", error); }
  }
  connectNativeLifecycle();
  window.taskbuddyLifecycle = { snapshot, restore, onResume, role };
  queueMicrotask(restore);
})();
