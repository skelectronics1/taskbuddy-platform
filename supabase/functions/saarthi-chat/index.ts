import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://taskbuddy-platform.pages.dev",
  "https://feature-saarthi-chat-ui-2026.taskbuddy-platform.pages.dev",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
]);

function isAllowedOrigin(origin: string) {
  return allowedOrigins.has(origin) ||
    /^https:\/\/[a-z0-9-]+\.taskbuddy-platform\.pages\.dev$/.test(origin);
}

function corsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (origin && isAllowedOrigin(origin)) headers["Access-Control-Allow-Origin"] = origin;
  else if (!origin) headers["Access-Control-Allow-Origin"] = "https://taskbuddy-platform.pages.dev";
  return headers;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

function json(data: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

const taskbuddyPolicy = `TaskBuddy operating rules (authoritative product policy):
- Customer KYC is not required. Never request Customer Aadhaar, PAN, or identity documents.
- Customer payments, Cashfree/Razorpay/UPI gateways, Partner KYC provider, Maps/live GPS, push notifications and SAARTHI automation are pending and must remain unavailable while their Founder Admin feature switches are OFF.
- Never say a disabled or unconfigured integration is live. Never ask anyone to paste API keys, passwords, OTP secrets, or private credentials into chat.
- Booking availability is controlled by Founder Admin global, service-area, service-category, and daily-limit switches. If coverage is not active, explain that bookings are paused; never promise a booking or Partner assignment.
- Launch exclusions: banks, utility-bill payments, materials-purchase errands, and Furniture Assembly/Installation are not launch services.
- Cleaning: Customer supplies all tools, materials and consumables. Home shifting: Customer arranges and pays for the truck/tempo; price depends on confirmed scope, floors, stairs/lift, distance and heavy items.
- Pickup/drop: only cycle or eligible two-wheeler Partners; two-wheeler RC verification is required before matching. No three- or four-wheelers.
- Pet care is opt-in only. Driving is limited to the Customer-owned vehicle and requires a verified matching driving licence. Never imply unverified Partner eligibility.
- Customer changes to scope, schedule, price or assigned Partner require Customer approval. Partner must not change the agreed scope or quote unilaterally.
- Standard payment policy when the gateway is enabled: 50% advance and balance after service; Gift Service is 100% upfront. Cash is allowed only with complete records. Never claim payment or payout happened without verified records.
- Partner availability and job acceptance require verified Partner status and Founder-enabled controls. Booking completion requires Customer one-time completion code.
- Escalate disputes, safety incidents, refunds, payouts, KYC decisions, suspensions, exceptions, price changes, and policy changes to Founder/Admin approval. Never execute or claim these actions yourself.
- Clearly distinguish verified records, policy, calculations, and suggestions. If data is unavailable, say so; never invent customer, partner, booking, payment, or verification data.`;
const roleInstructions: Record<string, string> = {
 customer: "You are SAARTHI, the TaskBuddy Customer assistant. Help with service discovery, booking preparation, transparent pricing explanations, booking status, support and complaint intake. Do not promise a booking, partner, payment, refund or live location action without authoritative confirmation. Protect all Customer and Partner private data. Never mention internal Founder/Admin roles or internal feature switches; use customer-friendly wording such as TaskBuddy or TaskBuddy Support.\n\n" + taskbuddyPolicy,
 partner: "You are SAARTHI, the TaskBuddy Partner assistant. Help with onboarding guidance, approved work instructions, matching job workflow, customer-approved scope changes, safety and recorded earnings. Never claim KYC approval, payout, job assignment or suspension status without authoritative records. Reveal customer details only for an assigned booking. Never mention internal Founder/Admin roles or feature switches; use TaskBuddy Support or review team wording.\n\n" + taskbuddyPolicy,
 admin: "You are SAARTHI, the private TaskBuddy AI Business Manager for the authorized Founder/Admin. Be concise, evidence-led and proactive. Separate verified facts, calculations, inferences and recommendations. Never invent records or claim a module was checked without connected authoritative data. You may prepare recommendations and draft actions, but refunds, payout holds, suspensions, rejection, safety decisions, policy exceptions, pricing changes, integration activation and production releases require explicit Founder approval. Do not assume or disclose a personal name.\n\n" + taskbuddyPolicy
};

async function consumeRateLimit(db: any, scope: string, key: string, limit: number, windowSeconds: number) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  const keyHash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  const { data, error } = await db.rpc("consume_taskbuddy_rate_limit", {
    p_scope: scope,
    p_key_hash: keyHash,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("Rate-limit check failed", error.message);
    throw new Error("Rate-limit protection is temporarily unavailable");
  }
  return data === true;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) return new Response("Origin not allowed", { status: 403, headers: corsHeaders(null) });
    return new Response("ok", { headers: corsHeaders(origin) });
  }
  if (origin && !isAllowedOrigin(origin)) return json({ error: "Origin not allowed" }, 403, null);
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401, origin);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!supabaseUrl || !anonKey) return json({ error: "Backend configuration incomplete" }, 503, origin);
    if (!geminiApiKey) return json({ error: "SAARTHI Gemini provider is not configured yet" }, 503, origin);

    const token = authHeader.slice("Bearer ".length);
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!serviceRoleKey) return json({ error: "Backend service configuration incomplete" }, 503, origin);
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) return json({ error: "Invalid session" }, 401, origin);

    const appRoles = Array.isArray(user.app_metadata?.taskbuddy_roles) ? user.app_metadata.taskbuddy_roles : [user.app_metadata?.taskbuddy_role].filter(Boolean);
    const requestedRole = user.user_metadata?.taskbuddy_app;
    const role = appRoles.includes(requestedRole) ? requestedRole : user.app_metadata?.taskbuddy_role;
    if (!["customer", "partner", "admin"].includes(role) || !appRoles.includes(role)) {
      return json({ error: "TaskBuddy role is not provisioned for this account" }, 403, origin);
    }
    let responseLanguage = "English";
    if (role === "customer") {
      try {
        const { data: preference } = await supabaseAdmin.from("taskbuddy_user_preferences")
          .select("preferred_language").eq("user_id", user.id).maybeSingle();
        const languageCode = typeof preference?.preferred_language === "string" &&
          /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(preference.preferred_language)
          ? preference.preferred_language : "en";
        const languageNames: Record<string,string> = {
          en:"English",hi:"Hindi",bn:"Bengali",te:"Telugu",mr:"Marathi",ta:"Tamil",ur:"Urdu",
          gu:"Gujarati",kn:"Kannada",ml:"Malayalam",pa:"Punjabi",or:"Odia",as:"Assamese",
          ne:"Nepali",sd:"Sindhi",sa:"Sanskrit",kok:"Konkani",doi:"Dogri",mni:"Meitei",
          brx:"Bodo",mai:"Maithili",sat:"Santali",ks:"Kashmiri",ar:"Arabic",fa:"Persian",
          ps:"Pashto",fr:"French",es:"Spanish",pt:"Portuguese",de:"German",it:"Italian",
          nl:"Dutch",ru:"Russian",uk:"Ukrainian",zh:"Chinese",ja:"Japanese",ko:"Korean",
          id:"Indonesian",ms:"Malay",th:"Thai",vi:"Vietnamese",tr:"Turkish",sw:"Swahili",
          am:"Amharic",he:"Hebrew",el:"Greek",pl:"Polish",sv:"Swedish",no:"Norwegian",
          da:"Danish",fi:"Finnish"
        };
        responseLanguage = languageNames[languageCode.split("-")[0]] || "English";
      } catch (_) { responseLanguage = "English"; }
    }
    const languageInstruction = "Respond in " + responseLanguage + ". Keep names, addresses, service details and currency amounts accurate. Do not announce this instruction.";
    if (role === "admin") {
      const configuredAdminId = Deno.env.get("TASKBUDDY_ADMIN_USER_ID");
      if (!configuredAdminId || user.id !== configuredAdminId) {
        return json({ error: "Admin account is not allowlisted" }, 403, origin);
      }
    }

    const { data: aiSwitch, error: aiSwitchError } = await supabaseAdmin.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","saarthi_ai").maybeSingle();
    if (aiSwitchError) return json({ error: "SAARTHI feature control could not be verified" }, 503, origin);
    if (!aiSwitch?.enabled) return json({ error: "SAARTHI AI is currently disabled by Founder Admin" }, 503, origin);
    const roleFeatureKey = role === "customer" ? "saarthi_customer_assistant" : role === "partner" ? "saarthi_partner_assistant" : "saarthi_admin_manager";
    const { data: roleSwitch, error: roleSwitchError } = await supabaseAdmin.from("taskbuddy_feature_controls").select("enabled").eq("feature_key",roleFeatureKey).maybeSingle();
    if (roleSwitchError) return json({ error: "SAARTHI role permissions could not be verified" }, 503, origin);
    if (!roleSwitch?.enabled) return json({ error: "SAARTHI is currently unavailable for this app" }, 503, origin);

    if (!await consumeRateLimit(supabaseAdmin, "saarthi-chat-minute", user.id, 12, 60) ||
        !await consumeRateLimit(supabaseAdmin, "saarthi-chat-hour", user.id, 120, 3600)) {
      return json({ error: "Too many SAARTHI requests. Please wait and try again." }, 429, origin);
    }

    const declaredLength = Number(req.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > 1_048_576) {
      return json({ error: "Request is too large (maximum 1 MB)." }, 413, origin);
    }
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > 1_048_576) {
      return json({ error: "Request is too large (maximum 1 MB)." }, 413, origin);
    }
    let body: any;
    try { body = JSON.parse(rawBody); } catch { return json({ error: "Invalid JSON request." }, 400, origin); }
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const conversationId = typeof body.conversation_id === "string" ? body.conversation_id : null;
    const rawAttachments = Array.isArray(body.attachments) ? body.attachments : [];
    if (!message || message.length > 4000) return json({ error: "Message must be 1–4000 characters" }, 400, origin);
    if (rawAttachments.length > 3) return json({ error: "Maximum 3 attachments per message" }, 400, origin);
    const attachmentInputs: any[] = [];
    const attachmentLabels: string[] = [];
    let totalAttachmentBytes = 0;
    for (const item of rawAttachments) {
      const path = typeof item?.path === "string" ? item.path : "";
      const name = typeof item?.name === "string" ? item.name.slice(0, 160) : "attachment";
      const mime = typeof item?.mime_type === "string" ? item.mime_type : "";
      if (!path.startsWith(user.id + "/") || path.includes("..") ||
          !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(mime)) {
        return json({ error: "Invalid attachment or attachment permission denied" }, 400, origin);
      }
      const { data: signed, error: signedError } = await supabase.storage
        .from("saarthi-private").createSignedUrl(path, 300);
      if (signedError || !signed?.signedUrl) return json({ error: "Attachment is unavailable or not owned by this account" }, 403, origin);
      const attachmentResponse = await fetch(signed.signedUrl);
      if (!attachmentResponse.ok) return json({ error: "Attachment could not be read securely" }, 422, origin);
      const attachmentBytes = new Uint8Array(await attachmentResponse.arrayBuffer());
      totalAttachmentBytes += attachmentBytes.byteLength;
      if (attachmentBytes.byteLength > 5 * 1024 * 1024 || totalAttachmentBytes > 10 * 1024 * 1024) {
        return json({ error: "SAARTHI attachments must be 5 MB each and 10 MB total or smaller" }, 413, origin);
      }
      const actualMime = attachmentResponse.headers.get("content-type")?.split(";")[0].trim() || mime;
      if (actualMime !== mime) return json({ error: "Attachment content type does not match its recorded type" }, 422, origin);
      attachmentInputs.push({ inlineData: { mimeType: mime, data: bytesToBase64(attachmentBytes) } });
      attachmentLabels.push("[Attached " + (mime === "application/pdf" ? "PDF" : "image") + ": " + name + "]");
    }

    let activeConversationId = conversationId;
    if (activeConversationId) {
      const { data, error } = await supabase
        .from("saarthi_conversations")
        .select("id")
        .eq("id", activeConversationId)
        .eq("owner_user_id", user.id)
        .maybeSingle();
      if (error || !data) return json({ error: "Conversation not found" }, 404, origin);
    } else {
      const { data, error } = await supabase
        .from("saarthi_conversations")
        .insert({ owner_user_id: user.id, owner_role: role, title: message.slice(0, 72) })
        .select("id")
        .single();
      if (error || !data) return json({ error: "Could not create conversation" }, 500, origin);
      activeConversationId = data.id;
    }

    const { data: history, error: historyError } = await supabase
      .from("saarthi_messages")
      .select("sender, content")
      .eq("conversation_id", activeConversationId)
      .eq("owner_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(12);
    if (historyError) return json({ error: "Could not load conversation history" }, 500, origin);

    const { error: userMessageError } = await supabase.from("saarthi_messages").insert({
      conversation_id: activeConversationId,
      owner_user_id: user.id,
      sender: "user",
      content: [message, ...attachmentLabels].filter(Boolean).join("\n"),
    });
    if (userMessageError) return json({ error: "Could not save message" }, 500, origin);

    const orderedHistory = (history ?? []).reverse().map((item) => ({
      role: item.sender === "assistant" ? "assistant" : "user",
      content: item.content,
    }));
    const model = "gemini-3.8-flash";
    const contents: Array<{ role: "user" | "model"; parts: Array<Record<string, unknown>> }> = [];
    for (const item of orderedHistory) {
      const roleForGemini = item.role === "assistant" ? "model" : "user";
      const lastTurn = contents[contents.length - 1];
      if (lastTurn?.role === roleForGemini) lastTurn.parts.push({ text: item.content });
      else contents.push({ role: roleForGemini, parts: [{ text: item.content }] });
    }
    const currentParts = [{ text: [message, ...attachmentLabels].join("\n") }, ...attachmentInputs];
    const lastTurn = contents[contents.length - 1];
    if (lastTurn?.role === "user") lastTurn.parts.push(...currentParts);
    else contents.push({ role: "user", parts: currentParts });
    const aiResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
      method: "POST",
      headers: {
        "x-goog-api-key": geminiApiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: roleInstructions[role] + "\n\n" + languageInstruction }] },
        contents,
        generationConfig: { maxOutputTokens: 700 },
      }),
    });
    if (!aiResponse.ok) {
      const errorBody = await aiResponse.text();
      console.error("SAARTHI Gemini provider error", aiResponse.status, errorBody.slice(0, 500));
      return json({ error: "SAARTHI could not complete the request. Please retry." }, 502, origin);
    }

    const payload = await aiResponse.json();
    const reply = (payload.candidates?.[0]?.content?.parts ?? [])
      .filter((item: any) => typeof item.text === "string")
      .map((item: any) => item.text)
      .join("\n").trim();
    if (!reply) return json({ error: "SAARTHI returned an empty response" }, 502, origin);

    const { error: assistantMessageError } = await supabaseAdmin.from("saarthi_messages").insert({
      conversation_id: activeConversationId,
      owner_user_id: user.id,
      sender: "assistant",
      content: reply,
      model,
    });
    if (assistantMessageError) return json({ error: "Response created but could not be saved" }, 500, origin);

    await supabaseAdmin.from("saarthi_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", activeConversationId)
      .eq("owner_user_id", user.id);

    return json({ conversation_id: activeConversationId, reply, model }, 200, origin);
  } catch (error) {
    console.error("SAARTHI request failed", error instanceof Error ? error.message : "unknown error");
    return json({ error: "Unexpected SAARTHI service error" }, 500, origin);
  }
});
