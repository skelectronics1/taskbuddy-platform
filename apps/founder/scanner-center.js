const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SCANNERS = [
  ["repository-doctor","Repository Doctor","Implemented · local quality workflow","quality"],
  ["quality-gates","Extended Quality Scanner","Implemented · local quality workflow","quality"],
  ["payment-safety","Payment Safety Scanner","Implemented · static checks; provider E2E separate","quality"],
  ["supabase-connection","Supabase Connection Scanner","Implemented · config checks; live probe separate","quality"],
  ["gap-register-integrity","Error & Gap Register Scanner","Implemented · registry validation","quality"],
  ["database-catalog","Database Catalog Scanner","CI scanner · requires SUPABASE_DB_URL","quality"],
  ["payment-catalog","Payment Catalog Scanner","CI scanner · requires SUPABASE_DB_URL","quality"],
  ["security-ci","Security / Supply-chain Scanner","Implemented · Security workflow","security"],
  ["watchtower","Scheduled Watchtower","Partial · scheduled workflow health only","security"],
  ["speed-booster","Speed Booster","Implemented · static payload profiler only","quality"],
  ["external-sentinel","External Sentinel","Runner prepared · configure endpoints and independent alert route",null],
  ["performance-load","Performance / Load Scanner","Guarded runner prepared · configure approved staging target",null],
  ["upload-malware-quarantine","Upload Malware Quarantine","Staging scanner prepared · production Storage quarantine integration pending",null],
  ["ui-device-e2e","Android UI / Device E2E","Not available · instrumented emulator/device suite required",null]
];
const ACTIVE = new Set(["queued","in_progress","waiting","requested"]);
let activeScannerDispose = null;
export function disposeScannerCenter(){ if(activeScannerDispose) activeScannerDispose(); activeScannerDispose = null; }
export async function renderScannerCenter({supabase,content,moduleStatus,role,permissions=[]}) {
  const canControl = role === "admin" || permissions.includes("scanners.control");
  const canRead = canControl || permissions.includes("scanners.read") || permissions.includes("diagnostics.read");
  if (!canRead) throw new Error("Scanner read permission has not been delegated to this Admin.");
  content.innerHTML = `
    <h3>Master Scanner Control Center</h3>
    <p class="admin-muted">Live GitHub Actions telemetry. A scanner is never shown as implemented merely because its name is registered.</p>
    <div class="admin-kpis">
      <div class="admin-kpi"><strong id="scanner-running-count">—</strong><span>Active workflow runs</span></div>
      <div class="admin-kpi"><strong id="scanner-jobs-count">—</strong><span>Active / completed jobs</span></div>
      <div class="admin-kpi"><strong id="scanner-last-updated">—</strong><span>Last status refresh</span></div>
    </div>
    <div class="admin-mobile-actions">
      <button id="scanner-run-all" type="button" ${canControl ? "" : "disabled"}>▶ Run All Scanners</button>
      <button id="scanner-refresh" type="button" class="admin-back-button">↻ Refresh Now</button>
      <button id="scanner-auto-monitoring" type="button" class="admin-back-button" ${canControl ? "" : "disabled"} disabled>Loading Auto-Monitoring…</button>
    </div>
    <div id="scanner-message" class="admin-muted" aria-live="polite">Connecting to scanner telemetry…</div>
    <h3 style="margin-top:18px">Scanner Registry & Availability</h3>
    <div style="overflow:auto"><table class="admin-table"><thead><tr><th>Scanner</th><th>Real capability / status</th><th>Action</th></tr></thead><tbody id="scanner-registry"></tbody></table></div>
    <h3 style="margin-top:18px">Workflow Runs & Live Job Progress</h3>
    <div id="scanner-workflows" class="admin-muted">Loading workflow history…</div>
    <p class="admin-muted">Auto-refresh runs every 8 seconds while a workflow is active and every 20 seconds otherwise. Step progress comes from GitHub Actions; it is not fabricated local progress. Planned scanners remain unavailable until their required infrastructure and tests exist.</p>`;
  const message = content.querySelector("#scanner-message");
  const workflows = content.querySelector("#scanner-workflows");
  const registry = content.querySelector("#scanner-registry");
  disposeScannerCenter();
  let refreshing = false, disposed = false, nextRefresh = null, lastWorkflowMarkup = null;
  activeScannerDispose = () => { disposed = true; clearTimeout(nextRefresh); };
  const schedule = delay => {
    if (disposed || !content.isConnected) return;
    clearTimeout(nextRefresh);
    nextRefresh = setTimeout(() => refresh(), delay);
  };
  async function call(action, extra={}) {
    const {data,error} = await supabase.functions.invoke("taskbuddy-scanner-control",{body:{action,...extra}});
    if(error || !data?.success) throw new Error(data?.error || error?.message || "Scanner control backend is unavailable.");
    return data;
  }
  function renderRegistry() {
    registry.innerHTML = SCANNERS.map(([id,name,status,group]) => {
      const canRun = Boolean(group) && canControl;
      return `<tr><td>${esc(name)}</td><td>${esc(status)}</td><td>${canRun ? `<button type="button" data-scanner-run="${esc(id)}">Run</button>` : "—"}</td></tr>`;
    }).join("");
  }
  function renderRuns(data) {
    const runs = data.workflows.flatMap(w => w.runs.map(run => ({...run,workflow:w.workflow,workflowKey:w.key})));
    const activeRuns = runs.filter(r => ACTIVE.has(r.status));
    const jobs = runs.flatMap(r => r.jobs || []);
    content.querySelector("#scanner-running-count").textContent = String(activeRuns.length);
    content.querySelector("#scanner-jobs-count").textContent = jobs.filter(j => j.status === "in_progress").length + " running / " + jobs.filter(j => j.status === "completed").length + " done";
    content.querySelector("#scanner-last-updated").textContent = new Date().toLocaleTimeString();
    if (!runs.length) { workflows.textContent = "No workflow runs found for branch " + data.branch + "."; return activeRuns.length; }
    const workflowMarkup = data.workflows.map(w => `
      <section class="admin-kpi" style="margin:9px 0">
        <strong style="font-size:16px">${esc(w.workflow)}</strong><span>${w.runs.length} recent runs</span>
        ${w.runs.map(run => `
          <div style="border-top:1px solid var(--admin-border,#ddd);padding:9px 0;margin-top:8px">
            <div><strong>${esc(run.status.toUpperCase())}</strong> · ${esc(run.conclusion || "Awaiting result")} · ${esc(run.event || "")}</div>
            <div class="admin-muted">${esc(run.created_at || "")} · Run #${Number(run.id)}</div>
            <div style="margin:7px 0"><a href="${esc(run.html_url || "#")}" target="_blank" rel="noopener">Open GitHub run</a> ${canControl && ACTIVE.has(run.status) ? `<button type="button" data-scanner-cancel="${Number(run.id)}">Stop run</button>` : ""}</div>
            <div style="overflow:auto"><table class="admin-table"><thead><tr><th>Job / Step</th><th>Status</th><th>Result</th></tr></thead><tbody>
              ${(run.jobs || []).map(job => `
                <tr><td><strong>${esc(job.name)}</strong></td><td>${esc(job.status)}</td><td>${esc(job.conclusion || "—")}</td></tr>
                ${(job.steps || []).map(step => `<tr><td style="padding-left:18px">↳ ${esc(step.name)}</td><td>${esc(step.status)}</td><td>${esc(step.conclusion || (step.status === "in_progress" ? "Running now" : "—"))}</td></tr>`).join("")}
              `).join("") || '<tr><td colspan="3">Job telemetry not available yet.</td></tr>'}
            </tbody></table></div>
          </div>`).join("")}
      </section>`).join("");
    if (workflowMarkup !== lastWorkflowMarkup) { workflows.innerHTML = workflowMarkup; lastWorkflowMarkup = workflowMarkup; }
    return activeRuns.length;
  }
  async function refresh() {
    if (refreshing || disposed || !content.isConnected) return;
    refreshing = true; message.textContent = "Fetching live workflow, job and step status…";
    let activeCount = 0;
    try {
      const data = await call("status");
      activeCount = renderRuns(data);
      const monitoringButton = content.querySelector("#scanner-auto-monitoring");
      monitoringButton.dataset.enabled = String(data.autoMonitoringEnabled);
      monitoringButton.disabled = !canControl || !data.autoMonitoringConfigurable;
      monitoringButton.textContent = data.autoMonitoringEnabled ? "Pause Auto-Monitoring" : "Resume Auto-Monitoring";
      message.textContent = "Live telemetry connected · Branch: " + data.branch + (data.autoMonitoringConfigurable ? "" : " · GitHub variable permission missing");
    } catch(error) {
      workflows.innerHTML = `<p class="admin-error">${esc(error.message || "Status unavailable")}</p>`;
      message.textContent = "Telemetry error: " + (error.message || "Unknown error") + ". No new scan was started.";
    } finally {
      refreshing = false;
      schedule(activeCount ? 8000 : 20000);
    }
  }
  content.querySelector("#scanner-run-all")?.addEventListener("click", async event => {
    const button = event.currentTarget; button.disabled = true;
    try { const data = await call("run_all"); message.textContent = data.message; await refresh(); }
    catch(error) { message.textContent = "Run All failed: " + (error.message || "Unknown error"); }
    finally { button.disabled = !canControl; }
  });
  content.querySelector("#scanner-refresh")?.addEventListener("click",() => { clearTimeout(nextRefresh); refresh(); });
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
  renderRegistry();
  moduleStatus.textContent = canControl ? "Scanner controls and live job telemetry enabled; server-side authorization applies." : "Read-only live scanner telemetry.";
  await refresh();
}
