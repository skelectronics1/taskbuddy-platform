import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  if (!URL || !ANON || !SERVICE) return json({ success: false, error: "Booking OTP service is not configured." }, 503);
  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ success: false, error: "Sign in is required." }, 401);

  const userClient = createClient(URL, ANON, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    const { data: authData, error: authError } = await userClient.auth.getUser();
    const user = authData.user;
    if (authError || !user) return json({ success: false, error: "Session is invalid." }, 401);
    const roles = Array.isArray(user.app_metadata?.taskbuddy_roles)
      ? user.app_metadata.taskbuddy_roles
      : [user.app_metadata?.taskbuddy_role].filter(Boolean);
    const selectedApp = user.user_metadata?.taskbuddy_app ?? user.app_metadata?.taskbuddy_role;
    const body = await req.json().catch(() => ({}));
    const bookingId = String(body.booking_id ?? "");
    const action = String(body.action ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return json({ success: false, error: "A valid booking ID is required." }, 400);

    const { data: booking, error: bookingError } = await admin.from("bookings")
      .select("id,customer_user_id,partner_user_id,booking_status,service_category_id")
      .eq("id", bookingId).maybeSingle();
    if (bookingError || !booking) return json({ success: false, error: "Booking not found." }, 404);
    const { data: serviceCategory, error: serviceCategoryError } = await admin.from("service_categories")
      .select("slug").eq("id", booking.service_category_id).maybeSingle();
    if (serviceCategoryError || !serviceCategory) return json({ success: false, error: "Booking service category could not be verified." }, 409);
    const slug = String(serviceCategory.slug ?? "");
    const pickupFlow = ["pickup-drop","parcel-item-delivery","parcel-delivery","item-delivery"].includes(slug);
    const stage = pickupFlow ? "pickup" : slug === "bike-ride" ? "ride_start" : "arrival";

    if (action === "customer_code") {
      if (!roles.includes("customer") || selectedApp !== "customer" || booking.customer_user_id !== user.id) {
        return json({ success: false, error: "Only this booking's signed-in Customer can view its OTP." }, 403);
      }
      const { data, error } = await admin.rpc("taskbuddy_booking_otp_customer_code", {
        p_booking_id: bookingId, p_stage: stage, p_customer_user_id: user.id,
      });
      if (error) return json({ success: false, error: error.message.includes("NOT_AVAILABLE") ? "The secure code is not available at this booking stage yet." : error.message }, 409);
      if (!data?.success || !/^\d{6}$/.test(String(data?.code ?? ""))) return json({ success: false, error: "The secure code is not available yet." }, 404);
      return json({ success: true, code: String(data.code), stage, expires: false,
        message: stage === "pickup" ? "Share this code only when the assigned Partner is physically collecting your item." :
          stage === "ride_start" ? "Share this code only when you are boarding and the ride is ready to start." :
          "Share this code only after the assigned Partner has reached your service location. This confirms arrival; it does not start the work." });
    }

    if (action === "customer_status") {
      if (!roles.includes("customer") || selectedApp !== "customer" || booking.customer_user_id !== user.id) {
        return json({ success: false, error: "Only this booking's signed-in Customer can view its OTP status." }, 403);
      }
      const { data, error } = await admin.rpc("taskbuddy_booking_otp_customer_status", {
        p_booking_id: bookingId, p_customer_user_id: user.id, p_stage: stage,
      });
      if (error) throw error;
      return json(data ?? { success: false, error: "Booking OTP status is unavailable." });
    }

    if (action === "partner_status") {
      if (!roles.includes("partner") || selectedApp !== "partner" || booking.partner_user_id !== user.id) {
        return json({ success: false, error: "Only the assigned Partner can check this booking stage." }, 403);
      }
      const { data, error } = await admin.rpc("taskbuddy_booking_otp_partner_status", {
        p_booking_id: bookingId, p_partner_user_id: user.id,
      });
      if (error) throw error;
      return json(data ?? { success: false, error: "Partner workflow status is unavailable." });
    }

    if (action === "verify") {
      if (!roles.includes("partner") || selectedApp !== "partner" || booking.partner_user_id !== user.id) {
        return json({ success: false, error: "Only the assigned Partner can verify this Customer code." }, 403);
      }
      const code = String(body.code ?? "").trim();
      if (!/^\d{6}$/.test(code)) return json({ success: false, error: "Enter the Customer's 6-digit OTP." }, 400);
      const { data, error } = await admin.rpc("taskbuddy_booking_otp_verify", {
        p_booking_id: bookingId, p_stage: stage, p_partner_user_id: user.id, p_code: code,
      });
      if (error) return json({ success: false, error: error.message }, 409);
      if (!data?.success) return json({ success: false, error: data?.error === "BOOKING_OTP_INVALID"
        ? "OTP is incorrect. " + Number(data.attempts_remaining ?? 0) + " attempts remaining."
        : data?.error || "OTP verification failed." }, 400);
      const message = stage === "pickup" ? "Pickup confirmed. You may now continue the delivery." :
        stage === "ride_start" ? "Ride start confirmed." :
        "Partner arrival confirmed. Work has NOT started yet. Tap Start work only when you are ready.";
      return json({ success: true, stage, booking_status: data.booking_status, message });
    }

    return json({ success: false, error: "A valid booking OTP action is required." }, 400);
  } catch (error) {
    console.error("[taskbuddy-booking-start]", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Booking OTP verification failed." }, 500);
  }
});
