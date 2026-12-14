import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type, x-request-id",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const clean = (value: unknown, max = 2000) => String(value ?? "")
  .replace(/(https?:\/\/[^\s?#]+)\?[^\s)#]*/g, "$1")
  .replace(/\b\d{6}\b/g, "[REDACTED_CODE]")
  .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "[REDACTED_TOKEN]")
  .replace(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "[REDACTED_JWT]")
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]")
  .replace(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g, "[REDACTED_PHONE]")
  .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, "[REDACTED_IDENTIFIER]")
  .slice(0, max);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: cors });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > 16000) return json({ success: false, error: "Diagnostics payload is too large." }, 413);
  if (!URL || !ANON || !SERVICE) return json({ success: false, error: "Diagnostics service is not configured." }, 503);
  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ success: false, error: "A signed-in session is required." }, 401);

  const userClient = createClient(URL, ANON, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const serviceClient = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const { data: authData, error: authError } = await userClient.auth.getUser();
    const user = authData.user;
    if (authError || !user) return json({ success: false, error: "The signed-in session could not be verified." }, 401);

    const roles = Array.isArray(user.app_metadata?.taskbuddy_roles)
      ? user.app_metadata.taskbuddy_roles
      : [user.app_metadata?.taskbuddy_role].filter(Boolean);
    const actorRole = ["customer", "partner", "admin"].find((r) => roles.includes(r));
    if (!actorRole) return json({ success: false, error: "This account has no TaskBuddy app role." }, 403);

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return json({ success: false, error: "Invalid diagnostics payload." }, 400);
    const appId = String(body.app_id ?? "");
    if (!["customer", "partner", "admin"].includes(appId) || appId !== actorRole) {
      return json({ success: false, error: "App identity does not match the verified account role." }, 403);
    }

    const allowedSeverity = ["warning", "error", "critical"];
    const severity = allowedSeverity.includes(body.severity) ? body.severity : "error";
    const requestId = /^[A-Za-z0-9-]{8,80}$/.test(String(body.request_id ?? ""))
      ? String(body.request_id) : crypto.randomUUID();
    const route = clean(body.route, 240).split("?")[0].split("#")[0];
    const metadata = {
      operation: clean(body.metadata?.operation, 100),
      supabase_code: clean(body.metadata?.supabase_code, 40),
      http_status: Number.isInteger(body.http_status) ? Math.min(599, Math.max(100, body.http_status)) : null,
    };
    const row = {
      request_id: requestId,
      app_id: appId,
      app_version: clean(body.app_version, 40) || "unknown",
      environment: ["production", "preview", "development"].includes(body.environment) ? body.environment : "unknown",
      user_id: user.id,
      actor_role: actorRole,
      severity,
      error_code: clean(body.error_code, 80).replace(/[^A-Za-z0-9_-]/g, "") || "TB-UNKNOWN",
      error_message: clean(body.error_message, 1200) || "Unspecified application error",
      error_stack: clean(body.error_stack, 7000) || null,
      screen: clean(body.screen, 120) || null,
      feature: clean(body.feature, 120) || null,
      route: route || null,
      source: clean(body.source, 40) || "client",
      http_status: metadata.http_status,
      metadata,
    };

    const { data: storedEvent, error } = await serviceClient
      .from("taskbuddy_error_events")
      .insert(row)
      .select("id")
      .single();
    if (error || !storedEvent) {
      console.error("diagnostics insert failed", { code: error?.code, message: clean(error?.message, 300), request_id: requestId });
      return json({ success: false, error: "Diagnostics event could not be stored.", request_id: requestId }, 500);
    }

    // Error/critical events notify the verified Founder Admin through the existing
    // private notification inbox. Warnings remain visible in Technical Diagnostics
    // but do not create notification noise.
    if (severity === "error" || severity === "critical") {
      try {
        const { data: adminPage, error: adminListError } = await serviceClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
        if (adminListError) throw adminListError;
        const admins = (adminPage?.users ?? []).filter((candidate) => {
          const candidateRoles = Array.isArray(candidate.app_metadata?.taskbuddy_roles)
            ? candidate.app_metadata.taskbuddy_roles
            : [candidate.app_metadata?.taskbuddy_role].filter(Boolean);
          return candidateRoles.includes("admin");
        });
        for (const admin of admins) {
          const dedupeBucket = Math.floor(Date.now() / 300000);
          const dedupeKey = "diagnostics:" + await sha256(
            admin.id + "|" + appId + "|" + row.error_code + "|" + (row.feature ?? "") + "|" + dedupeBucket
          );
          const { error: notificationError } = await serviceClient.from("taskbuddy_notifications").insert({
            recipient_user_id: admin.id,
            recipient_role: "admin",
            category: "system",
            priority: severity === "critical" ? "critical" : "high",
            title: severity === "critical" ? "TaskBuddy critical error" : "TaskBuddy error detected",
            body: clean(appId.toUpperCase() + " · " + (row.feature || row.screen || "Unknown feature") + " · " + row.error_code + " · Open Technical Diagnostics.", 300),
            action_url: "/",
            entity_type: "taskbuddy_error_event",
            entity_id: storedEvent.id,
            dedupe_key: dedupeKey,
            metadata: { app_id: appId, app_version: row.app_version, severity, error_code: row.error_code }
          });
          if (notificationError && notificationError.code !== "23505") {
            console.error("diagnostics alert notification failed", {
              code: notificationError.code,
              message: clean(notificationError.message, 250),
              request_id: requestId
            });
          }
        }
      } catch (alertError) {
        // Preserve the stored diagnostic event even if alert delivery is unavailable.
        console.error("diagnostics alert routing failed", clean(alertError instanceof Error ? alertError.message : alertError, 300));
      }
    }
    return json({ success: true, request_id: requestId, event_id: storedEvent.id });
  } catch (error) {
    console.error("diagnostics handler failed", clean(error instanceof Error ? error.message : error, 500));
    return json({ success: false, error: "Diagnostics request failed." }, 500);
  }
});
