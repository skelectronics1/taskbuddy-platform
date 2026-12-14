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
  if (!URL || !ANON || !SERVICE) return json({ success: false, error: "Completion service is not configured." }, 503);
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
    const body = await req.json().catch(() => ({}));
    const bookingId = String(body.booking_id ?? "");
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

    if (booking.customer_user_id === user.id && roles.includes("customer")) {
      const requiredFlags = ["booking_completion_otp", "customer_app"];
      const { data: flags, error: flagsError } = await admin.from("taskbuddy_feature_controls")
        .select("feature_key,enabled").in("feature_key", requiredFlags);
      if (flagsError) throw flagsError;
      const enabled = Object.fromEntries((flags ?? []).map((x: any) => [x.feature_key, x.enabled]));
      if (requiredFlags.some((key) => enabled[key] !== true)) {
        return json({ success: false, error: "Customer completion verification is currently disabled by Founder Admin." }, 503);
      }
      const { data, error } = await admin.rpc("taskbuddy_booking_otp_generate_completion", {
        p_booking_id: bookingId, p_customer_user_id: user.id,
      });
      if (error) return json({ success: false, error: error.message }, 409);
      if (!data?.success || !/^\d{6}$/.test(String(data?.code ?? ""))) {
        return json({ success: false, error: "Completion code could not be generated." }, 500);
      }
      const stage = pickupFlow ? "delivery" : "completion";
      return json({ success: true, code: String(data.code), stage, expires: false,
        message: pickupFlow
          ? "Share this code only after your item has reached the final delivery location and you have checked it."
          : "Share this code only after you have inspected and approved the completed work." });
    }

    if (booking.partner_user_id === user.id && roles.includes("partner")) {
      const requiredFlags = ["booking_completion_otp", "partner_app", "partner_completion_verification"];
      const { data: flags, error: flagsError } = await admin.from("taskbuddy_feature_controls")
        .select("feature_key,enabled").in("feature_key", requiredFlags);
      if (flagsError) throw flagsError;
      const enabled = Object.fromEntries((flags ?? []).map((x: any) => [x.feature_key, x.enabled]));
      if (requiredFlags.some((key) => enabled[key] !== true)) {
        return json({ success: false, error: "Partner completion verification is currently disabled by Founder Admin." }, 503);
      }
      const code = String(body.code ?? "").trim();
      if (!/^\d{6}$/.test(code)) return json({ success: false, error: "Enter the Customer's 6-digit completion code." }, 400);
      const stage = pickupFlow ? "delivery" : "completion";
      const { data, error } = await admin.rpc("taskbuddy_booking_otp_verify", {
        p_booking_id: bookingId, p_stage: stage, p_partner_user_id: user.id, p_code: code,
      });
      if (error) return json({ success: false, error: error.message }, 409);
      if (!data?.success) return json({ success: false, error: data?.error || "Completion code could not be verified." }, 400);
      return json({ success: true, stage, message: pickupFlow
        ? "Customer delivery code verified. Booking marked completed."
        : "Customer completion code verified. Booking marked completed." });
    }

    return json({ success: false, error: "This account is not a participant in this booking." }, 403);
  } catch (error) {
    console.error("[taskbuddy-booking-completion]", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Completion verification failed." }, 500);
  }
});
