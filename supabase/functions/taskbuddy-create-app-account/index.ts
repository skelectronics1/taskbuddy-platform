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

  let createdUserId: string | null = null;
  let createdProfileTable: string | null = null;
  let createdInThisRequest = false;
  try {
    const body = await req.json().catch(() => null);
    if (!body || !["customer", "partner"].includes(String(body.app))) {
      return json({ error: "Invalid TaskBuddy app." }, 400, origin);
    }
    const app = String(body.app);
    const phone = normalizePhone(body.phone);
    const requestId = String(body.request_id ?? "");
    const challengeId = String(body.challenge_id ?? "");
    const email = String(body.email ?? "").trim().toLowerCase();
    let password = String(body.password ?? "");
    if (app === "customer" && (!password || password.length > 128)) {
      return json({ error: "Enter a valid password (maximum 128 characters)." }, 400, origin);
    }
    // Keep the existing Partner OTP-only signup behavior unchanged in this Customer section.
    if (app === "partner" && !password) {
      const passwordBytes = new Uint8Array(24);
      crypto.getRandomValues(passwordBytes);
      password = "TbOtp-" + [...passwordBytes].map((b) => b.toString(16).padStart(2, "0")).join("") + "!a9";
    }
    const dob = String(body.date_of_birth ?? "");
    if (!phone || !/^TB-(CUST|PART)-[a-zA-Z0-9-]{8,80}$/.test(requestId) ||
        (app === "customer" && !requestId.startsWith("TB-CUST-")) ||
        (app === "partner" && !requestId.startsWith("TB-PART-")) ||
        !/^[0-9a-f-]{36}$/i.test(challengeId)) {
      return json({ error: "Mobile verification details are invalid. Please verify your mobile again." }, 400, origin);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return json({ error: "Enter a valid email address." }, 400, origin);
    }
    const date = new Date(dob + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== dob || date.getTime() >= Date.now()) {
      return json({ error: "Enter a valid date of birth." }, 400, origin);
    }

    let profile: Record<string, unknown>;
    let metadata: Record<string, unknown>;
    if (app === "customer") {
      const first = String(body.first_name ?? "").trim();
      const last = String(body.last_name ?? "").trim();
      const gender = String(body.gender ?? "");
      if (!first || !last || first.length > 80 || last.length > 80) {
        return json({ error: "Enter your first name and last name." }, 400, origin);
      }
      if (!["male", "female", "other", "prefer_not_to_say"].includes(gender)) {
        return json({ error: "Select your gender to continue." }, 400, origin);
      }
      profile = { first_name: first, last_name: last, date_of_birth: dob, gender };
      metadata = { first_name: first, last_name: last, date_of_birth: dob, gender, taskbuddy_app: app };
    } else {
      const name = String(body.display_name ?? "").trim();
      const city = String(body.city ?? "").trim();
      const state = String(body.state ?? "").trim();
      const vehicle = String(body.vehicle_type ?? "none");
      if (!name || name.length > 120 || !city || city.length > 100 || !state || state.length > 100) {
        return json({ error: "Enter your full name, city and state." }, 400, origin);
      }
      if (!["none", "cycle", "two_wheeler"].includes(vehicle)) {
        return json({ error: "Select a valid vehicle option." }, 400, origin);
      }
      profile = {
        display_name: name, date_of_birth: dob, city, state, vehicle_type: vehicle,
        pet_care_opt_in: body.pet_care_opt_in === true,
        onboarding_status: "draft", availability_status: "offline",
      };
      metadata = { display_name: name, date_of_birth: dob, city, state, taskbuddy_app: app };
    }

    const supabase = adminClient();
    const featureKeys = app === "partner" ? ["partner_app", "partner_profile_setup"] : ["customer_app"];
    const { data: flags, error: flagError } = await supabase.from("taskbuddy_feature_controls")
      .select("feature_key,enabled").in("feature_key", featureKeys);
    const flagMap = Object.fromEntries((flags || []).map((row: any) => [row.feature_key, row.enabled]));
    if (flagError || featureKeys.some(key => flagMap[key] !== true)) {
      return json({ error: "This TaskBuddy signup is temporarily unavailable." }, 503, origin);
    }

    const { data: verifiedChallenge, error: challengeError } = await supabase
      .from("taskbuddy_phone_otp_challenges")
      .select("id,phone_e164,purpose,request_id,app_name,status,verified_at,expires_at,consumed_at,invalidated_at")
      .eq("id", challengeId).maybeSingle();
    const verifiedAt = verifiedChallenge?.verified_at ? new Date(verifiedChallenge.verified_at).getTime() : 0;
    if (challengeError || !verifiedChallenge || verifiedChallenge.phone_e164 !== phone ||
        verifiedChallenge.purpose !== app + "_signup" || verifiedChallenge.request_id !== requestId ||
        verifiedChallenge.app_name !== app || verifiedChallenge.status !== "consumed" ||
        !verifiedChallenge.consumed_at || verifiedChallenge.invalidated_at ||
        !verifiedChallenge.expires_at || new Date(verifiedChallenge.expires_at).getTime() <= Date.now() ||
        !verifiedAt || verifiedAt < Date.now() - 30 * 60_000) {
      return json({ error: "Mobile OTP verification has expired. Please request and verify a new OTP." }, 400, origin);
    }

    const { data: existingRows, error: lookupError } = await supabase.rpc("taskbuddy_lookup_auth_user_by_phone", { p_phone: phone });
    if (lookupError) return json({ error: "Could not safely validate this mobile number." }, 503, origin);
    const existing = Array.isArray(existingRows) ? existingRows[0] : null;
    let userId: string;
    if (existing) {
      const { data: existingUser, error: existingUserError } = await supabase.auth.admin.getUserById(existing.user_id);
      if (existingUserError || !existingUser.user ||
          existingUser.user.user_metadata?.taskbuddy_otp_request_id !== requestId ||
          existingUser.user.user_metadata?.taskbuddy_app !== app ||
          String(existingUser.user.email ?? "").toLowerCase() !== email) {
        return json({ error: "This mobile number is already registered. Please sign in instead." }, 409, origin);
      }
      const { error: retryPasswordError } = await supabase.auth.admin.updateUserById(existing.user_id, {
        password,
        phone_confirm: true,
      });
      if (retryPasswordError) return json({ error: "Your signup could not be resumed securely. Request a fresh OTP and try again." }, 503, origin);
      userId = existing.user_id;
    } else {
      const { data: created, error: createError } = await supabase.auth.admin.createUser({
        phone, email, password, phone_confirm: true, email_confirm: false,
        app_metadata: {
          taskbuddy_role: app, taskbuddy_roles: [app],
          taskbuddy_otp_verified: true, taskbuddy_otp_app: app,
        },
        user_metadata: { ...metadata, taskbuddy_app: app, taskbuddy_otp_request_id: requestId },
      });
      if (createError || !created.user) {
        console.error("Complete signup Auth creation failed", createError?.message ?? "unknown");
        return json({ error: "Account could not be created. Check whether this email or mobile is already registered." }, 409, origin);
      }
      userId = created.user.id;
      createdUserId = userId;
      createdInThisRequest = true;
    }

    const table = app === "customer" ? "customer_profiles" : "partner_profiles";
    const { data: existingProfile, error: profileReadError } = await supabase.from(table)
      .select("user_id").eq("user_id", userId).maybeSingle();
    if (profileReadError) throw profileReadError;
    if (existing && !existingProfile) { createdUserId = userId; createdInThisRequest = true; }
    if (!existingProfile) {
      const { error: profileInsertError } = await supabase.from(table).insert({ user_id: userId, ...profile });
      if (profileInsertError) throw profileInsertError;
      if (createdInThisRequest) createdProfileTable = table;
    }
    const { data: challengeCompleted, error: challengeCompleteError } = await supabase.from("taskbuddy_phone_otp_challenges")
      .update({ invalidated_at: new Date().toISOString() })
      .eq("id", challengeId).eq("status", "consumed").is("invalidated_at", null)
      .select("id").maybeSingle();
    if (challengeCompleteError || !challengeCompleted) {
      throw new Error("Mobile verification has already been used. Please sign in or verify again.");
    }

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    if (!anonKey || !supabaseUrl) throw new Error("Secure sign-in is unavailable.");
    const loginClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: login, error: loginError } = await loginClient.auth.signInWithPassword({ phone, password });
    if (loginError || !login.session || login.user?.id !== userId) {
      throw new Error("Account was created, but secure sign-in could not finish. Please retry with a fresh mobile OTP.");
    }
    return json({ success: true, created: createdInThisRequest, email_verification: "pending", session: {
      access_token: login.session.access_token, refresh_token: login.session.refresh_token,
      expires_in: login.session.expires_in, token_type: login.session.token_type,
    } }, 200, origin);
  } catch (error) {
    if (createdUserId) {
      try {
        const cleanup = adminClient();
        if (createdProfileTable) await cleanup.from(createdProfileTable).delete().eq("user_id", createdUserId);
        await cleanup.auth.admin.deleteUser(createdUserId);
      } catch (cleanupError) {
        console.error("Signup rollback failed", cleanupError instanceof Error ? cleanupError.name : "unknown");
      }
    }
    console.error("Complete signup failed", error instanceof Error ? error.message : "unknown_error");
    return json({ error: error instanceof Error ? error.message : "Account could not be created. Please try again." }, 500, origin);
  }
});
