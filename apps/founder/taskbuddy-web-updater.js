(() => {
  if (window.Capacitor?.isNativePlatform?.()) return;
  const meta = document.querySelector('meta[name="taskbuddy-build"]');
  if (!meta || !meta.content || meta.content === "source") return;
  const currentBuild = meta.content;
  let checking = false, updateAvailable = false;
  async function check() {
    if (!navigator.onLine || checking) return;
    checking = true;
    try {
      const response = await fetch("./version.json?check=" + Date.now(), { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) return;
      const latest = await response.json();
      if (latest && typeof latest.commitSha === "string" && latest.commitSha.length >= 7) {
        updateAvailable = latest.commitSha !== currentBuild;
        // Intentionally silent: never reload, navigate, or disturb the active screen.
        // The newest web bundle is picked up on the next ordinary app/page launch.
      }
    } catch (_) {
    } finally { checking = false; }
  }
  check();
  window.setInterval(check, 90000);
  window.addEventListener("online", check);
  window.addEventListener("pageshow", check);
})();
