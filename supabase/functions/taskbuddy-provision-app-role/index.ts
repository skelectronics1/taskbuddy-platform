import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://taskbuddy-customer.pages.dev",
  "https://taskbuddy-platform.pages.dev",
  "https://feature-saarthi-chat-ui-2026.taskbuddy-platform.pages.dev",
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
]);
function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "null",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}
function normalizeIndianPhone(value: unknown): string | null {
  const digits = String(value ?? "").replace(/\\D/g, "");
  if (/^[6-9][0-9]{9}$/.test(digits)) return "+91" + digits;
  if (/^91[6-9][0-9]{9}$/.test(digits)) return "+" + digits;
  return null;
}
function json(origin: string | null, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: cors(origin) });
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
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json(origin, 405, { error: "Method not allowed." });
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token || token === authHeader) return json(origin, 401, { error: "Sign in is required." });
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anonKey) return json(origin, 503, { error: "Auth verification is unavailable." });
    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser(token);
    if (userError || !user) return json(origin, 401, { error: "Session is invalid. Please sign in again." });
    const body = await req.json().catch(() => ({}));
    const role = String(body?.role || "");
    if (!["customer", "partner"].includes(role)) return json(origin, 400, { error: "Unsupported app role." });
    if (!user.phone || !user.phone_confirmed_at) return json(origin, 403, { error: "A verified mobile number is required before app activation." });
    // Supabase Auth may return a confirmed Indian phone as +91XXXXXXXXXX or 91XXXXXXXXXX.
    // Normalize representation while retaining the phone_confirmed_at verification requirement.
    if (!normalizeIndianPhone(user.phone)) return json(origin, 403, { error: "Only verified Indian mobile numbers are supported." });
    const existingRole = String(user.app_metadata?.taskbuddy_role || "");
    const existingRoles = Array.isArray(user.app_metadata?.taskbuddy_roles)
      ? user.app_metadata.taskbuddy_roles.filter((value: unknown): value is string => typeof value === "string")
      : (existingRole ? [existingRole] : []);
    if (!existingRoles.includes(role)) {
      return json(origin, 403, { error: "This account is not registered for the requested TaskBuddy app. Verify your mobile number in that app first." });
    }
    const admin = adminClient();
    const featureKeys = role === "partner" ? ["partner_app", "partner_profile_setup"] : ["customer_app"];
    const { data: appFeatures, error: appFeatureError } = await admin.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",featureKeys);
    const appFeatureMap = Object.fromEntries((appFeatures || []).map((row:any) => [row.feature_key, row.enabled]));
    if (appFeatureError || featureKeys.some(key => appFeatureMap[key] !== true)) return json(origin, 503, { error: "Partner signup or this TaskBuddy app is temporarily paused by Founder Admin." });
    const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
      app_metadata: {
        ...(user.app_metadata || {}),
        taskbuddy_role: existingRole || role,
        taskbuddy_roles: Array.from(new Set([...existingRoles, role])),
      },
      user_metadata: { ...(user.user_metadata || {}), taskbuddy_app: role },
    });
    if (updateError) {
      console.error("Role provisioning failed", updateError.message);
      return json(origin, 500, { error: "Your verified account could not be activated. Please retry." });
    }
    return json(origin, 200, { success: true, role });
  } catch (error) {
    console.error("Role provisioning error", error instanceof Error ? error.message : "unknown error");
    return json(origin, 500, { error: "Account activation is temporarily unavailable." });
  }
});