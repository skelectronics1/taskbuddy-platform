import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://taskbuddy-platform.pages.dev",
  "https://taskbuddy-customer.pages.dev",
  "https://taskbuddy-founder-private.pages.dev",
  "https://feature-saarthi-chat-ui-2026.taskbuddy-platform.pages.dev",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
]);

function isAllowedOrigin(origin: string) {
  return allowedOrigins.has(origin) ||
    /^https:\/\/[a-z0-9-]+\.taskbuddy-platform\.pages\.dev$/.test(origin);
}

function cors(origin: string | null) {
  const safeOrigin = origin && isAllowedOrigin(origin) ? origin : "https://taskbuddy-platform.pages.dev";
  return {
    "Access-Control-Allow-Origin": safeOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function respond(data: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405, origin);
  if (origin && !isAllowedOrigin(origin)) return respond({ error: "Origin not allowed" }, 403, origin);

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return respond({ error: "Sign in with the Founder Google account first." }, 401, origin);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) {
      return respond({ error: "Secure server configuration is incomplete." }, 503, origin);
    }

    const token = authorization.slice("Bearer ".length);
    const authClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return respond({ error: "Your login session is invalid. Sign in again." }, 401, origin);

    const adminClient = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const userId = authData.user.id;
    const { data: allowlisted, error: allowError } = await adminClient
      .from("taskbuddy_admin_bootstrap_allowlist")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (allowError) {
      console.error("Admin bootstrap allowlist lookup failed", allowError.message);
      return respond({ error: "Founder account verification is temporarily unavailable." }, 503, origin);
    }
    if (!allowlisted) return respond({ error: "This Google account is not authorized for Founder/Admin access." }, 403, origin);

    const { data: currentData, error: currentError } = await adminClient.auth.admin.getUserById(userId);
    if (currentError || !currentData.user) {
      console.error("Admin bootstrap user lookup failed", currentError?.message);
      return respond({ error: "Founder account could not be verified." }, 503, origin);
    }

    const existingMetadata = currentData.user.app_metadata ?? {};
    if (existingMetadata.taskbuddy_role === "admin") {
      await adminClient.from("taskbuddy_admin_bootstrap_allowlist").delete().eq("user_id", userId);
      return respond({ success: true, message: "Founder/Admin access is already active. Refresh your session." }, 200, origin);
    }

    const { error: updateError } = await adminClient.auth.admin.updateUserById(userId, {
      app_metadata: { ...existingMetadata, taskbuddy_role: "admin" },
    });
    if (updateError) {
      console.error("Admin bootstrap role update failed", updateError.message);
      return respond({ error: "Founder/Admin role could not be activated. Please retry." }, 500, origin);
    }

    const { error: cleanupError } = await adminClient
      .from("taskbuddy_admin_bootstrap_allowlist")
      .delete()
      .eq("user_id", userId);
    if (cleanupError) console.error("Admin bootstrap one-time allowlist cleanup failed", cleanupError.message);

    return respond({
      success: true,
      message: "Founder/Admin role activated securely. Refresh your login session to continue.",
    }, 200, origin);
  } catch (error) {
    console.error("Admin bootstrap failed", error instanceof Error ? error.message : "unknown error");
    return respond({ error: "Unexpected Founder/Admin setup error." }, 500, origin);
  }
});
