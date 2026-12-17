import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://taskbuddy-customer.pages.dev",
  "https://taskbuddy-partner.pages.dev",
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
    const providerAuthKey = Deno.env.get("APITXT_AUTH_KEY")?.trim();
    const providerApiKey = Deno.env.get("APITXT_API_KEY")?.trim();
    const templateId = Deno.env.get("APITXT_SMS_TEMPLATE_ID")?.trim();
    const body = await req.json().catch(() => null);
    if (!body || !["send", "send_login", "verify", "verify_signup", "login", "recover", "send_mobile_change_old", "send_mobile_change_new", "verify_mobile_change"].includes(body.action)) {
      return json({ error: "Unsupported OTP action. Use the approved signup or login OTP flow." }, 400, origin);
    }

    const phone = normalizePhone(body.phone);
    const stagingProject = (Deno.env.get("SUPABASE_URL") ?? "").includes("ikiwbynlobyyquiwwymp");
    const stagingTestPhones = new Set(["+919999999999", "+918888888888"]);
    const stagingTestMode = stagingProject && String(body.app ?? "") === "customer" && !!phone && stagingTestPhones.has(phone);
    let hmacKey = providerAuthKey ?? "";
    if (stagingTestMode) {
      let serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
      const secretsRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
      if (!serviceKey && secretsRaw) {
        try { serviceKey = JSON.parse(secretsRaw).default; } catch { /* fail closed */ }
      }
      hmacKey = serviceKey ?? "";
    }
    if (!hmacKey || (!stagingTestMode && !providerApiKey)) return json({ error: stagingTestMode ? "Staging OTP test mode is not configured." : "OTP provider credentials are not configured." }, 503, origin);
    const appName = String(body.app ?? "");
    const loginFlow = body.action === "send_login" || body.action === "login" || (body.action === "recover" && body.flow === "login");
    const mobileChangeStage = body.action === "send_mobile_change_old" ? "old"
      : body.action === "send_mobile_change_new" ? "new"
      : body.action === "verify_mobile_change" ? String(body.stage ?? "") : "";
    const mobileChangeFlow = !!mobileChangeStage;
    if (body.action === "verify_mobile_change" && !["old", "new"].includes(mobileChangeStage)) {
      return json({ error: "Select the old-number or new-number verification stage." }, 400, origin);
    }
    const purpose = appName === "customer" && mobileChangeFlow ? "customer_mobile_change_" + mobileChangeStage
      : appName === "customer" ? (loginFlow ? "customer_login" : "customer_signup")
      : appName === "partner" ? (loginFlow ? "partner_login" : "partner_signup") : "";
    const requestId = String(body.request_id ?? "");
    if (!phone || !purpose ||
        !/^TB-(CUST|PART)-[a-zA-Z0-9-]{8,80}$/.test(requestId) ||
        (appName === "customer" && !requestId.startsWith("TB-CUST-")) ||
        (appName === "partner" && !requestId.startsWith("TB-PART-"))) {
      return json({ error: "Invalid phone, app or OTP request ID." }, 400, origin);
    }

    const supabase = adminClient();
    if (mobileChangeFlow) {
      if (appName !== "customer" || !["old", "new"].includes(mobileChangeStage)) {
        return json({ error: "Invalid Customer mobile-change stage." }, 400, origin);
      }
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
      const url = Deno.env.get("SUPABASE_URL");
      const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
      if (!anonKey || !url || !bearer) return json({ error: "Sign in again before changing your mobile number." }, 401, origin);
      const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data: authData, error: authError } = await authClient.auth.getUser(bearer);
      const signedInUser = authData?.user;
      const roles = Array.isArray(signedInUser?.app_metadata?.taskbuddy_roles)
        ? signedInUser.app_metadata.taskbuddy_roles
        : [signedInUser?.app_metadata?.taskbuddy_role];
      if (authError || !signedInUser || !roles.includes("customer")) {
        return json({ error: "A valid signed-in Customer session is required." }, 401, origin);
      }
      const currentPhone = normalizePhone(signedInUser.phone);
      if (!currentPhone) return json({ error: "Your current verified mobile number could not be read." }, 409, origin);
      if (mobileChangeStage === "old" && phone !== currentPhone) {
        return json({ error: "The old-number OTP must be sent to your currently registered mobile number." }, 400, origin);
      }
      if (mobileChangeStage === "new") {
        if (phone === currentPhone) return json({ error: "Enter a new mobile number different from your current number." }, 400, origin);
        const { data: existingRows, error: lookupError } = await supabase.rpc("taskbuddy_lookup_auth_user_by_phone", { p_phone: phone });
        if (lookupError) return json({ error: "Could not safely check the new mobile number." }, 503, origin);
        const existing = Array.isArray(existingRows) ? existingRows[0] : null;
        if (existing && existing.user_id !== signedInUser.id) return json({ error: "This mobile number is already registered." }, 409, origin);
      }
    }
    const featureKeys = appName === "partner" ? ["partner_app", "partner_profile_setup"] : ["customer_app"];
    const { data: appFeatures, error: appFeatureError } = await supabase.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",featureKeys);
    const appFeatureMap = Object.fromEntries((appFeatures || []).map((row:any) => [row.feature_key, row.enabled]));
    if (appFeatureError || featureKeys.some(key => appFeatureMap[key] !== true)) return json({ error: "Partner signup or this TaskBuddy app is temporarily unavailable." }, 503, origin);
    const phoneKey = await sha256(phone);
    const ip = req.headers.get("cf-connecting-ip") ??
      req.headers.get("x-real-ip") ??
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipKey = await sha256(ip + ":" + hmacKey);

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

    if (body.action === "send" || body.action === "send_login" || body.action === "send_mobile_change_old" || body.action === "send_mobile_change_new") {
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

      const otp = stagingTestMode ? "246810" : randomOtp();
      const otpHash = await hmac(hmacKey, phone + ":" + purpose + ":" + requestId + ":" + otp);
      const { data: challengeId, error: createError } = await supabase.rpc("create_taskbuddy_phone_otp_challenge", {
        p_phone: phone, p_purpose: purpose, p_request_id: requestId, p_app_name: appName,
        p_otp_hash: otpHash, p_expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
      });
      if (createError || !challengeId) return json({ error: "Could not safely create OTP challenge." }, 503, origin);

      if (stagingTestMode) {
        const { data: activated, error: deliveryError } = await supabase.rpc("set_taskbuddy_phone_otp_delivery", {
          p_challenge_id: challengeId, p_delivered: true, p_provider_request_id: "staging-test",
        });
        if (deliveryError || activated !== true) return json({ error: "Could not activate the staging OTP test challenge." }, 503, origin);
        return json({ success: true, test_mode: true, debug_otp: otp, challenge_id: challengeId,
          request_id: requestId, expires_in_seconds: 300, resend_after_seconds: 0 }, 200, origin);
      }

      // APITxT published /api/sendOTP example: JSON payload + Bearer API key.
      // Never log OTP, destination phone, or provider credentials.
      const providerPayload: Record<string, string> = {
        authkey: providerAuthKey ?? "",
        mobile: phone.slice(1),
        otp,
        channel: "sms",
      };
      if (templateId) providerPayload.template_id = templateId;
      let providerResponse: Response;
      try {
        providerResponse = await fetch("https://apitxt.com/api/sendOTP", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${providerApiKey ?? ""}`,
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          body: JSON.stringify(providerPayload),
          signal: AbortSignal.timeout(12_000),
        });
      } catch (providerError) {
        console.error("APITxT OTP transport failure", {
          error_name: providerError instanceof Error ? providerError.name : "unknown_error",
        });
        await supabase.rpc("set_taskbuddy_phone_otp_delivery", {
          p_challenge_id: challengeId, p_delivered: false, p_provider_request_id: null,
        });
        return json({ error: "OTP provider could not be reached. Request a new code later." }, 502, origin);
      }

      const responseText = await providerResponse.text();
      let providerBody: Record<string, unknown> = {};
      try {
        const parsedBody = JSON.parse(responseText);
        if (parsedBody && typeof parsedBody === "object" && !Array.isArray(parsedBody)) {
          providerBody = parsedBody as Record<string, unknown>;
        }
      } catch {
        // Do not log response text; it may contain personal data.
      }
      const providerStatus = String(providerBody.status ?? "").trim().toLowerCase();
      const accepted = providerResponse.ok && providerStatus === "success" && !providerBody.error;
      const data = providerBody.data && typeof providerBody.data === "object"
        ? providerBody.data as Record<string, unknown> : {};
      const providerRequestId = String(
        data.request_id ?? providerBody.request_id ?? providerBody.requestId ?? ""
      ).slice(0, 120);
      if (!accepted) {
        console.error("APITxT OTP rejected", {
          http_status: providerResponse.status,
          provider_status: providerStatus || "missing",
          has_request_id: Boolean(providerRequestId),
          response_content_type: providerResponse.headers.get("content-type") ?? "unknown",
        });
      }
      const { data: activated, error: deliveryError } = await supabase.rpc("set_taskbuddy_phone_otp_delivery", {
        p_challenge_id: challengeId, p_delivered: accepted, p_provider_request_id: providerRequestId || null,
      });
      if (deliveryError || activated !== true || !accepted) {
        if (deliveryError) console.error("OTP challenge delivery-state update failed", {
          code: deliveryError.code ?? "unknown",
        });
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
    const candidateHash = await hmac(hmacKey, phone + ":" + purpose + ":" + requestId + ":" + otp);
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
      if (body.action === "verify_signup" || body.action === "verify" || body.action === "verify_mobile_change") {
        // Signup/mobile-change OTP proves phone ownership only. Account/profile mutation
        // is performed by the separate authenticated completion endpoint.
        return json({ success: true, verified: true, app: appName, challenge_id: challengeId, request_id: requestId }, 200, origin);
      }
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
      if (!anonKey) return json({ error: "Secure sign-in is temporarily unavailable." }, 503, origin);
      const { data: existingRows, error: lookupError } = await supabase.rpc("taskbuddy_lookup_auth_user_by_phone", { p_phone: phone });
      if (lookupError) return json({ error: "Account verification is temporarily unavailable." }, 503, origin);
      const existing = Array.isArray(existingRows) ? existingRows[0] : null;
      if (body.action === "login") {
        if (!existing) return json({ error: "No TaskBuddy account exists for this mobile number. Please sign up first." }, 404, origin);
        const existingRole = String(existing.app_metadata?.taskbuddy_role ?? "");
        const priorRoles = Array.isArray(existing.app_metadata?.taskbuddy_roles)
          ? existing.app_metadata.taskbuddy_roles.filter((value: unknown): value is string => typeof value === "string")
          : (existingRole ? [existingRole] : []);
        if (existingRole !== appName && !priorRoles.includes(appName)) {
          return json({ error: "This mobile number is not registered for the requested TaskBuddy app." }, 403, origin);
        }
        const { data: existingAuth, error: existingAuthError } = await supabase.auth.admin.getUserById(existing.user_id);
        if (existingAuthError || !existingAuth.user || normalizePhone(existingAuth.user.phone) !== phone) {
          return json({ error: "Your registered account could not be verified. Contact TaskBuddy support." }, 403, origin);
        }
        const profileTable = appName === "customer" ? "customer_profiles" : "partner_profiles";
        const { data: profile, error: profileError } = await supabase.from(profileTable)
          .select("user_id").eq("user_id", existing.user_id).maybeSingle();
        if (profileError) return json({ error: "Your account profile could not be verified. Please retry." }, 503, origin);
        if (!profile) return json({ error: "Your TaskBuddy profile is incomplete. Contact support to restore it." }, 409, origin);

        const passwordBytes = new Uint8Array(24);
        crypto.getRandomValues(passwordBytes);
        const temporaryPassword = "TbOtp-" + [...passwordBytes].map((b) => b.toString(16).padStart(2, "0")).join("") + "!a9";
        const { error: updateError } = await supabase.auth.admin.updateUserById(existing.user_id, {
          password: temporaryPassword,
          phone_confirm: true,
          user_metadata: { ...(existingAuth.user.user_metadata || {}), taskbuddy_app: appName, taskbuddy_otp_request_id: requestId },
        });
        if (updateError) {
          console.error("OTP login session preparation failed", updateError.message);
          return json({ error: "Mobile verified, but secure sign-in could not finish. Please retry." }, 503, origin);
        }
        const loginClient = createClient(Deno.env.get("SUPABASE_URL")!, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: login, error: loginError } = await loginClient.auth.signInWithPassword({ phone, password: temporaryPassword });
        if (loginError || !login.session || login.user?.id !== existing.user_id) {
          console.error("OTP login session issue", loginError?.message ?? "session_missing");
          return json({ error: "Mobile verified, but secure sign-in could not finish. Please retry." }, 503, origin);
        }
        return json({ success: true, verified: true, app: appName, session: {
          access_token: login.session.access_token,
          refresh_token: login.session.refresh_token,
          expires_in: login.session.expires_in,
          token_type: login.session.token_type,
        } }, 200, origin);
      }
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
          return json({ error: "This mobile number could not be registered. Sign in using your registered mobile number and OTP, or contact support." }, 409, origin);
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
