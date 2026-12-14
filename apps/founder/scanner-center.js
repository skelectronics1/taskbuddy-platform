const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export async function renderScannerCenter({supabase,content,moduleStatus,role,permissions=[]}) {
  const canControl = role === "admin" || permissions.includes("scanners.control");
  const canRead = canControl || permissions.includes("scanners.read") || permissions.includes("diagnostics.read");
  if (!canRead) throw new Error("Scanner read permission has not been delegated to this Admin.");
  const scanners = [
    ["repository-doctor","Repository Doctor","Quality workflow"],["quality-gates","Extended Quality Scanner","Quality workflow"],
    ["payment-safety","Payment Safety Scanner","Quality workflow"],["supabase-connection","Supabase Connection Scanner","Quality workflow"],
    ["gap-register-integrity","Error & Gap Register Scanner","Quality workflow"],["database-catalog","Database Catalog Scanner","Quality workflow"],
    ["payment-catalog","Payment Catalog Scanner","Quality workflow"],["security-ci","Security / Supply-chain Scanner","Security workflow"],
    ["watchtower","Scheduled Watchtower (partial)","Scheduled only — no manual run"],["ui-device-e2e","Android UI / Device E2E","Planned — not implemented"],
    ["external-sentinel","External Sentinel","Not implemented"],["performance-load","Performance / Load Scanner","Not implemented"],
    ["upload-malware-quarantine","Upload Malware Quarantine","Not implemented"],["speed-booster","Speed Booster","Quality workflow"]
  ];
  content.innerHTML = `
    <h3>Master Scanner Control Center</h3>
    <p class="admin-muted">Scanner orchestration and workflow-group controls. A Run action dispatches its complete CI workflow, not an isolated scanner. Every command is checked again by the secure server.</p>
    <div class="admin-kpis">
      <div class="admin-kpi"><strong>Run All</strong><span>Quality, Security and Android workflows</span></div>
      <div class="admin-kpi"><strong>Read-only</strong><span>No automatic code, database or production repair</span></div>
      <div class="admin-kpi"><strong>Permission gated</strong><span>Founder or explicitly delegated Admin</span></div>
    </div>
    <div class="admin-mobile-actions">
      <button id="scanner-run-all" type="button" ${canControl ? "" : "disabled"}>▶ Run All Scanners</button>
      <button id="scanner-refresh" type="button" class="admin-back-button">↻ Refresh Status</button>
      <button id="scanner-auto-monitoring" type="button" class="admin-back-button" ${canControl ? "" : "disabled"} disabled>Loading Auto-Monitoring…</button>
    </div>
    <div id="scanner-message" class="admin-muted" aria-live="polite">Loading secure scanner status…</div>
    <h3 style="margin-top:18px">Scanner Coverage and Workflow-Group Controls</h3>
    <div style="overflow:auto"><table class="admin-table"><thead><tr><th>Scanner</th><th>Execution group / status</th><th>Control</th></tr></thead><tbody>
      ${scanners.map(([id,name,group]) => `<tr><td>${esc(name)}</td><td>${esc(group)}</td><td>${["Quality workflow","Security workflow"].includes(group) && canControl ? `<button type="button" data-scanner-run="${esc(id)}">Run workflow</button>` : "—"}</td></tr>`).join("")}
    </tbody></table></div>
    <h3 style="margin-top:18px">Recent Workflow Runs</h3><div id="scanner-workflows" class="admin-muted">Not loaded.</div>
    <p class="admin-muted">Auto-Monitoring controls only scheduled scanner runs. Pausing does not disable pull-request, push or manual scans. External Sentinel, Android device E2E, load/stress testing and upload malware quarantine remain unavailable. Speed Booster performs static payload profiling only; real-device timing is still required.</p>`;
  const message = content.querySelector("#scanner-message");
  const workflows = content.querySelector("#scanner-workflows");
  async function call(action, extra={}) {
    const {data,error} = await supabase.functions.invoke("taskbuddy-scanner-control",{body:{action,...extra}});
    if(error || !data?.success) throw new Error(data?.error || error?.message || "Scanner control backend is unavailable.");
    return data;
  }
  async function refresh() {
    message.textContent = "Refreshing workflow status…";
    try {
      const data = await call("status");
      workflows.innerHTML = data.workflows.map(w => `
        <section class="admin-kpi" style="margin:9px 0">
          <strong style="font-size:16px">${esc(w.workflow)}</strong><span>${w.runs.length} recent runs</span>
          <div style="overflow:auto"><table class="admin-table"><thead><tr><th>Status</th><th>Result</th><th>Started</th><th>Action</th></tr></thead><tbody>
          ${w.runs.map(run => `<tr><td>${esc(run.status)}</td><td>${esc(run.conclusion || "—")}</td><td>${esc(run.created_at || "")}</td><td><a href="${esc(run.html_url || "#")}" target="_blank" rel="noopener">Open</a> ${canControl && ["queued","in_progress","waiting","requested"].includes(run.status) ? `<button type="button" data-scanner-cancel="${Number(run.id)}">Stop</button>` : ""}</td></tr>`).join("")}
          </tbody></table></div>
        </section>`).join("");
      const monitoringButton = content.querySelector("#scanner-auto-monitoring");
      monitoringButton.dataset.enabled = String(data.autoMonitoringEnabled);
      monitoringButton.disabled = !canControl || !data.autoMonitoringConfigurable;
      monitoringButton.textContent = data.autoMonitoringEnabled ? "Pause Auto-Monitoring" : "Resume Auto-Monitoring";
      message.textContent = "Live workflow status loaded · Branch: " + data.branch + (data.autoMonitoringConfigurable ? "" : " · Variable permission missing");
    } catch(error) {
      workflows.innerHTML = `<p class="admin-error">${esc(error.message || "Status unavailable")}</p>`;
      message.textContent = "Backend is not configured or permission is missing. No scan was started.";
    }
  }
  content.querySelector("#scanner-run-all")?.addEventListener("click", async event => {
    const button = event.currentTarget; button.disabled = true;
    try { const data = await call("run_all"); message.textContent = data.message; await refresh(); }
    catch(error) { message.textContent = "Run All failed: " + (error.message || "Unknown error"); }
    finally { button.disabled = !canControl; }
  });
  content.querySelector("#scanner-refresh")?.addEventListener("click",refresh);
  content.querySelector("#scanner-auto-monitoring")?.addEventListener("click",async event=>{
    const button=event.currentTarget;button.disabled=true;
    try{const enabled=button.dataset.enabled!=="true";const data=await call("set_auto_monitoring",{enabled});message.textContent=data.message;await refresh();}
    catch(error){message.textContent="Auto-Monitoring update failed: "+(error.message||"Unknown error");button.disabled=!canControl;}
  });
  content.querySelector("#scanner-auto-monitoring")?.addEventListener("click",async event=>{
    const button=event.currentTarget;button.disabled=true;
    try{const enabled=button.dataset.enabled!=="true";const data=await call("set_auto_monitoring",{enabled});message.textContent=data.message;await refresh();}
    catch(error){message.textContent="Auto-Monitoring update failed: "+(error.message||"Unknown error");button.disabled=!canControl;}
  });
  content.querySelectorAll("[data-scanner-run]").forEach(button => button.addEventListener("click",async()=>{
    button.disabled=true;
    try { const data=await call("run_one",{scanner_id:button.dataset.scannerRun}); message.textContent=data.message; await refresh(); }
    catch(error) { message.textContent="Scanner run failed: "+(error.message||"Unknown error"); }
    finally { button.disabled=false; }
  }));
  content.querySelectorAll("[data-scanner-cancel]").forEach(button=>button.addEventListener("click",async()=>{
    button.disabled=true;
    try { const data=await call("cancel_run",{run_id:Number(button.dataset.scannerCancel)}); message.textContent=data.message; await refresh(); }
    catch(error) { message.textContent="Stop request failed: "+(error.message||"Unknown error"); }
    finally { button.disabled=false; }
  }));
  moduleStatus.textContent = canControl ? "Scanner controls loaded. Server-side authorization is required for every action." : "Read-only scanner status. Ask Founder to delegate scanners.control for execution.";
  await refresh();
}
