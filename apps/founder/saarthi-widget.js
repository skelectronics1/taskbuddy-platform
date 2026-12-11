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
`;
const esc = (v) => String(v ?? "");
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
  form.append(input, send); panel.append(head, log, status, form); root.append(launch, panel); mount.append(root);
  let conversationId = null, busy = false;
  const add = (text, who) => { const item = document.createElement("div"); item.className = "tb-saarthi-msg " + who; item.textContent = esc(text); log.append(item); log.scrollTop = log.scrollHeight; };
  launch.addEventListener("click", () => { panel.classList.toggle("open"); if (panel.classList.contains("open")) input.focus(); });
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); const message = input.value.trim(); if (!message || busy) return;
    busy = true; send.disabled = true; status.textContent = "Checking secure session…"; add(message, "user"); input.value = "";
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (sessionError || !user) throw new Error("Please sign in again to continue.");
      if (user.app_metadata?.taskbuddy_role !== expectedRole) throw new Error("This account is not provisioned for this app role. Contact TaskBuddy support.");
      status.textContent = "SAARTHI is replying…";
      const { data, error } = await supabase.functions.invoke("saarthi-chat", { body: { message, conversation_id: conversationId } });
      if (error) throw new Error(data?.error || error.message || "SAARTHI service is not available.");
      if (!data?.reply || !data?.conversation_id) throw new Error(data?.error || "SAARTHI returned an invalid response.");
      conversationId = data.conversation_id; add(data.reply, "bot"); status.textContent = "Connected · " + (data.model || "SAARTHI");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      add(message, "bot"); status.textContent = "Not connected";
    } finally { busy = false; send.disabled = false; input.focus(); }
  });
  return { destroy() { root.remove(); }, open() { panel.classList.add("open"); input.focus(); } };
}
