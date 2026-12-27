// Shared Android first-launch permission flow for all TaskBuddy app roles.
// Requests are sequential, only when not already granted, and never start background tracking.
export async function requestTaskBuddyStartupPermissions(role) {
  if (!window.Capacitor?.isNativePlatform?.()) return { platform: "web", notifications: "not-requested", location: "not-applicable" };
  const result = { platform: "native", notifications: "unknown", location: role === "admin" ? "not-applicable" : "unknown" };

  // Request location first so the map workflow is not hidden behind the notification prompt.
  // Both requests run only after the user taps the explanatory Continue button.
  if (role === "customer" || role === "partner") {
    try {
      const { Geolocation } = await import("https://cdn.jsdelivr.net/npm/@capacitor/geolocation@9.0.0/+esm");
      let permission = await Geolocation.checkPermissions();
      if (permission.location !== "granted" && permission.coarseLocation !== "granted") {
        permission = await Geolocation.requestPermissions();
      }
      result.location = permission.location === "granted" || permission.coarseLocation === "granted" ? "granted" : (permission.location || permission.coarseLocation || "denied");
    } catch (error) {
      result.location = "unavailable";
      console.warn("[TaskBuddy Permissions] Location permission request failed:", error);
    }
  }

  try {
    const { PushNotifications } = await import("https://cdn.jsdelivr.net/npm/@capacitor/push-notifications@9.0.0/+esm");
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive !== "granted") permission = await PushNotifications.requestPermissions();
    result.notifications = permission.receive || "unknown";
  } catch (error) {
    result.notifications = "unavailable";
    console.warn("[TaskBuddy Permissions] Notification permission request failed:", error);
  }
  return result;
}
