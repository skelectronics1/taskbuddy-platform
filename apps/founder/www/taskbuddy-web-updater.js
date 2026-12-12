(() => {
  if (window.Capacitor?.isNativePlatform?.()) return;
  const meta = document.querySelector('meta[name="taskbuddy-build"]');
  if (!meta || !meta.content || meta.content === "source") return;
  const currentBuild = meta.content;
  let dirty = false, reloading = false;
  const banner = document.createElement("div");
  banner.style.cssText = "position:fixed;z-index:2147483000;left:12px;right:12px;bottom:12px;max-width:620px;margin:auto;padding:13px 15px;border-radius:14px;background:#102b46;color:#fff;box-shadow:0 8px 32px #0004;font:14px/1.45 system-ui,sans-serif;display:none;align-items:center;gap:12px;justify-content:space-between";
  const message = document.createElement("span");
  message.textContent = "A new TaskBuddy update is ready. This page will refresh automatically when it is safe.";
  const button = document.createElement("button");
  button.type = "button"; button.textContent = "Update now";
  button.style.cssText = "flex:0 0 auto;border:0;border-radius:9px;padding:9px 12px;background:#d4ad58;color:#102b46;font-weight:700";
  const reload = () => { if (reloading) return; reloading = true; const u = new URL(location.href); u.searchParams.set("tb_refresh", String(Date.now())); location.replace(u.toString()); };
  button.addEventListener("click", reload);
  banner.append(message, button); document.body.appendChild(banner);
  document.addEventListener("input", e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "")) dirty = true; }, true);
  document.addEventListener("change", e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "")) dirty = true; }, true);
  document.addEventListener("submit", () => { dirty = true; }, true);
  let pendingReload = false;
  function maybeReload() {
    if (pendingReload && !dirty && document.visibilityState === "visible") reload();
  }
  async function check() {
    if (!navigator.onLine || reloading) return;
    try {
      const response = await fetch("./version.json?check=" + Date.now(), { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) return;
      const latest = await response.json();
      if (latest && typeof latest.commitSha === "string" && latest.commitSha.length >= 7 && latest.commitSha !== currentBuild) {
        banner.style.display = "flex"; pendingReload = true;
        window.setTimeout(maybeReload, 12000);
      }
    } catch (_) {}
  }
  check(); window.setInterval(check, 90000);
  window.addEventListener("focus", check); window.addEventListener("online", check);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { check(); maybeReload(); } });
})();