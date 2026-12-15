import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://taskbuddy-customer.pages.dev",
  "https://taskbuddy-partner.pages.dev",
  "https://taskbuddy-platform.pages.dev",
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
]);

function corsHeaders(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "null",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };
}
const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders(origin) });

function normalizePhone(value: unknown): string | null {
  let phone = String(value ?? "").replace(/[\s()-]/g, "");
  if (/^[6-9][0-9]{9}$/.test(phone)) phone = "+91" + phone;
  else if (/^91[6-9][0-9]{9}$/.test(phone)) phone = "+" + phone;
  return /^\+91[6-9][0-9]{9}$/.test(phone) ? phone : null;
}
function adminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const secretsRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!key && secretsRaw) {
    try { key = JSON.parse(secretsRaw).default; } catch { /* fail closed */ }
  }
  if (!url || !key) throw new Error("Server auth credentials unavailable.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!url || !anonKey || !bearer) return json({ error: "Sign in again before changing your mobile number." }, 401, origin);

    const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(bearer);
    const user = authData?.user;
    const roles = Array.isArray(user?.app_metadata?.taskbuddy_roles)
      ? user.app_metadata.taskbuddy_roles
      : [user?.app_metadata?.taskbuddy_role];
    if (authError || !user || !roles.includes("customer")) {
      return json({ error: "A valid signed-in Customer session is required." }, 401, origin);
    }

    const body = await req.json().catch(() => null);
    const requestId = String(body?.request_id ?? "");
    const oldChallengeId = String(body?.old_challenge_id ?? "");
    const newChallengeId = String(body?.new_challenge_id ?? "");
    const newPhone = normalizePhone(body?.new_phone);
    const oldPhone = normalizePhone(user.phone);
    if (!/^TB-CUST-[a-zA-Z0-9-]{8,80}$/.test(requestId) ||
        !/^[0-9a-f-]{36}$/i.test(oldChallengeId) ||
        !/^[0-9a-f-]{36}$/i.test(newChallengeId) ||
        !newPhone || !oldPhone || newPhone === oldPhone) {
      return json({ error: "Mobile-change verification details are invalid. Start again and verify both numbers." }, 400, origin);
    }

    const supabase = adminClient();
    const { data: currentAuth, error: currentAuthError } = await supabase.auth.admin.getUserById(user.id);
    if (currentAuthError || !currentAuth.user) return json({ error: "Customer account could not be verified." }, 403, origin);
    const currentPhone = normalizePhone(currentAuth.user.phone);
    if (currentPhone === newPhone &&
        currentAuth.user.user_metadata?.taskbuddy_last_phone_change_request_id === requestId) {
      return json({ success: true, phone: newPhone, idempotent: true }, 200, origin);
    }
    if (currentPhone !== oldPhone) return json({ error: "Your registered mobile number changed. Refresh your account and try again." }, 409, origin);

    const { data: challenges, error: challengeError } = await supabase
      .from("taskbuddy_phone_otp_challenges")
      .select("id,phone_e164,purpose,request_id,app_name,status,verified_at,consumed_at,expires_at,invalidated_at")
      .in("id", [oldChallengeId, newChallengeId])
      .eq("request_id", requestId)
      .eq("app_name", "customer")
      .in("purpose", ["customer_mobile_change_old", "customer_mobile_change_new"]);
    if (challengeError || !challenges || challenges.length !== 2) {
      return json({ error: "Both mobile OTP verifications could not be found. Verify both numbers again." }, 400, origin);
    }

    const oldChallenge = challenges.find((x: any) => x.id === oldChallengeId);
    const newChallenge = challenges.find((x: any) => x.id === newChallengeId);
    const validChallenge = (x: any, purpose: string, phone: string) =>
      !!x && x.purpose === purpose && x.phone_e164 === phone &&
      x.status === "consumed" && !!x.verified_at && !!x.consumed_at &&
      !x.invalidated_at && new Date(x.expires_at).getTime() > Date.now() &&
      new Date(x.verified_at).getTime() >= Date.now() - 30 * 60_000;
    if (!validChallenge(oldChallenge, "customer_mobile_change_old", oldPhone) ||
        !validChallenge(newChallenge, "customer_mobile_change_new", newPhone)) {
      return json({ error: "Both OTPs must be verified recently and must match the current and new mobile numbers." }, 400, origin);
    }

    const { data: existingRows, error: lookupError } = await supabase.rpc("taskbuddy_lookup_auth_user_by_phone", { p_phone: newPhone });
    if (lookupError) return json({ error: "Could not safely check the new mobile number." }, 503, origin);
    const existing = Array.isArray(existingRows) ? existingRows[0] : null;
    if (existing && existing.user_id !== user.id) return json({ error: "This mobile number is already registered." }, 409, origin);

    const { data: updated, error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
      phone: newPhone,
      phone_confirm: true,
      user_metadata: {
        ...(currentAuth.user.user_metadata || {}),
        taskbuddy_last_phone_change_request_id: requestId,
      },
    });
    if (updateError || !updated.user || normalizePhone(updated.user.phone) !== newPhone) {
      console.error("Customer mobile change failed", updateError?.message ?? "phone_not_updated");
      return json({ error: "Both numbers were verified, but the account mobile number could not be updated. Contact TaskBuddy Support." }, 503, origin);
    }

    return json({ success: true, phone: newPhone }, 200, origin);
  } catch (error) {
    console.error("Customer mobile change error", error instanceof Error ? error.message : "unknown_error");
    return json({ error: "Mobile number could not be changed securely. Please retry or contact TaskBuddy Support." }, 500, origin);
  }
});
