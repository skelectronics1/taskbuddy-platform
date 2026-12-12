import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const APITXT_AUTHKEY = Deno.env.get("APITXT_AUTHKEY") ?? "";
const ALLOWED_ORIGINS = new Set([
  "https://localhost", "capacitor://localhost", "http://localhost",
  "https://taskbuddy-platform.pages.dev"
]);

function json(body: unknown, status: number, origin: string | null) {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    const headers = new Headers({
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    });
    if (origin && ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
    return new Response(null, { status: 204, headers });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "Secure verification service is not configured." }, 503, origin);
  }
  const authorization = req.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Partner sign-in is required." }, 401, origin);

  const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user) return json({ error: "Partner session is invalid. Please sign in again." }, 401, origin);
  const meta = user.app_metadata ?? {};
  const roles = Array.isArray(meta.taskbuddy_roles) ? meta.taskbuddy_roles : [meta.taskbuddy_role];
  if (!roles.includes("partner")) {
    return json({ error: "Only an authenticated TaskBuddy Partner can submit vehicle verification." }, 403, origin);
  }

  const { data: kycSwitch, error: kycSwitchError } = await service.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","partner_kyc_provider").maybeSingle();
  if (kycSwitchError || !kycSwitch?.enabled) return json({ error: "Partner KYC provider is currently disabled by Founder Admin." }, 503, origin);

  let input: { vehicle_number?: unknown; consent?: unknown };
  try { input = await req.json(); } catch { return json({ error: "Invalid request body." }, 400, origin); }
  if (input.consent !== true) return json({ error: "Please provide consent before checking the vehicle RC." }, 400, origin);
  if (typeof input.vehicle_number !== "string") return json({ error: "Enter the vehicle registration number." }, 400, origin);
  const vehicleNumber = input.vehicle_number.toUpperCase().replace(/[\s-]/g, "");
  const standardPlate = /^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{1,4}$/.test(vehicleNumber);
  const bharatPlate = /^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/.test(vehicleNumber);
  if (vehicleNumber.length < 6 || vehicleNumber.length > 10 || (!standardPlate && !bharatPlate)) return json({ error: "Enter a valid Indian vehicle registration number (6–10 characters)." }, 400, origin);

  const service = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: profile, error: profileError } = await service
    .from("partner_profiles").select("vehicle_type").eq("user_id", user.id).maybeSingle();
  if (profileError) return json({ error: "Partner vehicle profile could not be checked." }, 503, origin);
  if (profile?.vehicle_type !== "two_wheeler") {
    return json({ error: "RC verification is currently available only for registered two-wheeler Partners. Cycle Partners do not need an RC." }, 403, origin);
  }
  if (!APITXT_AUTHKEY) return json({ error: "APITxT production verification key is not configured on the secure server." }, 503, origin);

  const sinceMinute = new Date(Date.now() - 60_000).toISOString();
  const sinceDay = new Date(Date.now() - 86_400_000).toISOString();
  const [{ count: minuteCount, error: minuteError }, { count: dayCount, error: dayError }] = await Promise.all([
    service.from("partner_identity_verifications").select("id", { count: "exact", head: true })
      .eq("partner_user_id", user.id).eq("identity_type", "vehicle_rc").gte("created_at", sinceMinute),
    service.from("partner_identity_verifications").select("id", { count: "exact", head: true })
      .eq("partner_user_id", user.id).eq("identity_type", "vehicle_rc").gte("created_at", sinceDay)
  ]);
  if (minuteError || dayError) return json({ error: "Verification limit could not be checked." }, 503, origin);
  if ((minuteCount ?? 0) >= 2 || (dayCount ?? 0) >= 10) {
    return json({ error: "Verification limit reached. Please try again later or contact TaskBuddy support." }, 429, origin);
  }

  const providerUrl = new URL("https://apitxt.com/api/vehicleRcVerify");
  providerUrl.searchParams.set("authkey", APITXT_AUTHKEY);
  providerUrl.searchParams.set("vehicle_number", vehicleNumber);
  let providerResponse: Response;
  try {
    providerResponse = await fetch(providerUrl, { method: "GET", headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(12_000) });
  } catch {
    return json({ error: "APITxT could not be reached. No verification result was recorded." }, 502, origin);
  }
  let payload: any;
  try { payload = await providerResponse.json(); } catch {
    return json({ error: "APITxT returned an unreadable response. No verification result was recorded." }, 502, origin);
  }
  if (!providerResponse.ok || payload?.status !== 200 || !payload?.data || typeof payload.data.status !== "string") {
    return json({ error: "APITxT did not return a valid RC verification result. Please retry later." }, 502, origin);
  }

  const data = payload.data;
  const rcValid = String(data.status).toUpperCase() === "VALID";
  const vehicleClass = String(data.vehicle_class ?? "");
  const isTwoWheeler = /motor\s*cycle|motorcycle|scooter|m-cycle|mcwg|two\s*wheeler|2w/i.test(vehicleClass);
  const accepted = rcValid && isTwoWheeler;
  const providerReference = String(data.verification_id ?? payload.request_id ?? "").slice(0, 160) || null;
  const maskedPlate = vehicleNumber.length >= 6
    ? vehicleNumber.slice(0, 2) + "****" + vehicleNumber.slice(-2)
    : "******";
  const now = new Date().toISOString();
  const { data: saved, error: saveError } = await service.from("partner_identity_verifications").insert({
    partner_user_id: user.id,
    identity_type: "vehicle_rc",
    provider: "apitxt",
    verification_method: "vehicle_rc_lookup",
    status: accepted ? "needs_admin_review" : "failed",
    provider_reference: providerReference,
    masked_identifier: maskedPlate,
    provider_status_code: String(data.status).slice(0, 80),
    provider_message: accepted ? "RC verified by APITxT; two-wheeler class matched." :
      (rcValid ? "RC is valid, but the returned vehicle class is not a supported two-wheeler." : "APITxT reported that the RC is not valid."),
    consent_text_version: "taskbuddy-partner-rc-consent-v1",
    consent_at: now,
    verified_at: accepted ? now : null,
    created_at: now,
    updated_at: now
  }).select("id,status,masked_identifier,provider_reference,verified_at").single();
  if (saveError || !saved) return json({ error: "Verification result could not be safely saved. Contact support before retrying." }, 503, origin);
  if (!accepted) return json({ success: false, verification: saved, error: "RC verification did not pass the required two-wheeler check." }, 422, origin);
  return json({ success: true, verification: saved, message: "Vehicle RC verified by APITxT. Final Partner activation remains subject to Admin review." }, 200, origin);
});
