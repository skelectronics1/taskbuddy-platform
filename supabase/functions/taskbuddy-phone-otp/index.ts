import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://taskbuddy-customer.pages.dev",
  "https://taskbuddy-platform.pages.dev",
  "https://feature-saarthi-chat-ui-2026.taskbuddy-platform.pages.dev",
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
]);

function corsHeaders(origin: string | null) {
  const allowed = !!origin && allowedOrigins.has(origin);
  return {
    "Access-Control-Allow-Origin": allowed ? origin! : "null",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };
}
const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders(origin) });

async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function hmac(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomOtp(): string {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(100000 + (a[0] % 900000));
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
function normalizePhone(value: unknown): string | null {
  let phone = String(value ?? "").replace(/[\s()-]/g, "");
  if (/^[6-9][0-9]{9}$/.test(phone)) phone = "+91" + phone;
  else if (/^91[6-9][0-9]{9}$/.test(phone)) phone = "+" + phone;
  return /^\+91[6-9][0-9]{9}$/.test(phone) ? phone : null;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  try {
    const providerKey = Deno.env.get("APITXT_AUTH_KEY")?.trim();
    const templateId = Deno.env.get("APITXT_SMS_TEMPLATE_ID")?.trim();
    if (!providerKey) return json({ error: "OTP provider is not configured." }, 503, origin);

    const body = await req.json().catch(() => null);
    if (!body || !["send", "verify", "verify_signup", "verify_password_change", "recover"].includes(body.action)) {
      return json({ error: "Use action 'send' or 'verify'." }, 400, origin);
    }

    const phone = normalizePhone(body.phone);
    const appName = String(body.app ?? "");
    const purpose = appName === "customer" ? "customer_signup"
      : appName === "partner" ? "partner_signup" : "";
    const requestId = String(body.request_id ?? "");
    if (!phone || !purpose ||
        !/^TB-(CUST|PART)-[a-zA-Z0-9-]{8,80}$/.test(requestId) ||
        (appName === "customer" && !requestId.startsWith("TB-CUST-")) ||
        (appName === "partner" && !requestId.startsWith("TB-PART-"))) {
      return json({ error: "Invalid phone, app or OTP request ID." }, 400, origin);
    }

    const supabase = adminClient();
    const featureKeys = appName === "partner" ? ["partner_app", "partner_profile_setup"] : ["customer_app"];
    const { data: appFeatures, error: appFeatureError } = await supabase.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",featureKeys);
    const appFeatureMap = Object.fromEntries((appFeatures || []).map((row:any) => [row.feature_key, row.enabled]));
    if (appFeatureError || featureKeys.some(key => appFeatureMap[key] !== true)) return json({ error: "Partner signup or this TaskBuddy app is temporarily unavailable." }, 503, origin);
    const phoneKey = await sha256(phone);
    const ip = req.headers.get("cf-connecting-ip") ??
      req.headers.get("x-real-ip") ??
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipKey = await sha256(ip + ":" + providerKey);

    if (body.action === "recover") {
      // Recover the exact active OTP challenge when SMS delivery succeeded but
      // the client lost the HTTP response. This never sends another SMS.
      const { data: challenge, error: recoveryError } = await supabase
        .from("taskbuddy_phone_otp_challenges")
        .select("id, expires_at, status, provider_status")
        .eq("phone_e164", phone)
        .eq("purpose", purpose)
        .eq("request_id", requestId)
        .eq("app_name", appName)
        .eq("status", "active")
        .eq("provider_status", "submitted")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (recoveryError) return json({ error: "Could not recover the existing OTP request." }, 503, origin);
      if (!challenge) return json({ error: "No active delivered OTP was found for this request. Please request a new OTP." }, 404, origin);
      return json({
        success: true,
        recovered: true,
        challenge_id: challenge.id,
        request_id: requestId,
        expires_in_seconds: Math.max(0, Math.floor((new Date(challenge.expires_at).getTime() - Date.now()) / 1000)),
        resend_after_seconds: 0,
      }, 200, origin);
    }

    if (body.action === "send") {
      // APITxT provides a no-DLT OTP route for eligible accounts.
      // Use an account template only when configured; otherwise omit it and
      // let APITxT apply its approved default no-DLT OTP route.
      const [phoneLimit, ipLimit] = await Promise.all([
        supabase.rpc("consume_taskbuddy_rate_limit", {
          p_scope: "otp_phone_minute", p_key_hash: phoneKey, p_limit: 3, p_window_seconds: 60,
        }),
        supabase.rpc("consume_taskbuddy_rate_limit", {
          p_scope: "otp_ip_hour", p_key_hash: ipKey, p_limit: 10, p_window_seconds: 3600,
        }),
      ]);
      if (phoneLimit.error || ipLimit.error) return json({ error: "OTP security limiter unavailable." }, 503, origin);
      if (phoneLimit.data !== true || ipLimit.data !== true) {
        return json({ error: "OTP request limit reached. Try again later." }, 429, origin);
      }

      const { data: recent, error: recentError } = await supabase
        .from("taskbuddy_phone_otp_challenges").select("created_at")
        .eq("phone_e164", phone).eq("purpose", purpose)
        .gte("created_at", new Date(Date.now() - 30_000).toISOString())
        .limit(1);
      if (recentError) return json({ error: "OTP service temporarily unavailable." }, 503, origin);
      if (recent?.length) return json({ error: "Please wait 30 seconds before requesting another OTP." }, 429, origin);

      const otp = randomOtp();
      const otpHash = await hmac(providerKey, phone + ":" + purpose + ":" + requestId + ":" + otp);
      const { data: challengeId, error: createError } = await supabase.rpc("create_taskbuddy_phone_otp_challenge", {
        p_phone: phone, p_purpose: purpose, p_request_id: requestId, p_app_name: appName,
        p_otp_hash: otpHash, p_expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
      });
      if (createError || !challengeId) return json({ error: "Could not safely create OTP challenge." }, 503, origin);

      // APITxT's published OTP example uses a JSON body, an international
      // mobile number (country code included), and an Authorization Bearer header.
      // Keep the provider auth key out of logs and allow a separately provisioned
      // API key where the APITxT workspace issues two credentials.
      const apiKey = Deno.env.get("APITXT_API_KEY")?.trim() || providerKey;
      const providerPayload: Record<string, string> = {
        authkey: providerKey, mobile: phone.slice(1), otp, channel: "sms",
      };
      if (templateId) providerPayload.template_id = templateId;
      let providerResponse: Response;
      let providerRaw = "";
      try {
        providerResponse = await fetch("https://apitxt.com/api/sendOTP", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Authorization": "Bearer " + apiKey,
          },
          body: JSON.stringify(providerPayload),
          signal: AbortSignal.timeout(12_000),
        });
        providerRaw = await providerResponse.text();
      } catch (error) {
        const failure = await supabase.rpc("set_taskbuddy_phone_otp_delivery", {
          p_challenge_id: challengeId, p_delivered: false, p_provider_request_id: null,
        });
        console.error("APITxT OTP transport failure", {
          error_name: error instanceof Error ? error.name : "unknown",
          delivery_rpc_error: failure.error?.code ?? null,
          delivery_activated: failure.data === true,
        });
        return json({ error: "OTP provider could not be reached. Request a new code later." }, 502, origin);
      }
      let providerBody: Record<string, any> = {};
      try {
        const parsed = JSON.parse(providerRaw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) providerBody = parsed;
      } catch {
        // A non-JSON provider response is recorded below as an unconfirmed send.
      }
      const providerStatus = String(providerBody.status ?? "").trim().toLowerCase();
      const providerMessage = String(providerBody.message ?? "").trim().slice(0, 160);
      const accepted = providerResponse.ok && providerStatus === "success" && !providerBody.error;
      const providerRequestId = String(
        providerBody.data?.request_id ?? providerBody.request_id ?? providerBody.requestId ?? ""
      ).slice(0, 120);
      const { data: activated, error: deliveryError } = await supabase.rpc("set_taskbuddy_phone_otp_delivery", {
        p_challenge_id: challengeId, p_delivered: accepted, p_provider_request_id: providerRequestId || null,
      });
      console.info("APITxT OTP provider result", {
        http_status: providerResponse.status,
        provider_status: providerStatus || "missing",
        provider_message: providerMessage || "missing",
        provider_request_id_present: !!providerRequestId,
        response_is_json: Object.keys(providerBody).length > 0,
        delivery_rpc_error: deliveryError?.code ?? null,
        delivery_activated: activated === true,
        accepted,
      });
      if (deliveryError || activated !== true || !accepted) {
        return json({ error: "OTP provider did not confirm delivery. Request a new code." }, 502, origin);
      }
      return json({ success: true, challenge_id: challengeId, request_id: requestId,
        expires_in_seconds: 300, resend_after_seconds: 30 }, 200, origin);
    }

    const verifyLimit = await supabase.rpc("consume_taskbuddy_rate_limit", {
      p_scope: "otp_verify_phone_10m", p_key_hash: phoneKey, p_limit: 10, p_window_seconds: 600,
    });
    if (verifyLimit.error) return json({ error: "OTP security limiter unavailable." }, 503, origin);
    if (verifyLimit.data !== true) return json({ error: "Verification limit reached. Request a new OTP later." }, 429, origin);

    const challengeId = String(body.challenge_id ?? "");
    const otp = String(body.otp ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(challengeId) || !/^\d{6}$/.test(otp)) {
      return json({ error: "Enter the 6-digit OTP for this request." }, 400, origin);
    }
    const candidateHash = await hmac(providerKey, phone + ":" + purpose + ":" + requestId + ":" + otp);
    const { data: result, error: verifyError } = await supabase.rpc("verify_taskbuddy_phone_otp_challenge", {
      p_challenge_id: challengeId, p_phone: phone, p_purpose: purpose,
      p_request_id: requestId, p_app_name: appName, p_candidate_hash: candidateHash,
    });
    if (verifyError) return json({ error: "OTP verification service is temporarily unavailable." }, 503, origin);

    if (result === "verified" || result === "already_used") {
      // Safe recovery when OTP was consumed but session delivery failed.
      // Re-check exact challenge binding and OTP hash before issuing a session.
      if (result === "already_used") {
        const { data: prior, error: priorError } = await supabase
          .from("taskbuddy_phone_otp_challenges")
          .select("otp_hash, verified_at, expires_at, status, phone_e164, purpose, request_id, app_name")
          .eq("id", challengeId)
          .maybeSingle();
        if (priorError || !prior || prior.status !== "consumed" || !prior.verified_at ||
            new Date(prior.expires_at).getTime() <= Date.now() ||
            prior.phone_e164 !== phone || prior.purpose !== purpose ||
            prior.request_id !== requestId || prior.app_name !== appName ||
            prior.otp_hash !== candidateHash) {
          return json({ error: "OTP verification could not be confirmed. Request a new OTP and try again." }, 400, origin);
        }
      }
      if (body.action === "verify_signup" || body.action === "verify") {
        // Signup OTP proves phone ownership only. Do not create or modify auth.users
        // until the user submits every required profile field and password.
        return json({ success: true, verified: true, app: appName, challenge_id: challengeId, request_id: requestId }, 200, origin);
      }
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
      if (!anonKey) return json({ error: "Secure sign-in is temporarily unavailable." }, 503, origin);
      const { data: existingRows, error: lookupError } = await supabase.rpc("taskbuddy_lookup_auth_user_by_phone", { p_phone: phone });
      if (lookupError) return json({ error: "Account verification is temporarily unavailable." }, 503, origin);
      const existing = Array.isArray(existingRows) ? existingRows[0] : null;
      const role = appName;
      const passwordBytes = new Uint8Array(24);
      crypto.getRandomValues(passwordBytes);
      const temporaryPassword = "TbOtp-" + [...passwordBytes].map((b) => b.toString(16).padStart(2, "0")).join("") + "!a9";
      let userId: string;
      if (existing) {
        const existingRole = String(existing.app_metadata?.taskbuddy_role ?? "");
        const priorRoles = Array.isArray(existing.app_metadata?.taskbuddy_roles)
          ? existing.app_metadata.taskbuddy_roles.filter((value: unknown): value is string => typeof value === "string")
          : (existingRole ? [existingRole] : []);
        const nextRoles = Array.from(new Set([...priorRoles, role]));
        // The phone has just passed an app-bound OTP challenge. Preserve every
        // previously provisioned app role and add only the app verified by this OTP.
        const { data: updated, error: updateError } = await supabase.auth.admin.updateUserById(existing.user_id, {
          password: temporaryPassword,
          phone_confirm: true,
          app_metadata: {
            ...(existing.app_metadata || {}),
            taskbuddy_role: existingRole || role,
            taskbuddy_roles: nextRoles,
            taskbuddy_otp_verified: true,
            taskbuddy_otp_app: appName,
          },
          user_metadata: { ...(existing.user_metadata || {}), taskbuddy_app: appName, taskbuddy_otp_request_id: requestId },
        });
        if (updateError || !updated.user) {
          console.error("OTP account activation failed", updateError?.message ?? "unknown");
          return json({ error: "Your verified account could not be activated. Please retry." }, 503, origin);
        }
        userId = updated.user.id;
      } else {
        const { data: created, error: createUserError } = await supabase.auth.admin.createUser({
          phone, password: temporaryPassword, phone_confirm: true,
          app_metadata: { taskbuddy_role: role, taskbuddy_roles: [role], taskbuddy_otp_verified: true, taskbuddy_otp_app: appName },
          user_metadata: { ...(existing.user_metadata || {}), taskbuddy_app: appName, taskbuddy_otp_request_id: requestId },
        });
        if (createUserError || !created.user) {
          console.error("OTP account creation failed", createUserError?.message ?? "unknown");
          return json({ error: "This mobile number could not be registered. Sign in with your email and password or contact support." }, 409, origin);
        }
        userId = created.user.id;
      }
      const loginClient = createClient(Deno.env.get("SUPABASE_URL")!, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: login, error: loginError } = await loginClient.auth.signInWithPassword({ phone, password: temporaryPassword });
      if (loginError || !login.session || login.user?.id !== userId) {
        console.error("OTP session issue", loginError?.message ?? "session_missing");
        return json({ error: "Mobile verified, but secure sign-in could not finish. Please retry mobile verification or contact support." }, 503, origin);
      }
      return json({ success: true, verified: true, app: appName, session: {
        access_token: login.session.access_token,
        refresh_token: login.session.refresh_token,
        expires_in: login.session.expires_in,
        token_type: login.session.token_type,
      } }, 200, origin);
    }
    if (result === "wrong_code") {
      // A typo must not consume or invalidate the active challenge. Return a
      // normal verification result (HTTP 200) so clients can safely retry.
      const { data: challenge } = await supabase
        .from("taskbuddy_phone_otp_challenges")
        .select("attempts")
        .eq("id", challengeId)
        .maybeSingle();
      const attemptsRemaining = Math.max(0, 5 - Number(challenge?.attempts ?? 1));
      return json({
        success: false,
        code: "wrong_code",
        attempts_remaining: attemptsRemaining,
        error: "Incorrect OTP. The current OTP is still active.",
      }, 200, origin);
    }
    const messages: Record<string, string> = {
      not_found: "This OTP belongs to a different mobile number, app or request.",
      already_used: "This OTP has already been used. Request a new OTP.",
      not_active: "This OTP is no longer valid. Request a new OTP.",
      expired: "OTP expired. Request a new one.",
      locked: "Too many incorrect attempts. Request a new OTP later.",
    };
    const status = result === "locked" ? 429 : result === "expired" ? 410 : result === "not_found" ? 404 : 400;
    return json({ error: messages[String(result)] ?? "OTP verification failed." }, status, origin);
  } catch (error) {
    console.error("OTP service error", error instanceof Error ? error.name : "unknown_error");
    return json({ error: "OTP service temporarily unavailable." }, 500, origin);
  }
});
