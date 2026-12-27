const ACTIVE_BOOKING_STATUSES = new Set(["assigned", "partner_en_route", "in_progress"]);

function requireBookingId(value) {
  const id = String(value || "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error("A valid active booking ID is required.");
  }
  return id;
}

function toLocation(position) {
  const c = position?.coords;
  const latitude = Number(c?.latitude);
  const longitude = Number(c?.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error("The device did not return valid GPS coordinates.");
  }
  return {
    latitude,
    longitude,
    accuracy_m: c.accuracy !== null && c.accuracy !== undefined && Number.isFinite(Number(c.accuracy)) ? Number(c.accuracy) : null,
    heading_degrees: c.heading !== null && c.heading !== undefined && Number.isFinite(Number(c.heading)) && Number(c.heading) >= 0 ? Number(c.heading) : null,
    speed_mps: c.speed !== null && c.speed !== undefined && Number.isFinite(Number(c.speed)) && Number(c.speed) >= 0 ? Number(c.speed) : null,
    captured_at: position.timestamp ? new Date(position.timestamp).toISOString() : new Date().toISOString()
  };
}

export async function publishPartnerBookingLocation({ supabase, bookingId, position }) {
  if (!supabase?.rpc) throw new Error("TaskBuddy live-location service is unavailable.");
  const id = requireBookingId(bookingId);
  const point = toLocation(position);
  const { data, error } = await supabase.rpc("taskbuddy_publish_booking_location", {
    p_booking_id: id,
    p_latitude: point.latitude,
    p_longitude: point.longitude,
    p_accuracy_m: point.accuracy_m,
    p_heading_degrees: point.heading_degrees,
    p_speed_mps: point.speed_mps,
    p_captured_at: point.captured_at
  });
  if (error) throw error;
  return { ...point, captured_at: data || point.captured_at };
}

export async function startPartnerBookingLocationTracking({
  supabase, bookingId, geolocation, onPublished, onError, minimumIntervalMs = 5000
}) {
  const id = requireBookingId(bookingId);
  if (globalThis.Capacitor?.isNativePlatform?.() && globalThis.TaskBuddyNavigation?.startLocationTracking) {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session?.access_token || !session?.refresh_token) throw new Error("A signed-in Partner session is required for native background GPS.");
    if (!supabase.supabaseUrl || !supabase.supabaseKey) throw new Error("TaskBuddy location service configuration is unavailable.");
    await globalThis.TaskBuddyNavigation.startLocationTracking({
      bookingId: id, accessToken: session.access_token, refreshToken: session.refresh_token,
      supabaseUrl: supabase.supabaseUrl, publishableKey: supabase.supabaseKey
    });
    let nativeStopped = false;
    return async () => {
      if (nativeStopped) return;
      nativeStopped = true;
      await globalThis.TaskBuddyNavigation.stopLocationTracking({ bookingId: id });
    };
  }
  let stopped = false;
  let watchId = null;
  let lastSentAt = 0;
  let pending = Promise.resolve();

  const receive = position => {
    if (stopped || !position) return;
    const now = Date.now();
    if (now - lastSentAt < minimumIntervalMs) return;
    lastSentAt = now;
    pending = pending.then(async () => {
      if (stopped) return;
      const published = await publishPartnerBookingLocation({ supabase, bookingId: id, position });
      if (!stopped) onPublished?.(published);
    }).catch(error => {
      if (!stopped) onError?.(error);
    });
  };

  const fail = error => { if (!stopped) onError?.(error || new Error("GPS tracking stopped unexpectedly.")); };
  if (geolocation?.watchPosition) {
    watchId = await geolocation.watchPosition(
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 },
      (position, error) => error ? fail(error) : receive(position)
    );
    return async () => {
      stopped = true;
      if (watchId !== null) await geolocation.clearWatch({ id: watchId });
      await pending;
    };
  }

  if (!globalThis.navigator?.geolocation) throw new Error("GPS tracking is not supported on this device.");
  watchId = navigator.geolocation.watchPosition(receive, fail, {
    enableHighAccuracy: true, timeout: 20000, maximumAge: 5000
  });
  return async () => {
    stopped = true;
    navigator.geolocation.clearWatch(watchId);
    await pending;
  };
}

export async function subscribeBookingLiveLocation({ supabase, bookingId, onLocation, onError }) {
  const id = requireBookingId(bookingId);
  if (!supabase?.channel || !supabase?.from) throw new Error("TaskBuddy live-location service is unavailable.");
  let closed = false;
  const channel = supabase.channel("booking-live-location-" + id)
    .on("postgres_changes", {
      event: "*", schema: "public", table: "booking_live_locations", filter: "booking_id=eq." + id
    }, payload => {
      if (closed) return;
      if (payload.eventType === "DELETE") onLocation?.(null);
      else if (payload.new) onLocation?.(payload.new);
    })
    .subscribe(status => {
      if (!closed && (status === "CHANNEL_ERROR" || status === "TIMED_OUT")) {
        onError?.(new Error("Live location connection was interrupted. Reconnecting…"));
      }
    });

  const { data, error } = await supabase.from("booking_live_locations")
    .select("booking_id,partner_user_id,latitude,longitude,accuracy_m,heading_degrees,speed_mps,captured_at")
    .eq("booking_id", id).maybeSingle();
  if (error) {
    closed = true;
    await supabase.removeChannel(channel);
    throw error;
  }
  if (!closed) onLocation?.(data || null);

  return async () => {
    closed = true;
    await supabase.removeChannel(channel);
  };
}

export function isActiveBookingLocationStatus(status) {
  return ACTIVE_BOOKING_STATUSES.has(String(status || ""));
}
