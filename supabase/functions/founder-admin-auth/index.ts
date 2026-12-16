import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://taskbuddy-platform.pages.dev",
  "https://taskbuddy-founder-private.pages.dev",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
]);
function allowed(origin: string | null) {
  return !origin || allowedOrigins.has(origin) || /^https:\/\/[a-z0-9-]+\.taskbuddy-platform\.pages\.dev$/.test(origin) || /^https:\/\/[a-z0-9-]+\.taskbuddy-founder-private\.pages\.dev$/.test(origin);
}
function headers(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && allowed(origin) ? origin : "https://taskbuddy-platform.pages.dev",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
  };
}
function reply(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}
const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase();
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
const loginIdPattern = /^[a-z0-9][a-z0-9._-]{3,31}$/;
function decodeClaims(token: string): Record<string, unknown> {
  const part = token.split(".")[1];
  if (!part) return {};
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  try { return JSON.parse(atob(base64)); } catch { return {}; }
}
function hasRecentEmailVerification(token: string): boolean {
  const claims = decodeClaims(token);
  const now = Math.floor(Date.now() / 1000);
  const methods = Array.isArray(claims.amr) ? claims.amr as Array<Record<string, unknown>> : [];
  return methods.some((entry) => {
    const method = String(entry.method ?? "");
    const timestamp = Number(entry.timestamp ?? 0);
    return ["otp", "magiclink", "invite"].includes(method) && timestamp > 0 && now - timestamp >= 0 && now - timestamp <= 15 * 60;
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405, origin);
  if (!allowed(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return reply({ error: "Secure server configuration is incomplete." }, 503, origin);
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    const adminClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

    if (action === "login") {
      const identifier = normalize(body?.login_id);
      const password = String(body?.password ?? "");
      if (!loginIdPattern.test(identifier) || !password || password.length > 256) return reply({ error: "User ID ya password galat hai." }, 401, origin);
      const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
      const [ipLimit, identityLimit] = await Promise.all([
        adminClient.rpc("consume_taskbuddy_rate_limit", { p_scope: "admin_login_ip_minute", p_key_hash: await sha256(ip + ":" + serviceKey), p_limit: 5, p_window_seconds: 60 }),
        adminClient.rpc("consume_taskbuddy_rate_limit", { p_scope: "admin_login_identity_hour", p_key_hash: await sha256(identifier + ":" + serviceKey), p_limit: 10, p_window_seconds: 3600 }),
      ]);
      if (ipLimit.error || identityLimit.error) {
        console.error("Founder login rate limiter unavailable", ipLimit.error?.message ?? identityLimit.error?.message ?? "unknown");
        return reply({ error: "Login security check is temporarily unavailable. Please retry." }, 503, origin);
      }
      if (ipLimit.data !== true || identityLimit.data !== true) return reply({ error: "Too many login attempts. Wait before trying again." }, 429, origin);
      const { data: usersData, error: usersError } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (usersError) {
        console.error("Founder login directory lookup failed", usersError.message);
        return reply({ error: "Login service temporarily unavailable. Please retry." }, 503, origin);
      }
      const match = (usersData?.users ?? []).find((u) =>
        ["admin", "department_admin"].includes(String(u.app_metadata?.taskbuddy_role ?? "")) && (u.app_metadata?.taskbuddy_role !== "department_admin" || u.app_metadata?.taskbuddy_admin_status === "active") && normalize(u.app_metadata?.taskbuddy_login_id) === identifier && !!u.email && !!u.email_confirmed_at
      );
      if (!match?.email) return reply({ error: "User ID ya password galat hai." }, 401, origin);
      const { data, error } = await authClient.auth.signInWithPassword({ email: match.email, password });
      if (error || !data?.session || !["admin", "department_admin"].includes(String(data.user?.app_metadata?.taskbuddy_role ?? "")) || (data.user?.app_metadata?.taskbuddy_role === "department_admin" && data.user?.app_metadata?.taskbuddy_admin_status !== "active")) return reply({ error: "User ID ya password galat hai." }, 401, origin);
      return reply({ success: true, session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token, expires_in: data.session.expires_in, expires_at: data.session.expires_at, token_type: data.session.token_type } }, 200, origin);
    }

    if (action === "get_login_id") {
      const authorization = req.headers.get("Authorization");
      if (!authorization?.startsWith("Bearer ")) return reply({ error: "Verified Admin email session required." }, 401, origin);
      const token = authorization.slice(7);
      const { data: authData, error: authError } = await authClient.auth.getUser(token);
      const user = authData?.user;
      if (authError || !user) return reply({ error: "Verified Admin session invalid. Request a new recovery link." }, 401, origin);
      const role = String(user.app_metadata?.taskbuddy_role ?? "");
      if (!["admin", "department_admin"].includes(role) || !user.email_confirmed_at ||
          (role === "department_admin" && user.app_metadata?.taskbuddy_admin_status !== "active")) {
        return reply({ error: "This email is not linked to an active Admin account." }, 403, origin);
      }
      if (!hasRecentEmailVerification(token)) return reply({ error: "Open the latest User ID recovery link from your registered email." }, 403, origin);
      return reply({ success: true, login_id: normalize(user.app_metadata?.taskbuddy_login_id) || null }, 200, origin);
    }

    if (action === "set_login_id") {
      const authorization = req.headers.get("Authorization");
      if (!authorization?.startsWith("Bearer ")) return reply({ error: "Email verification session missing. Verify the Founder email again." }, 401, origin);
      const token = authorization.slice(7);
      const { data: authData, error: authError } = await authClient.auth.getUser(token);
      const user = authData?.user;
      if (authError || !user) return reply({ error: "Founder session invalid. Verify the email again." }, 401, origin);
      if (!["admin", "department_admin"].includes(String(user.app_metadata?.taskbuddy_role ?? "")) || !user.email_confirmed_at) return reply({ error: "This verified account is not authorized for Admin setup." }, 403, origin);
      if (!hasRecentEmailVerification(token)) return reply({ error: "Base email verification is required before first-time setup. Send and open the verification link again." }, 403, origin);
      const loginId = normalize(body?.login_id);
      const password = String(body?.password ?? "");
      if (!loginIdPattern.test(loginId)) return reply({ error: "User ID 4–32 characters ka ho: letters, numbers, dot, underscore ya hyphen." }, 400, origin);
      if (password.length < 12 || password.length > 256) return reply({ error: "Password kam se kam 12 characters ka hona chahiye." }, 400, origin);
      const currentId = normalize(user.app_metadata?.taskbuddy_login_id);
      if (currentId && currentId !== loginId) return reply({ error: "Founder User ID pehle se set hai. Isse change nahi kiya ja sakta." }, 409, origin);
      const { data: usersData, error: usersError } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (usersError) {
        console.error("Founder User ID uniqueness check failed", usersError.message);
        return reply({ error: "User ID setup temporarily unavailable." }, 503, origin);
      }
      const taken = (usersData?.users ?? []).some((u) => u.id !== user.id && normalize(u.app_metadata?.taskbuddy_login_id) === loginId);
      if (taken) return reply({ error: "Ye User ID pehle se use ho rahi hai. Dusri ID choose karein." }, 409, origin);
      const { error: updateError } = await adminClient.auth.admin.updateUserById(user.id, {
        password,
        app_metadata: { ...user.app_metadata, taskbuddy_role: user.app_metadata?.taskbuddy_role === "department_admin" ? "department_admin" : "admin", taskbuddy_admin_status: user.app_metadata?.taskbuddy_role === "department_admin" ? "active" : user.app_metadata?.taskbuddy_admin_status, taskbuddy_login_id: loginId, taskbuddy_login_id_created_at: user.app_metadata?.taskbuddy_login_id_created_at ?? new Date().toISOString() },
      });
      if (updateError) {
        console.error("Founder User ID save failed", updateError.message);
        return reply({ error: "User ID save nahi ho saki. Please retry." }, 500, origin);
      }
      if (user.app_metadata?.taskbuddy_role === "department_admin") {
        const { error: membershipError } = await adminClient.from("taskbuddy_admin_memberships")
          .update({ status: "active", updated_at: new Date().toISOString() }).eq("user_id", user.id);
        if (membershipError) {
          console.error("Department Admin activation failed", membershipError.message);
          return reply({ error: "Credentials saved, but department activation needs Founder review. Please contact Founder." }, 500, origin);
        }
      }
      return reply({ success: true, message: "Admin User ID securely saved." }, 200, origin);
    }
    return reply({ error: "Unsupported action." }, 400, origin);
  } catch (error) {
    console.error("Founder authentication error", error instanceof Error ? error.message : "unknown");
    return reply({ error: "Secure Founder login service failed. Please retry." }, 500, origin);
  }
});