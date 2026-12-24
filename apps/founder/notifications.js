const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const relativeTime = value => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m ago";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago";
  return Math.floor(seconds / 86400) + "d ago";
};

export function mountTaskBuddyNotifications({ supabase, expectedRole }) {
  if (!supabase || !["customer", "partner", "admin"].includes(expectedRole)) return { destroy() {} };
  const rootId = "taskbuddy-notification-center-" + expectedRole;
  document.getElementById(rootId)?.remove();

  const root = document.createElement("div");
  root.id = rootId;
  root.innerHTML = `
    <style>
      #${rootId}{position:fixed;z-index:10020;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px;font:13px/1.45 Inter,system-ui,sans-serif;color:#eaf2fa}
      #${rootId} *{box-sizing:border-box}
      #${rootId} .tb-n-bell{position:relative;width:46px;height:46px;border:1px solid rgba(212,173,88,.55);border-radius:15px;background:#102b46;color:#fff;box-shadow:0 8px 24px #06142655;font-size:20px;cursor:pointer}
      #${rootId} .tb-n-count{position:absolute;right:-5px;top:-5px;min-width:19px;height:19px;padding:0 5px;border-radius:12px;background:#d94b45;color:#fff;font-size:10px;font-weight:800;display:grid;place-items:center;border:2px solid #102b46}
      #${rootId} .tb-n-panel{display:none;position:absolute;right:0;top:54px;width:min(370px,calc(100vw - 28px));max-height:min(70vh,560px);overflow:hidden;border:1px solid #31536e;border-radius:17px;background:#0b2135;box-shadow:0 20px 60px #0008}
      #${rootId} .tb-n-panel.open{display:flex;flex-direction:column}
      #${rootId} .tb-n-head{padding:14px 15px;border-bottom:1px solid #29455e;display:flex;align-items:center;justify-content:space-between;gap:8px}
      #${rootId} .tb-n-head strong{font-size:15px;color:#fff}
      #${rootId} .tb-n-head button{background:transparent;border:0;color:#e7bd68;font:inherit;font-size:11px;font-weight:750;cursor:pointer;padding:5px}
      #${rootId} .tb-n-status{padding:6px 15px;color:#8fa9bf;font-size:10px;border-bottom:1px solid #203b53}
      #${rootId} .tb-n-list{overflow:auto;overscroll-behavior:contain}
      #${rootId} .tb-n-item{display:block;width:100%;text-align:left;padding:12px 15px;border:0;border-bottom:1px solid #203b53;background:transparent;color:#dce8f3;cursor:pointer}
      #${rootId} .tb-n-item.unread{background:linear-gradient(90deg,#183b57,#0b2135)}
      #${rootId} .tb-n-row{display:flex;justify-content:space-between;gap:8px;align-items:center}
      #${rootId} .tb-n-title{font-weight:750;color:#fff;font-size:12px}
      #${rootId} .tb-n-time{font-size:10px;color:#8fa9bf;white-space:nowrap}
      #${rootId} .tb-n-body{display:block;color:#b4c5d5;font-size:11px;margin-top:4px}
      #${rootId} .tb-n-meta{display:flex;gap:6px;align-items:center;margin-top:7px}
      #${rootId} .tb-n-tag{font-size:9px;text-transform:uppercase;letter-spacing:.6px;color:#e7bd68}
      #${rootId} .tb-n-dot{width:6px;height:6px;border-radius:50%;background:#55c7ff}
      #${rootId} .tb-n-empty{padding:28px 15px;text-align:center;color:#8fa9bf;font-size:12px}
      #${rootId} .tb-n-foot{padding:9px 15px;border-top:1px solid #29455e;color:#8299ad;font-size:10px}
      @media(max-width:520px){#${rootId}{right:10px;top:calc(env(safe-area-inset-top,0px) + 9px)}#${rootId} .tb-n-panel{max-height:65vh}}
    </style>
    <button class="tb-n-bell" type="button" aria-label="Open notifications" aria-expanded="false">🔔<span class="tb-n-count" hidden>0</span></button>
    <section class="tb-n-panel" aria-label="Notifications">
      <header class="tb-n-head"><strong>Notifications</strong><button type="button" data-mark-all>Mark all read</button></header>
      <div class="tb-n-status" role="status">Connecting securely…</div>
      <div class="tb-n-list"><div class="tb-n-empty">Loading notifications…</div></div>
      <footer class="tb-n-foot">Live TaskBuddy alerts · Private to your account</footer>
    </section>`;
  document.body.append(root);

  const bell = root.querySelector(".tb-n-bell");
  const panel = root.querySelector(".tb-n-panel");
  const list = root.querySelector(".tb-n-list");
  const count = root.querySelector(".tb-n-count");
  const status = root.querySelector(".tb-n-status");
  let channel = null, destroyed = false, loading = false, rows = [], poll = null;
  const sessionUser = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    const user = data?.user;
    if (!user) return null;
    const meta = user.app_metadata || {};
    const roles = Array.isArray(meta.taskbuddy_roles) ? meta.taskbuddy_roles : [meta.taskbuddy_role];
    const selected = user.user_metadata?.taskbuddy_app || meta.taskbuddy_role;
    return roles.includes(expectedRole) && selected === expectedRole ? user : null;
  };
  const render = () => {
    const unread = rows.filter(row => !row.read_at).length;
    count.hidden = unread === 0;
    count.textContent = unread > 99 ? "99+" : String(unread);
    if (!rows.length) { list.innerHTML = '<div class="tb-n-empty">You are all caught up. New updates will appear here.</div>'; return; }
    list.innerHTML = rows.map(row => `
      <button class="tb-n-item ${row.read_at ? "" : "unread"}" type="button" data-notification-id="${esc(row.id)}">
        <span class="tb-n-row"><span class="tb-n-title">${esc(row.title)}</span><span class="tb-n-time">${esc(relativeTime(row.created_at))}</span></span>
        <span class="tb-n-body">${esc(row.body)}</span>
        <span class="tb-n-meta">${row.priority === "critical" || row.priority === "high" ? '<span class="tb-n-tag">Important</span>' : '<span class="tb-n-tag">' + esc(row.category) + '</span>'}${row.read_at ? "" : '<span class="tb-n-dot"></span>'}</span>
      </button>`).join("");
    list.querySelectorAll("[data-notification-id]").forEach(button => button.addEventListener("click", () => markRead(button.dataset.notificationId)));
  };
  const refresh = async () => {
    if (destroyed || loading || !navigator.onLine) return;
    loading = true;
    try {
      const user = await sessionUser();
      if (!user) { status.textContent = "Sign in to view notifications."; return; }
      const { data, error } = await supabase.from("taskbuddy_notifications")
        .select("id,category,priority,title,body,action_url,created_at,read_at,seen_at")
        .eq("recipient_user_id", user.id).order("created_at", { ascending: false }).limit(40);
      if (error) throw error;
      rows = data || [];
      render();
      status.textContent = "Live inbox · " + rows.filter(row => !row.read_at).length + " unread";
    } catch (error) {
      status.textContent = "Could not sync. Reconnecting automatically.";
      console.warn("[TaskBuddy notifications]", error);
    } finally { loading = false; }
  };
  const markRead = async id => {
    const row = rows.find(item => item.id === id);
    if (!row) return;
    if (!row.read_at) {
      const stamp = new Date().toISOString();
      const { error } = await supabase.from("taskbuddy_notifications").update({ read_at: stamp, seen_at: stamp }).eq("id", id);
      if (error) { status.textContent = "Could not mark as read. Please retry."; return; }
      row.read_at = stamp; row.seen_at = stamp; render();
    }
    if (expectedRole === "admin" && row.entity_type === "taskbuddy_error_event") {
      const diagnosticsButton = document.querySelector('#admin-nav [data-module="diagnostics"]');
      if (diagnosticsButton) diagnosticsButton.click();
      return;
    }
    const target = expectedRole === "customer" ? document.getElementById("myBookingsPanel")
      : expectedRole === "partner" ? document.getElementById("partner-offers-list")
      : document.querySelector('#admin-nav [data-module="bookings"]');
    if (target && row.category === "booking") target.scrollIntoView({ behavior: "smooth", block: "start" });
    if (target && row.category === "job") target.scrollIntoView({ behavior: "smooth", block: "start" });
    if (target && row.category === "support") target.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  bell.addEventListener("click", async () => {
    const open = !panel.classList.contains("open");
    panel.classList.toggle("open", open);
    bell.setAttribute("aria-expanded", String(open));
    if (open) await refresh();
  });
  root.querySelector("[data-mark-all]").addEventListener("click", async () => {
    const user = await sessionUser();
    if (!user) return;
    const stamp = new Date().toISOString();
    const { error } = await supabase.from("taskbuddy_notifications").update({ read_at: stamp, seen_at: stamp })
      .eq("recipient_user_id", user.id).is("read_at", null);
    if (error) { status.textContent = "Could not update notifications. Please retry."; return; }
    rows.forEach(row => { if (!row.read_at) { row.read_at = stamp; row.seen_at = stamp; } });
    render(); status.textContent = "All notifications marked as read.";
  });
  const connect = async () => {
    if (channel) await supabase.removeChannel(channel);
    const user = await sessionUser();
    if (!user || destroyed) return;
    channel = supabase.channel("taskbuddy-notifications-" + expectedRole + "-" + user.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "taskbuddy_notifications", filter: "recipient_user_id=eq." + user.id }, payload => {
        if (payload.new) {
          rows = [payload.new, ...rows.filter(row => row.id !== payload.new.id)].slice(0, 40);
          render();
          status.textContent = "New alert received · " + new Date().toLocaleTimeString();
          if (!panel.classList.contains("open")) {
            bell.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.09)" }, { transform: "scale(1)" }], { duration: 360 });
          }
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "taskbuddy_notifications", filter: "recipient_user_id=eq." + user.id }, payload => {
        const i = rows.findIndex(row => row.id === payload.new?.id);
        if (i >= 0) rows[i] = { ...rows[i], ...payload.new };
        render();
      })
      .subscribe(state => { status.textContent = state === "SUBSCRIBED" ? "Live connection active · Auto-retry enabled" : "Live connection reconnecting…"; });
    await refresh();
  };
  const onFocus = () => { refresh(); };
  const onOnline = () => { connect(); };
  window.addEventListener("focus", onFocus);
  window.addEventListener("online", onOnline);
  document.addEventListener("visibilitychange", onFocus);
  poll = setInterval(refresh, 30000);
  connect();

  return {
    destroy() {
      destroyed = true;
      if (poll) clearInterval(poll);
      if (channel) supabase.removeChannel(channel);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onFocus);
      root.remove();
    }
  };
}
