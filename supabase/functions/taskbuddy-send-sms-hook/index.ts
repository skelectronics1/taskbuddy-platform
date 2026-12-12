import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const rawHookSecret = Deno.env.get("SEND_SMS_HOOK_SECRET")?.trim() ?? "";
const hookSecret = rawHookSecret.replace(/^v1,whsec_/, "").trim();

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: { message: "Method not allowed." } });
  if (!hookSecret) {
    console.error("LEGACY_SMS_HOOK_CONFIG_ERROR", "missing signing secret");
    return json(500, { error: { message: "SMS hook signing secret is not configured." } });
  }
  try {
    const payload = await req.text();
    const webhook = new Webhook(hookSecret);
    try {
      webhook.verify(payload, Object.fromEntries(req.headers));
    } catch (error) {
      console.error("LEGACY_SMS_HOOK_SIGNATURE_FAILURE", error instanceof Error ? error.name : "verification_error");
      return json(401, { error: { message: "SMS hook signature verification failed." } });
    }
    // All Customer and Partner signup OTP traffic now goes through the
    // request-bound taskbuddy-phone-otp endpoint. Reject the legacy Auth SMS
    // path so it cannot bypass request ID, app binding, or one-time use checks.
    return json(410, {
      error: {
        message: "Legacy phone OTP is disabled. Use the secure TaskBuddy signup flow.",
        http_code: 410
      }
    });
  } catch (error) {
    console.error("LEGACY_SMS_HOOK_FAILURE", error instanceof Error ? error.name : "unknown_error");
    return json(500, { error: { message: "Legacy SMS hook could not process the request." } });
  }
});
