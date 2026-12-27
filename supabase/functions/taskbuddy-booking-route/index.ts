import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ROUTES_KEY = Deno.env.get("GOOGLE_MAPS_ROUTES_API_KEY") ?? "";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const cache = new Map<string, { capturedAt: string; cachedAt: number; result: Record<string, unknown> }>();

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  if (!URL || !ANON || !SERVICE) return json({ success: false, error: "TaskBuddy route service is not configured." }, 503);
  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ success: false, error: "Customer sign-in is required." }, 401);
  const userClient = createClient(URL, ANON, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const { data: authData, error: authError } = await userClient.auth.getUser();
    const user = authData.user;
    if (authError || !user) return json({ success: false, error: "Customer session is invalid." }, 401);
    const roles = Array.isArray(user.app_metadata?.taskbuddy_roles) ? user.app_metadata.taskbuddy_roles : [user.app_metadata?.taskbuddy_role].filter(Boolean);
    if (!roles.includes("customer")) return json({ success: false, error: "A verified TaskBuddy Customer role is required." }, 403);
    const body = await req.json().catch(() => ({}));
    const bookingId = String(body.booking_id ?? "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookingId)) return json({ success: false, error: "A valid booking ID is required." }, 400);
    const { data: booking, error: bookingError } = await admin.from("bookings").select("id,customer_user_id,customer_address_id,partner_user_id,booking_status,service_category_id,address_snapshot").eq("id", bookingId).maybeSingle();
    if (bookingError || !booking) return json({ success: false, error: "Booking not found." }, 404);
    if (booking.customer_user_id !== user.id) return json({ success: false, error: "This booking does not belong to this Customer." }, 403);
    if (!booking.partner_user_id || !["assigned", "partner_en_route", "in_progress"].includes(booking.booking_status)) return json({ success: false, error: "A live route is available only after a Partner is assigned and the booking is active." }, 409);
    const { data: flagRows, error: flagError } = await admin.from("taskbuddy_feature_controls")
      .select("feature_key,enabled").in("feature_key", ["maps_provider", "live_location_tracking", "customer_live_updates"]);
    if (flagError) throw flagError;
    const flags = Object.fromEntries((flagRows ?? []).map((row: any) => [row.feature_key, row.enabled]));
    if (flags.maps_provider !== true || flags.live_location_tracking !== true || flags.customer_live_updates !== true) {
      return json({ success: false, error: "Live maps and Customer tracking are disabled by Founder Admin." }, 403);
    }
    const address = booking.address_snapshot && typeof booking.address_snapshot === "object" ? booking.address_snapshot as Record<string, unknown> : {};
    let savedAddress: { latitude: number | null; longitude: number | null } | null = null;
    if (booking.customer_address_id) {
      const { data: customerAddress, error: addressError } = await admin.from("customer_addresses")
        .select("latitude,longitude").eq("id", booking.customer_address_id).eq("customer_user_id", user.id).maybeSingle();
      if (addressError) throw addressError;
      if (customerAddress) savedAddress = { latitude: customerAddress.latitude, longitude: customerAddress.longitude };
    }
    const destination = {
      latitude: Number(savedAddress?.latitude ?? address.latitude),
      longitude: Number(savedAddress?.longitude ?? address.longitude),
    };
    if (!Number.isFinite(destination.latitude) || destination.latitude < -90 || destination.latitude > 90 || !Number.isFinite(destination.longitude) || destination.longitude < -180 || destination.longitude > 180) return json({ success: false, error: "This booking has no verified pickup coordinates. Update the saved pickup pin before routing." }, 409);
    const { data: live, error: liveError } = await admin.from("booking_live_locations").select("partner_user_id,latitude,longitude,captured_at").eq("booking_id", bookingId).eq("partner_user_id", booking.partner_user_id).maybeSingle();
    if (liveError) throw liveError;
    if (!live) return json({ success: false, error: "Waiting for the assigned Partner's first GPS update." }, 409);
    const capturedMs = Date.parse(live.captured_at);
    if (!Number.isFinite(capturedMs) || Date.now() - capturedMs > 45000 || capturedMs > Date.now() + 30000) return json({ success: false, error: "Partner GPS is stale. Waiting for a fresh live location." }, 409);
    const origin = { latitude: Number(live.latitude), longitude: Number(live.longitude) };
    if (!Number.isFinite(origin.latitude) || origin.latitude < -90 || origin.latitude > 90 || !Number.isFinite(origin.longitude) || origin.longitude < -180 || origin.longitude > 180) return json({ success: false, error: "Partner GPS coordinates are invalid." }, 409);
    const cached = cache.get(bookingId);
    if (cached && Date.now() - cached.cachedAt < 15000) return json({ success: true, ...cached.result, cached: true });
    if (!ROUTES_KEY) return json({ success: false, error: "Google Routes server key is not configured. Live GPS remains available without route/ETA." }, 503);
    const { data: category, error: categoryError } = await admin.from("service_categories").select("slug").eq("id", booking.service_category_id).maybeSingle();
    if (categoryError) throw categoryError;
    const slug = String(category?.slug ?? "").toLowerCase();
    const travelMode = ["pickup-drop", "parcel-item-delivery", "parcel-delivery", "item-delivery"].includes(slug) ? "TWO_WHEELER" : "DRIVE";
    const response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": ROUTES_KEY, "X-Goog-FieldMask": "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline" },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: origin.latitude, longitude: origin.longitude } } },
        destination: { location: { latLng: { latitude: destination.latitude, longitude: destination.longitude } } },
        travelMode, routingPreference: "TRAFFIC_AWARE", polylineQuality: "OVERVIEW", languageCode: "en-IN", units: "METRIC",
      }),
      signal: AbortSignal.timeout(10000),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("[taskbuddy-booking-route] Google Routes API rejected request:", response.status, payload?.error?.status ?? "unknown");
      return json({ success: false, error: response.status === 403 ? "Google Routes API is not enabled or the server key is not authorized." : response.status === 429 ? "Google Routes API quota is temporarily exhausted." : "Google could not calculate a road route right now." }, 502);
    }
    const route = payload?.routes?.[0];
    const encodedPolyline = route?.polyline?.encodedPolyline;
    const durationSeconds = Number.parseInt(String(route?.duration ?? "").replace(/s$/, ""), 10);
    const distanceMeters = Number(route?.distanceMeters);
    if (typeof encodedPolyline !== "string" || encodedPolyline.length < 2 || !Number.isFinite(durationSeconds) || durationSeconds <= 0 || !Number.isFinite(distanceMeters) || distanceMeters <= 0) return json({ success: false, error: "Google Routes returned no usable road route. No estimated straight-line route will be shown." }, 502);
    const result = { encoded_polyline: encodedPolyline, duration_seconds: durationSeconds, distance_meters: distanceMeters, travel_mode: travelMode, two_wheeler_beta_warning: travelMode === "TWO_WHEELER", partner_captured_at: live.captured_at, computed_at: new Date().toISOString() };
    cache.set(bookingId, { capturedAt: live.captured_at, cachedAt: Date.now(), result });
    if (cache.size > 500) for (const [key, value] of cache) if (Date.now() - value.cachedAt > 60000) cache.delete(key);
    return json({ success: true, ...result, cached: false });
  } catch (error) {
    console.error("[taskbuddy-booking-route]", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Could not calculate the booking road route." }, 500);
  }
});
