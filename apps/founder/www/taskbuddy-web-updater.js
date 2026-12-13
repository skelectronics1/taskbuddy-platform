(() => {
  if (window.Capacitor?.isNativePlatform?.()) return;
  const meta = document.querySelector('meta[name="taskbuddy-build"]');
  if (!meta || !meta.content || meta.content === "source") return;
  const currentBuild = meta.content;
  let checking = false;
  const banner = document.createElement("div");
  banner.style.cssText = "position:fixed;z-index:2147483000;left:12px;right:12px;bottom:12px;max-width:620px;margin:auto;padding:13px 15px;border-radius:14px;background:#102b46;color:#fff;box-shadow:0 8px 32px #0004;font:14px/1.45 system-ui,sans-serif;display:none;align-items:center;gap:12px;justify-content:space-between";
  const message = document.createElement("span");
  message.textContent = "A TaskBuddy update is ready. It will apply on your next normal restart; your current screen will stay open.";
  const button = document.createElement("button");
  button.type = "button"; button.textContent = "Restart to update";
  button.style.cssText = "flex:0 0 auto;border:0;border-radius:9px;padding:9px 12px;background:#d4ad58;color:#102b46;font-weight:700";
  button.addEventListener("click", () => {
    const u = new URL(location.href); u.searchParams.set("tb_refresh", String(Date.now()));
    location.assign(u.toString());
  });
  banner.append(message, button);
  document.body.appendChild(banner);
  async function check() {
    if (!navigator.onLine || checking) return;
    checking = true;
    try {
      const response = await fetch("./version.json?check=" + Date.now(), { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) return;
      const latest = await response.json();
      if (latest && typeof latest.commitSha === "string" && latest.commitSha.length >= 7 && latest.commitSha !== currentBuild) {
        banner.style.display = "flex";
      }
    } catch (_) {
    } finally { checking = false; }
  }
  check();
  window.setInterval(check, 90000);
  window.addEventListener("online", check);
})();