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
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });
const digest = async (value: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))))
    .map((x) => x.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  if (!URL || !ANON || !SERVICE) return json({ success: false, error: "Booking start verification is not configured." }, 503);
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
    if (!["generate", "verify"].includes(action)) return json({ success: false, error: "A valid start verification action is required." }, 400);

    const { data: booking, error: bookingError } = await admin.from("bookings")
      .select("id,customer_user_id,partner_user_id,booking_status")
      .eq("id", bookingId).maybeSingle();
    if (bookingError || !booking) return json({ success: false, error: "Booking not found." }, 404);
    if (!booking.partner_user_id || booking.booking_status !== "partner_en_route") {
      return json({ success: false, error: "Partner must be assigned and on the way before work-start verification." }, 409);
    }

    if (action === "generate") {
      if (!roles.includes("customer") || selectedApp !== "customer" || booking.customer_user_id !== user.id) {
        return json({ success: false, error: "Only this booking's signed-in Customer can generate the start code." }, 403);
      }
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { data: recent, error: recentError } = await admin.from("booking_start_challenges")
        .select("id,created_at").eq("customer_user_id", user.id).gt("created_at", since)
        .order("created_at", { ascending: false }).limit(6);
      if (recentError) throw recentError;
      if ((recent?.length ?? 0) >= 5) return json({ success: false, error: "Start OTP limit reached. Try again after one hour." }, 429);
      if (recent?.[0] && Date.now() - new Date(recent[0].created_at).getTime() < 30_000) {
        return json({ success: false, error: "Please wait 30 seconds before requesting another start code." }, 429);
      }
      const { error: expireError } = await admin.from("booking_start_challenges")
        .update({ consumed_at: new Date().toISOString() }).eq("booking_id", bookingId).is("consumed_at", null);
      if (expireError) throw expireError;
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
      const { error: insertError } = await admin.from("booking_start_challenges").insert({
        booking_id: bookingId,
        customer_user_id: user.id,
        partner_user_id: booking.partner_user_id,
        code_hash: await digest(bookingId + ":start:" + code),
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      });
      if (insertError) throw insertError;
      await admin.from("booking_events").insert({
        booking_id: bookingId, actor_user_id: user.id, actor_role: "customer",
        event_type: "start_otp_generated", details: { expires_in_seconds: 600 },
      });
      return json({ success: true, code, expires_in_seconds: 600, message: "Share this start code with your assigned Partner only when they are at your service location and ready to begin." });
    }

    if (!roles.includes("partner") || selectedApp !== "partner" || booking.partner_user_id !== user.id) {
      return json({ success: false, error: "Only the assigned Partner can verify the work-start code." }, 403);
    }
    const code = String(body.code ?? "").trim();
    if (!/^\d{6}$/.test(code)) return json({ success: false, error: "Enter the 6-digit Customer start code." }, 400);
    const { data: challenge, error: challengeError } = await admin.from("booking_start_challenges")
      .select("id,code_hash,attempts,customer_user_id,partner_user_id")
      .eq("booking_id", bookingId).eq("partner_user_id", user.id)
      .is("consumed_at", null).gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (challengeError) throw challengeError;
    if (!challenge) return json({ success: false, error: "No active start code. Ask the Customer to generate a new code." }, 404);
    if (challenge.attempts >= 5) return json({ success: false, error: "Too many incorrect attempts. Ask the Customer to generate a new code." }, 429);
    if (challenge.customer_user_id !== booking.customer_user_id) return json({ success: false, error: "Start verification participant mismatch." }, 403);

    if (challenge.code_hash !== await digest(bookingId + ":start:" + code)) {
      const next = challenge.attempts + 1;
      const { data: changed, error: attemptError } = await admin.from("booking_start_challenges")
        .update({ attempts: next, ...(next >= 5 ? { consumed_at: new Date().toISOString() } : {}) })
        .eq("id", challenge.id).eq("attempts", challenge.attempts).select("id").maybeSingle();
      if (attemptError) throw attemptError;
      if (!changed) return json({ success: false, error: "Verification was updated in another request. Refresh and try again." }, 409);
      return json({ success: false, error: "Start code is incorrect. " + Math.max(0, 5 - next) + " attempts remaining." }, 400);
    }

    const { data: updated, error: updateError } = await admin.from("bookings")
      .update({ booking_status: "in_progress", updated_at: new Date().toISOString() })
      .eq("id", bookingId).eq("partner_user_id", user.id).eq("booking_status", "partner_en_route")
      .select("id").maybeSingle();
    if (updateError) throw updateError;
    if (!updated) return json({ success: false, error: "Booking status changed. Refresh before retrying." }, 409);
    const now = new Date().toISOString();
    const { error: consumeError } = await admin.from("booking_start_challenges")
      .update({ consumed_at: now }).eq("id", challenge.id).is("consumed_at", null);
    if (consumeError) throw consumeError;
    const { error: eventError } = await admin.from("booking_events").insert({
      booking_id: bookingId, actor_user_id: user.id, actor_role: "partner",
      event_type: "start_otp_verified", details: { verification: "success" },
    });
    if (eventError) throw eventError;
    return json({ success: true, message: "Customer start code verified. Work is now marked in progress." });
  } catch (error) {
    console.error("[taskbuddy-booking-start]", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Start verification failed." }, 500);
  }
});
