import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: cors });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  if (!URL || !ANON || !SERVICE) return json({ success: false, error: "Booking dispatch backend is not configured." }, 503);
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ success: false, error: "Customer sign-in is required." }, 401);
  const userClient = createClient(URL, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const { data: authData, error: authError } = await userClient.auth.getUser();
    const user = authData.user;
    if (authError || !user) return json({ success: false, error: "Customer session is invalid." }, 401);
    const roles = Array.isArray(user.app_metadata?.taskbuddy_roles) ? user.app_metadata.taskbuddy_roles : [user.app_metadata?.taskbuddy_role];
    const selectedApp = user.user_metadata?.taskbuddy_app ?? user.app_metadata?.taskbuddy_role;
    if (!roles.includes("customer") || selectedApp !== "customer") return json({ success: false, error: "Only the signed-in Customer can dispatch their booking." }, 403);
    const body = await req.json().catch(() => ({}));
    const bookingId = String(body.booking_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return json({ success: false, error: "A valid booking ID is required." }, 400);

    const { data: booking, error: bookingError } = await admin.from("bookings").select("id,customer_user_id,service_category_id,service_area_id,booking_status,partner_user_id").eq("id", bookingId).eq("customer_user_id", user.id).maybeSingle();
    if (bookingError || !booking) return json({ success: false, error: "Booking was not found for this Customer." }, 404);
    if (booking.partner_user_id || !["requested", "matching"].includes(booking.booking_status)) return json({ success: false, error: "This booking is not available for Partner matching." }, 409);

    const { data: switches, error: switchError } = await admin.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key", ["booking_requests", "partner_matching", "automatic_partner_dispatch"]);
    if (switchError) throw switchError;
    const enabled = Object.fromEntries((switches ?? []).map((x: any) => [x.feature_key, x.enabled]));
    if (!enabled.booking_requests || !enabled.partner_matching || !enabled.automatic_partner_dispatch) return json({ success: true, matched_count: 0, message: "Booking saved. Partner matching is currently paused by Founder Admin." });

    const [category, area, categoryPartners, areaPartners] = await Promise.all([
      admin.from("service_categories").select("id,slug,activation_status").eq("id", booking.service_category_id).maybeSingle(),
      admin.from("service_areas").select("id,activation_status").eq("id", booking.service_area_id).maybeSingle(),
      admin.from("partner_service_categories").select("partner_user_id").eq("service_category_id", booking.service_category_id),
      admin.from("partner_service_areas").select("partner_user_id").eq("service_area_id", booking.service_area_id),
    ]);
    for (const result of [category, area, categoryPartners, areaPartners]) if (result.error) throw result.error;
    if (category.data?.activation_status !== "active" || area.data?.activation_status !== "active") return json({ success: true, matched_count: 0, message: "Booking saved. Service coverage is not active for matching." });
    const areaIds = new Set((areaPartners.data ?? []).map((x: any) => x.partner_user_id));
    const candidateIds = [...new Set((categoryPartners.data ?? []).map((x: any) => x.partner_user_id).filter((id: string) => areaIds.has(id)))];
    if (!candidateIds.length) return json({ success: true, matched_count: 0, message: "Booking saved. No Partner has selected this service and area yet." });

    let query = admin.from("partner_profiles").select("user_id,vehicle_type,pet_care_opt_in").in("user_id", candidateIds).eq("onboarding_status", "verified").eq("availability_status", "available");
    if (category.data.slug === "pet-care") query = query.eq("pet_care_opt_in", true);
    if (category.data.slug === "pickup-drop") query = query.in("vehicle_type", ["cycle", "two_wheeler"]);
    const { data: eligible, error: eligibleError } = await query;
    if (eligibleError) throw eligibleError;
    if (!eligible?.length) return json({ success: true, matched_count: 0, message: "Booking saved. No verified, available Partner currently matches this request." });

    const offers = eligible.map((p: any) => ({ booking_id: booking.id, partner_user_id: p.user_id }));
    const { error: offerError } = await admin.from("booking_partner_offers").upsert(offers, { onConflict: "booking_id,partner_user_id", ignoreDuplicates: true });
    if (offerError) throw offerError;
    const { error: statusError } = await admin.from("bookings").update({ booking_status: "matching", updated_at: new Date().toISOString() }).eq("id", booking.id).is("partner_user_id", null);
    if (statusError) throw statusError;
    return json({ success: true, matched_count: eligible.length, message: "Booking sent to matching verified Partners." });
  } catch (error) {
    console.error("[taskbuddy-booking-dispatch]", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Partner matching failed." }, 500);
  }
});
