const CSS = `
.tb-saarthi{position:fixed;right:18px;bottom:18px;z-index:99999;font:14px/1.45 system-ui,sans-serif;color:#17233b}
.tb-saarthi button,.tb-saarthi input{font:inherit}
.tb-saarthi-launch{border:0;border-radius:999px;padding:13px 18px;background:#10264a;color:#fff;box-shadow:0 8px 28px #071a3840;font-weight:700}
.tb-saarthi-panel{display:none;position:absolute;right:0;bottom:60px;width:min(360px,calc(100vw - 32px));height:min(520px,70vh);background:#fff;border:1px solid #d9e0eb;border-radius:18px;box-shadow:0 16px 48px #071a3830;overflow:hidden;flex-direction:column}
.tb-saarthi-panel.open{display:flex}
.tb-saarthi-head{background:#10264a;color:#fff;padding:15px 16px}
.tb-saarthi-head strong{display:block;font-size:16px}.tb-saarthi-head small{color:#d9e4f5}
.tb-saarthi-log{padding:14px;overflow:auto;flex:1;background:#f6f8fc}
.tb-saarthi-msg{white-space:pre-wrap;overflow-wrap:anywhere;max-width:90%;padding:10px 12px;border-radius:13px;margin:0 0 10px}
.tb-saarthi-msg.user{margin-left:auto;background:#e4edff}.tb-saarthi-msg.bot{background:#fff;border:1px solid #e3e8f0}
.tb-saarthi-status{font-size:12px;color:#5d6b80;padding:0 14px 8px;min-height:18px}
.tb-saarthi-form{display:flex;gap:8px;padding:12px;border-top:1px solid #e5e9f0}
.tb-saarthi-form input{min-width:0;flex:1;border:1px solid #cbd5e1;border-radius:10px;padding:11px}
.tb-saarthi-form button{border:0;border-radius:10px;padding:0 14px;background:#c69b42;color:#17233b;font-weight:700}
.tb-saarthi-form button:disabled{opacity:.55}
.tb-saarthi-tools{display:flex;gap:7px;padding:0 12px 10px}
.tb-saarthi-tools button{border:1px solid #cbd5e1;border-radius:9px;background:#fff;padding:7px 10px;color:#17233b}
.tb-saarthi-tools button:disabled{opacity:.5}
.tb-saarthi-attach{display:none}.tb-saarthi-filelist{font-size:11px;color:#526078;padding:0 14px 7px;overflow-wrap:anywhere}
`;
const esc = (v) => String(v ?? "");
const welcomeCopy = (role, name) => {
  const person = name ? " " + name + " जी" : "";
  if (role === "admin") return "नमस्ते" + person + "! 🙏 TaskBuddy के Founder Workspace में आपका स्वागत है। मैं SAARTHI हूँ, आपका AI Business Manager। आज के business operations और जरूरी updates के लिए तैयार हूँ।";
  if (role === "partner") return "नमस्ते" + person + "! 🙏 TaskBuddy Partner परिवार में आपका स्वागत है। मैं SAARTHI हूँ। आपकी bookings, काम, कमाई और सहायता में आपका साथी हूँ।";
  return "नमस्ते" + person + "! 🙏 TaskBuddy में आपका स्वागत है। मैं SAARTHI हूँ, आपका Personal Assistant। बताइए, आज आपको किस काम में मदद चाहिए?";
};
const speak = (text) => {
  if (!("speechSynthesis" in window) || !text) return;
  try { window.speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(text); utterance.lang = "hi-IN"; window.speechSynthesis.speak(utterance); } catch (_) {}
};
function hasExpectedAppRole(user, role) {
  const meta = user?.app_metadata || {};
  const roles = Array.isArray(meta.taskbuddy_roles) ? meta.taskbuddy_roles : [meta.taskbuddy_role];
  const selected = user?.user_metadata?.taskbuddy_app || meta.taskbuddy_role;
  return roles.includes(role) && selected === role;
}
export function mountSaarthi({ supabase, expectedRole, mount = document.body } = {}) {
  if (!supabase?.auth || !supabase?.functions) throw new Error("A configured Supabase client is required.");
  if (!["customer", "partner", "admin"].includes(expectedRole)) throw new Error("A fixed app role is required.");
  const root = document.createElement("section");
  root.className = "tb-saarthi";
  const style = document.createElement("style"); style.textContent = CSS; root.append(style);
  const launch = document.createElement("button"); launch.className = "tb-saarthi-launch"; launch.type = "button"; launch.textContent = "✦ SAARTHI";
  const panel = document.createElement("div"); panel.className = "tb-saarthi-panel"; panel.setAttribute("aria-label", "SAARTHI assistant");
  const head = document.createElement("header"); head.className = "tb-saarthi-head";
  const heading = document.createElement("strong"); heading.textContent = expectedRole === "admin" ? "SAARTHI · Business Manager" : "SAARTHI · TaskBuddy Assistant";
  const sub = document.createElement("small"); sub.textContent = "Role-secure assistance";
  head.append(heading, sub);
  const log = document.createElement("div"); log.className = "tb-saarthi-log"; log.setAttribute("aria-live", "polite");
  const status = document.createElement("div"); status.className = "tb-saarthi-status"; status.textContent = "Sign in to use SAARTHI.";
  const form = document.createElement("form"); form.className = "tb-saarthi-form";
  const input = document.createElement("input"); input.type = "text"; input.maxLength = 4000; input.placeholder = "Apna sawal likhein…"; input.autocomplete = "off"; input.setAttribute("aria-label", "Message SAARTHI");
  const send = document.createElement("button"); send.type = "submit"; send.textContent = "Send";
  form.append(input, send);
  const tools = document.createElement("div"); tools.className = "tb-saarthi-tools";
  const mic = document.createElement("button"); mic.type = "button"; mic.textContent = "🎙 बोलें";
  const voice = document.createElement("button"); voice.type = "button"; voice.textContent = "🔊 आवाज़";
  const attach = document.createElement("button"); attach.type = "button"; attach.textContent = "📎 Image / PDF";
  const filePicker = document.createElement("input"); filePicker.type = "file"; filePicker.multiple = true; filePicker.accept = "image/jpeg,image/png,image/webp,application/pdf"; filePicker.style.display = "none"; filePicker.setAttribute("aria-label", "Attach images or PDF files");
  const fileList = document.createElement("div"); fileList.className = "tb-saarthi-filelist";
  attach.addEventListener("click", () => filePicker.click());
  tools.append(mic, voice, attach);
  panel.append(head, log, status, tools, filePicker, fileList, form); root.append(launch, panel); mount.append(root);
  const roleFeatureKey = ({ customer: "saarthi_customer_assistant", partner: "saarthi_partner_assistant", admin: "saarthi_admin_manager" })[expectedRole];
  let aiEnabled = false;
  const refreshAiAvailability = async () => {
    try {
      const { data, error } = await supabase.from("taskbuddy_feature_controls")
        .select("feature_key,enabled").in("feature_key", ["saarthi_ai", roleFeatureKey]);
      if (error) throw error;
      const flags = Object.fromEntries((data || []).map(row => [row.feature_key, row.enabled]));
      aiEnabled = flags.saarthi_ai === true && flags[roleFeatureKey] === true;
    } catch (_) { aiEnabled = false; }
    launch.hidden = !aiEnabled;
    if (!aiEnabled) {
      panel.classList.remove("open");
      status.textContent = "SAARTHI is paused by Founder Admin. The app continues without AI.";
    } else {
      status.textContent = "SAARTHI is enabled · Role-secure assistance.";
    }
  };
  refreshAiAvailability();
  const aiControlChannel = supabase.channel("saarthi-controls-" + expectedRole)
    .on("postgres_changes", { event: "*", schema: "public", table: "taskbuddy_feature_controls" }, refreshAiAvailability)
    .subscribe();
  let conversationId = null, busy = false, lastReply = "";
  let pendingFiles = [];
  filePicker.addEventListener("change", () => {
    const picked = Array.from(filePicker.files || []);
    const valid = picked.filter(file => ["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type) && file.size > 0 && file.size <= 12 * 1024 * 1024);
    if (valid.length !== picked.length) status.textContent = "केवल JPG, PNG, WEBP या PDF (हर फ़ाइल अधिकतम 12 MB) जोड़ें।";
    const remainingSlots = Math.max(0, 3 - pendingFiles.length);
    pendingFiles = pendingFiles.concat(valid.slice(0, remainingSlots));
    fileList.textContent = pendingFiles.length ? "Attached: " + pendingFiles.map(file => file.name).join(", ") : "";
    if (valid.length > remainingSlots || picked.length > 3) status.textContent = "एक संदेश में अधिकतम 3 फ़ाइलें जोड़ सकते हैं।";
    filePicker.value = "";
  });
  const recognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!recognitionCtor) mic.disabled = true;
  mic.addEventListener("click", () => {
    if (!recognitionCtor) { status.textContent = "इस browser में voice typing उपलब्ध नहीं है।"; return; }
    const recognition = new recognitionCtor(); recognition.lang = "hi-IN"; recognition.interimResults = false;
    mic.disabled = true; status.textContent = "सुन रहा हूँ…";
    recognition.onresult = (event) => { input.value = event.results?.[0]?.[0]?.transcript || ""; status.textContent = "आपकी आवाज़ text में बदल गई।"; input.focus(); };
    recognition.onerror = () => { status.textContent = "Voice input नहीं हो पाया। दोबारा कोशिश करें।"; };
    recognition.onend = () => { mic.disabled = false; };
    try { recognition.start(); } catch (_) { mic.disabled = false; status.textContent = "Microphone शुरू नहीं हो पाया।"; }
  });
  voice.addEventListener("click", () => { if (lastReply) speak(lastReply); else status.textContent = "अभी सुनाने के लिए कोई जवाब नहीं है।"; });
  const add = (text, who) => { const item = document.createElement("div"); item.className = "tb-saarthi-msg " + who; item.textContent = esc(text); log.append(item); log.scrollTop = log.scrollHeight; };
  launch.addEventListener("click", async () => {
    if (!aiEnabled) { status.textContent = "SAARTHI is paused by Founder Admin."; return; }
    panel.classList.toggle("open");
    if (!panel.classList.contains("open")) return;
    input.focus();
    if (root.dataset.welcomed) return;
    root.dataset.welcomed = "1";
    try {
      const { data } = await supabase.auth.getUser();
      const user = data?.user;
      if (!user || !hasExpectedAppRole(user, expectedRole)) return;
      const welcomeKey = "taskbuddy_saarthi_welcome_v1:" + expectedRole + ":" + user.id;
      try { if (window.localStorage.getItem(welcomeKey)) return; window.localStorage.setItem(welcomeKey, "1"); } catch (_) {}
      const meta = user.user_metadata || {};
      let firstName = String(meta.first_name || meta.given_name || meta.full_name || meta.name || "").trim().split(/\s+/)[0];
      if (expectedRole === "customer") {
        const { data: profile } = await supabase.from("customer_profiles").select("first_name").eq("user_id", user.id).maybeSingle();
        if (profile?.first_name) firstName = String(profile.first_name).trim();
      }
      const greeting = welcomeCopy(expectedRole, firstName);
      add(greeting, "bot"); lastReply = greeting; speak(greeting);
      status.textContent = "TaskBuddy में आपका स्वागत है · SAARTHI";
    } catch (_) {}
  });
  form.addEventListener("submit", async (event) => {
    if (!aiEnabled) { event.preventDefault(); status.textContent = "SAARTHI is paused by Founder Admin."; return; }
    event.preventDefault(); const message = input.value.trim(); if ((!message && !pendingFiles.length) || busy) return;
    busy = true; send.disabled = true; attach.disabled = true; status.textContent = "Checking secure session…"; add(message || "फ़ाइल भेजी गई", "user"); input.value = "";
    const uploadedPaths = [];
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (sessionError || !user) throw new Error("Please sign in again to continue.");
      if (!hasExpectedAppRole(user, expectedRole)) throw new Error("This account is not provisioned for this app role. Contact TaskBuddy support.");
      status.textContent = pendingFiles.length ? "Private upload सुरक्षित किया जा रहा है…" : "SAARTHI is replying…";
      const attachments = [];
      for (const file of pendingFiles) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-90) || "attachment";
        const objectPath = user.id + "/" + crypto.randomUUID() + "-" + safeName;
        const { error: uploadError } = await supabase.storage.from("saarthi-private").upload(objectPath, file, { contentType: file.type, upsert: false });
        if (uploadError) throw new Error("फ़ाइल upload नहीं हुई: " + uploadError.message);
        uploadedPaths.push(objectPath);
        attachments.push({ path: objectPath, name: file.name, mime_type: file.type });
      }
      status.textContent = "SAARTHI is replying…";
      const { data, error } = await supabase.functions.invoke("saarthi-chat", { body: { message: message || "कृपया attached फ़ाइल को समझकर मदद करें।", conversation_id: conversationId, attachments } });
      if (error) throw new Error(data?.error || error.message || "SAARTHI service is not available.");
      if (!data?.reply || !data?.conversation_id) throw new Error(data?.error || "SAARTHI returned an invalid response.");
      conversationId = data.conversation_id; add(data.reply, "bot"); lastReply = data.reply; status.textContent = "Connected · " + (data.model || "SAARTHI");
      if (uploadedPaths.length) { pendingFiles = []; fileList.textContent = ""; }
    } catch (error) {
      if (uploadedPaths.length) {
        try { await supabase.storage.from("saarthi-private").remove(uploadedPaths); } catch (_) {}
      }
      const message = error instanceof Error ? error.message : "Something went wrong.";
      add(message, "bot"); status.textContent = "Not connected";
    } finally { busy = false; send.disabled = false; attach.disabled = false; input.focus(); }
  });
  return { destroy() { supabase.removeChannel(aiControlChannel); root.remove(); }, open() { if (aiEnabled) { if (!panel.classList.contains("open")) launch.click(); input.focus(); } } };
}
