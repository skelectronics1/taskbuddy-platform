import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
const hookSecret = Deno.env.get("SEND_SMS_HOOK_SECRET")?.replace(/^v1,whsec_/, "");
const apiKey = Deno.env.get("APITXT_AUTH_KEY");
const templateId = Deno.env.get("APITXT_SMS_TEMPLATE_ID");
function response(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return response(405, { error: { message: "Method not allowed." } });
  if (!hookSecret) return response(500, { error: { message: "SMS hook signing secret is not configured." } });
  if (!apiKey) return response(503, { error: { message: "APITxT provider key is not configured." } });
  try {
    const payload = await req.text();
    const headers = Object.fromEntries(req.headers);
    const wh = new Webhook(hookSecret);
    const event = wh.verify(payload, headers) as { user?: { phone?: string }; sms?: { otp?: string } };
    const phone = String(event.user?.phone ?? "");
    const otp = String(event.sms?.otp ?? "");
    if (!/^\+91[6-9][0-9]{9}$/.test(phone) || !/^\d{6}$/.test(otp)) {
      return response(400, { error: { message: "Invalid phone number or OTP payload." } });
    }
    // APITxT documents template_id as optional; omitting it uses the account default OTP route.
    const form = new URLSearchParams({ authkey: apiKey, mobile: phone.slice(3), country: "91", otp, channel: "sms" });
    if (templateId) form.set("template_id", templateId);
    const upstream = await fetch("https://apitxt.com/api/sendOTP", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(), signal: AbortSignal.timeout(12000),
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok || result?.status === false || result?.success === false || result?.error) {
      console.error("APITxT OTP request rejected", { status: upstream.status });
      return response(502, { error: { message: "APITxT did not accept the SMS request." } });
    }
    return response(200, {});
  } catch (error) {
    console.error("SMS hook request failed", error instanceof Error ? error.message : "unknown error");
    return response(400, { error: { message: "SMS hook signature invalid or request processing failed." } });
  }
});