import { loadTaskBuddyGoogleMaps } from "./maps.js";

export async function mountTaskBuddyLiveMap({ container, supabase, bookingId, role } = {}) {
  if (!container || !supabase?.functions || !["customer","partner"].includes(role) || !bookingId) return { destroy() {} };
  container.innerHTML = '<div class="notice" style="margin-top:10px"><strong>Mutual live-location sharing</strong><p data-live-status class="hint">Checking booking location permissions…</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-live-consent>Share my live location</button><button type="button" class="secondary" data-live-stop hidden>Stop / withdraw</button></div><div data-live-map hidden style="height:260px;margin-top:10px;border-radius:12px;overflow:hidden"></div></div>';
  const statusEl = container.querySelector("[data-live-status]");
  const consentBtn = container.querySelector("[data-live-consent]");
  const stopBtn = container.querySelector("[data-live-stop]");
  const mapHost = container.querySelector("[data-live-map]");
  let map = null, markers = new Map(), watchId = null, pollTimer = null, destroyed = false, lastSentAt = 0, ended = false;

  const invoke = async (action, extra = {}) => {
    const { data, error } = await supabase.functions.invoke("taskbuddy-booking-live-location", { body: { booking_id: bookingId, action, ...extra } });
    if (error) throw new Error(data?.error || error.message || "Live location request failed.");
    if (!data?.success) throw new Error(data?.error || "Live location request was not accepted.");
    return data;
  };
  const clearTracking = () => {
    if (watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    if (pollTimer !== null) window.clearInterval(pollTimer);
    pollTimer = null;
  };
  const setStatus = value => { if (!destroyed) statusEl.textContent = value; };
  const ensureMap = async () => {
    if (map) return map;
    const maps = await loadTaskBuddyGoogleMaps();
    const { Map } = await maps.importLibrary("maps");
    mapHost.hidden = false;
    map = new Map(mapHost, { center: { lat: 25.5941, lng: 85.1376 }, zoom: 12, mapTypeControl: false, streetViewControl: false, fullscreenControl: true });
    return map;
  };
  const renderLocations = async locations => {
    if (!locations?.length) return;
    const maps = await loadTaskBuddyGoogleMaps();
    const mapObj = await ensureMap();
    for (const row of locations) {
      const position = { lat: Number(row.latitude), lng: Number(row.longitude) };
      if (!Number.isFinite(position.lat) || !Number.isFinite(position.lng)) continue;
      let marker = markers.get(row.participant_role);
      if (!marker) {
        marker = new maps.Marker({ map: mapObj, position, label: row.participant_role === "customer" ? "C" : "P" });
        markers.set(row.participant_role, marker);
      } else marker.setPosition(position);
      if (row.participant_role !== role) mapObj.panTo(position);
    }
  };
  const refreshLocations = async () => {
    try {
      const result = await invoke("read");
      await renderLocations(result.locations || []);
    } catch (error) {
      if (!destroyed && !ended) setStatus(error.message || "Live location is temporarily unavailable.");
    }
  };
  const refreshStatus = async () => {
    try {
      const result = await invoke("status");
      if (result.ended) {
        ended = true; clearTracking(); consentBtn.disabled = true; stopBtn.hidden = true; setStatus("Live location sharing has ended for this booking.");
        return;
      }
      const both = !!(result.consent?.customer && result.consent?.partner && result.tracking_active);
      consentBtn.hidden = !!result.own_consent;
      consentBtn.disabled = both;
      stopBtn.hidden = !result.own_consent;
      stopBtn.textContent = both ? "Stop live sharing" : "Withdraw consent";
      if (both) {
        setStatus("Both participants consented. Live location sharing is active.");
        await ensureMap(); await refreshLocations(); startTracking();
      } else if (result.own_consent) {
        setStatus("Your consent is saved. Waiting for the other booking participant to consent; tracking has not started.");
      } else {
        setStatus("Live location is private. It starts only after both Customer and assigned Partner consent.");
      }
    } catch (error) {
      setStatus(error.message || "Could not verify live-location status.");
    }
  };
  const startTracking = () => {
    if (watchId !== null || ended) return;
    if (!navigator.geolocation) { setStatus("This device does not provide GPS location. Live sharing cannot start."); return; }
    watchId = navigator.geolocation.watchPosition(async position => {
      const now = Date.now();
      if (now - lastSentAt < 5000) return;
      lastSentAt = now;
      try {
        await invoke("update", { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy_m: position.coords.accuracy });
        await refreshLocations();
      } catch (error) { setStatus(error.message || "Location update failed."); }
    }, error => setStatus(error.message || "GPS permission is required for live sharing."), { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    pollTimer = window.setInterval(async () => { await refreshStatus(); }, 7000);
  };
  consentBtn.addEventListener("click", async () => {
    consentBtn.disabled = true;
    try { await invoke("consent"); await refreshStatus(); }
    catch (error) { setStatus(error.message || "Consent could not be saved."); consentBtn.disabled = false; }
  });
  stopBtn.addEventListener("click", async () => {
    stopBtn.disabled = true;
    try {
      const result = await invoke("status");
      if (result.tracking_active) await invoke("stop");
      else await invoke("withdraw");
      clearTracking(); markers.forEach(marker => marker.setMap(null)); markers.clear(); mapHost.hidden = true; map = null;
      setStatus("Your live-location sharing consent has been stopped.");
      consentBtn.hidden = false; consentBtn.disabled = false; stopBtn.hidden = true;
    } catch (error) { setStatus(error.message || "Live sharing could not be stopped."); }
    finally { stopBtn.disabled = false; }
  });
  const onPageHide = () => clearTracking();
  window.addEventListener("pagehide", onPageHide);
  try {
    const { data, error } = await supabase.from("taskbuddy_feature_controls").select("feature_key,enabled")
      .in("feature_key", ["maps_provider", "live_location_tracking"]);
    if (error) throw error;
    const flags = Object.fromEntries((data || []).map(row => [row.feature_key, row.enabled]));
    if (flags.maps_provider !== true || flags.live_location_tracking !== true) {
      consentBtn.disabled = true;
      setStatus("Live location sharing is currently disabled by TaskBuddy.");
    } else {
      await loadTaskBuddyGoogleMaps();
      await refreshStatus();
    }
  } catch (error) {
    consentBtn.disabled = true;
    setStatus(error.message || "Live location setup is not ready.");
  }
  return {
    destroy() { destroyed = true; clearTracking(); window.removeEventListener("pagehide", onPageHide); markers.forEach(marker => marker.setMap(null)); container.replaceChildren(); },
    refresh: refreshStatus
  };
}
