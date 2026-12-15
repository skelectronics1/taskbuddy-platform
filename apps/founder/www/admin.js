import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm";
import { mountSaarthi } from "./saarthi-widget.js";
import { renderBookingControls } from "./booking-controls.js";
import { initTaskBuddyDiagnostics } from "./diagnostics.js";
import { mountTaskBuddyNotifications } from "./notifications.js";
import { initTaskBuddyOnboarding } from "./onboarding-ui.js";
const supabase=createClient("https://pmfsdxdtaeoahibvcqnx.supabase.co","sb_publishable_J_99tH-XeedRtichVq0FqQ_hTsi8OgG",{auth:{flowType:"pkce",detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
initTaskBuddyDiagnostics({supabase,appId:"admin",appVersion:document.querySelector(".foot")?.textContent.match(/Version\s+([0-9.]+)/)?.[1]||"0.2.23"});
initTaskBuddyOnboarding({ supabase, role: "admin" });
const $=id=>document.getElementById(id);
const statusEl=$("admin-status"),loginBtn=$("admin-login"),logoutBtn=$("admin-logout"),resetBtn=$("admin-reset"),forgotUserIdBtn=$("admin-forgot-user-id"),loginIdEl=$("admin-login-id"),passwordEl=$("admin-password"),newPasswordEl=$("admin-new-password"),loginPanel=$("admin-login-panel"),loginScreen=$("admin-login-screen"),loginFields=$("admin-login-fields"),loginActions=$("admin-login-actions"),forgotUserIdScreen=$("admin-forgot-user-id-screen"),forgotPasswordScreen=$("admin-forgot-password-screen"),forgotUserEmailEl=$("admin-forgot-user-email"),forgotPasswordEmailEl=$("admin-forgot-password-email"),recoveryFields=$("admin-recovery-fields"),workspace=$("admin-workspace"),content=$("admin-content"),moduleStatus=$("admin-module-status"),firstSetup=$("admin-first-setup"),createCredentialsFields=$("admin-create-credentials-fields");
let widget=null,adminNotifications=null,recoveryMode=false,activeModule="overview",verifyInFlight=false,currentAdminRole="",emailSetupVerified=new URLSearchParams(location.search).get("department_admin_setup")==="1",recoveredLoginIdMessage="";
let adminLiveChannel=null,adminRefreshBusy=false,visibleAdminModules=new Set();
async function refreshAdminLive(){
 if(adminRefreshBusy||workspace.hidden||!navigator.onLine)return;
 const active=document.activeElement;
 if(active&&content.contains(active)&&/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)){
  moduleStatus.textContent="Live data received · Current Admin screen and unsaved form values are being preserved.";
  moduleStatus.dataset.refreshDeferred="true";
  return;
 }
 adminRefreshBusy=true;
 const scrollTop=content.scrollTop,windowY=window.scrollY;
 const fields=[...content.querySelectorAll("input,textarea,select")].map((el,index)=>({
  index,id:el.id,name:el.name,type:el.type,value:el.type==="password"?"":el.value,
  checked:el.type==="checkbox"||el.type==="radio"?el.checked:undefined,
  selectedIndex:el.tagName==="SELECT"?el.selectedIndex:undefined
 }));
 const activeIndex=[...content.querySelectorAll("input,textarea,select")].indexOf(document.activeElement);
 const activeSelection=document.activeElement&&typeof document.activeElement.selectionStart==="number"
  ?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
 const details=[...content.querySelectorAll("details")].map(el=>el.open);
 try{
  await loadModule(activeModule);
  const current=[...content.querySelectorAll("input,textarea,select")];
  fields.forEach(saved=>{
   const el=(saved.id&&document.getElementById(saved.id))||(saved.name&&content.querySelector('[name="'+CSS.escape(saved.name)+'"]'))||current[saved.index];
   if(!el||saved.type==="password")return;
   if(saved.value!==undefined)el.value=saved.value;
   if(saved.checked!==undefined)el.checked=saved.checked;
   if(saved.selectedIndex!==undefined)el.selectedIndex=saved.selectedIndex;
   el.dispatchEvent(new Event("input",{bubbles:true}));
   el.dispatchEvent(new Event("change",{bubbles:true}));
  });
  [...content.querySelectorAll("details")].forEach((el,i)=>{if(details[i]!==undefined)el.open=details[i];});
  content.scrollTop=scrollTop;
  window.scrollTo({top:windowY,behavior:"auto"});
  const focusTarget=current[activeIndex];
  if(focusTarget&&focusTarget.isConnected){
   focusTarget.focus({preventScroll:true});
   if(activeSelection&&typeof focusTarget.setSelectionRange==="function")focusTarget.setSelectionRange(...activeSelection);
  }
  moduleStatus.dataset.lastBackgroundSync=new Date().toISOString();
 }finally{adminRefreshBusy=false;}
}
function startAdminLiveSync(){
 if(adminLiveChannel)supabase.removeChannel(adminLiveChannel);
 const tables=["customer_profiles","partner_profiles","bookings","booking_events","partner_kyc_review_cases","partner_kyc_submissions","partner_identity_verifications","partner_skill_documents","partner_basic_skill_declarations","partner_kyc_access_audit","support_tickets","app_feedback","saarthi_alerts","service_categories","service_areas","booking_control_settings","booking_area_controls","booking_area_service_controls","partner_service_areas","partner_service_categories","admin_audit_log","taskbuddy_error_events","taskbuddy_feature_controls","taskbuddy_feature_control_audit","taskbuddy_ota_releases","taskbuddy_ota_device_events","booking_partner_offers","taskbuddy_customer_wallet_accounts","taskbuddy_customer_wallet_ledger","taskbuddy_cash_collections","taskbuddy_partner_cash_limits","taskbuddy_partner_cash_obligations","taskbuddy_partner_cash_refills","taskbuddy_partner_cash_settlements"];
 let channel=supabase.channel("founder-admin-live");
 for(const tableName of tables)channel=channel.on("postgres_changes",{event:"*",schema:"public",table:tableName},refreshAdminLive);
 adminLiveChannel=channel.subscribe(state=>{
  if(state==="SUBSCRIBED"){moduleStatus.textContent="Realtime connected · All Admin modules auto-refresh.";refreshAdminLive();}
  else if(state==="CHANNEL_ERROR"||state==="TIMED_OUT")moduleStatus.textContent="Realtime disconnected. Automatic refresh will retry when connection returns.";
 });
}
window.addEventListener("focus",refreshAdminLive);
window.addEventListener("online",refreshAdminLive);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshAdminLive();});
setInterval(refreshAdminLive,30000);
const say=m=>statusEl.textContent=m;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showLoginView(view="login"){
 loginPanel.hidden=false;workspace.hidden=true;
 loginScreen.hidden=view!=="login";
 loginFields.hidden=view!=="login";
 loginActions.hidden=view!=="login";
 forgotUserIdScreen.hidden=view!=="forgot-user-id";
 forgotPasswordScreen.hidden=view!=="forgot-password";
 recoveryFields.hidden=view!=="recovery";
 if(firstSetup)firstSetup.hidden=true;
 loginBtn.hidden=view!=="login";
 resetBtn.hidden=view!=="login";
 forgotUserIdBtn.hidden=view!=="login";
 logoutBtn.hidden=true;
 recoveryMode=view==="recovery";
}
function showRecovery(show){showLoginView(show?"recovery":"login");}
function fmt(v){if(v===null||v===undefined||v==="")return "—";if(typeof v==="object")return esc(JSON.stringify(v));return esc(v);}
function table(rows,cols){
 if(!rows?.length)return '<p class="admin-muted">No records found. This is an empty live table, not sample data.</p>';
 return '<div style="overflow:auto"><table class="admin-table"><thead><tr>'+cols.map(c=>'<th>'+esc(c.label)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(c=>'<td>'+fmt(r[c.key])+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
async function rows(tableName,select,order="created_at"){
 const {data,error}=await supabase.from(tableName).select(select).order(order,{ascending:false}).limit(100);
 if(error)throw error;return data||[];
}
async function count(tableName){
 const {count,error}=await supabase.from(tableName).select("*",{count:"exact",head:true});
 if(error)throw error;return count??0;
}
async function loadOverview(){
 moduleStatus.textContent="Live business overview is syncing from Supabase…";
 const names=[["Customers","customer_profiles"],["Partners","partner_profiles"],["Bookings","bookings"],["Support Tickets","support_tickets"],["Personal KYC","partner_kyc_submissions"],["Provider KYC","partner_identity_verifications"],["Skill Documents","partner_skill_documents"],["Basic Skill Declarations","partner_basic_skill_declarations"],["KYC Cases","partner_kyc_review_cases"],["Open Alerts","saarthi_alerts"],["Services","service_categories"],["Areas","service_areas"]];
 const results=await Promise.all(names.map(async ([label,t])=>({label,count:await count(t)})));
 const [financeRes,bookingRows,auditRows,launchRes]=await Promise.all([
  supabase.functions.invoke("department-admin-management",{body:{action:"profit_loss"}}),
  rows("bookings","booking_number,booking_status,requested_date,estimated_total,created_at","created_at"),
  rows("admin_audit_log","action,target_type,target_id,created_at","created_at"),
  supabase.functions.invoke("department-admin-management",{body:{action:"launch_readiness"}})
 ]);
 const summary=financeRes.data?.summary||{},money=v=>"₹"+Number(v||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
 const financeCards=financeRes.data?.success?[["Platform fee credits",money(summary.platform_fee_credits)],["Paid expenses",money(summary.paid_operating_expenses)],["Operating result before tax",money(summary.operating_result_before_tax)],["Pending expenses",money(summary.pending_expenses)]]:[];
 const launchSummary=launchRes.data?.summary||{};
 const launchCards=launchRes.data?.success?[["Verified Partners",launchSummary.verified_partners??0],["Active service areas",launchSummary.active_areas??0],["Active services",launchSummary.active_services??0],["New bookings",launchSummary.can_accept_new_bookings?"READY":"BLOCKED"]]:[];
 const activity=[...(bookingRows||[]).map(x=>({time:x.created_at,label:"Booking #"+x.booking_number+" · "+x.booking_status,detail:"Estimated quote ₹"+Number(x.estimated_total||0).toFixed(2)})),...(auditRows||[]).map(x=>({time:x.created_at,label:x.action,detail:x.target_type+" · "+x.target_id}))].sort((a,b)=>String(b.time).localeCompare(String(a.time))).slice(0,12);
 const activityMarkup=activity.length?activity.map(x=>'<article style="display:flex;justify-content:space-between;gap:10px;padding:10px;margin:7px 0;border:1px solid #31536e;border-radius:10px;background:#102d48"><div><strong>'+esc(x.label)+'</strong><div class="admin-muted">'+esc(x.detail)+'</div></div><small class="admin-muted">'+esc(x.time)+'</small></article>').join(""):'<p class="admin-muted">No live activities yet. New bookings and admin actions will appear here.</p>';
 content.innerHTML='<h3>Live Business Overview</h3><p class="admin-muted">Live Supabase records and authorized finance totals. Realtime changes refresh this workspace automatically; no sample business numbers are inserted.</p><div class="admin-kpis">'+results.map(x=>'<div class="admin-kpi"><strong>'+x.count+'</strong><span>'+esc(x.label)+'</span></div>').join("")+'</div><h4 style="margin-top:20px">Business portfolio</h4><div class="admin-kpis">'+financeCards.map(x=>'<div class="admin-kpi"><strong>'+esc(x[1])+'</strong><span>'+esc(x[0])+'</span></div>').join("")+'</div>'+(financeRes.data?.warning?'<p class="admin-warning">'+esc(financeRes.data.warning)+'</p>':'')+'<h4 style="margin-top:20px">Live activities</h4>'+activityMarkup+'<p class="admin-muted" style="margin-top:14px">Operating result is platform-fee credits less paid operating expenses, before tax. Refunds and partner payouts are tracked separately.</p>';
 moduleStatus.textContent="Live business overview loaded · "+activity.length+" recent activity records.";
}

async function writeKycAudit(partnerId,resourceType,resourceId,action){
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)throw new Error("Admin session could not be verified.");
 const {error}=await supabase.from("partner_kyc_access_audit").insert({
  actor_user_id:user.id,partner_user_id:partnerId,resource_type:resourceType,resource_id:resourceId,action
 });
 if(error)throw error;
}
async function loadPartnerKyc(){
  moduleStatus.textContent="Provider KYC and skill documents are loading…";
  const [personalRes,identityRes,skillRes,complianceRes,auditRes,livePhotoRes]=await Promise.all([
   supabase.from("partner_kyc_submissions").select("id,partner_user_id,legal_name,date_of_birth,residential_address,masked_aadhaar,identity_document_type,identity_object_path,status,admin_note,submitted_at").order("submitted_at",{ascending:false}).limit(100),
   supabase.from("partner_identity_verifications").select("id,partner_user_id,identity_type,provider,verification_method,status,provider_reference,masked_identifier,provider_status_code,provider_message,consent_at,verified_at,admin_note,created_at").order("created_at",{ascending:false}).limit(100),
   supabase.from("partner_skill_documents").select("id,partner_user_id,service_category_id,skill_name,document_type,object_path,status,ai_analysis,admin_note,submitted_at").order("submitted_at",{ascending:false}).limit(100),
   supabase.from("partner_compliance_documents").select("id,partner_user_id,document_kind,document_label,masked_identifier,vehicle_type,object_path,status,verification_method,admin_note,submitted_at").order("submitted_at",{ascending:false}).limit(100),
   supabase.from("partner_kyc_access_audit").select("id,actor_user_id,partner_user_id,resource_type,resource_id,action,created_at").order("created_at",{ascending:false}).limit(50),
   supabase.from("partner_live_photos").select("id,partner_user_id,object_path,mime_type,captured_at,status,admin_note,created_at").order("created_at",{ascending:false}).limit(100)
  ]);
  for(const r of [personalRes,identityRes,skillRes,complianceRes,auditRes,livePhotoRes])if(r.error)throw r.error;
  const all=[...(personalRes.data||[]),...(identityRes.data||[]),...(skillRes.data||[]),...(complianceRes.data||[]),...(livePhotoRes.data||[])];
  const ids=[...new Set(all.map(x=>x.partner_user_id))];
  let profiles=[];
  if(ids.length){const p=await supabase.from("partner_profiles").select("user_id,display_name,city,state").in("user_id",ids);if(p.error)throw p.error;profiles=p.data||[];}
  const byId=new Map(profiles.map(p=>[p.user_id,p]));
  const card=(r,kind)=>{
   const p=byId.get(r.partner_user_id)||{};
   const identity=kind==="identity",personal=kind==="personal",compliance=kind==="compliance";
   const title=identity?(String(r.identity_type).replaceAll("_"," ").toUpperCase()+" · APITxT"):personal?"Legacy Personal KYC":compliance?(r.document_kind==="pan_card"?"Legacy PAN":r.document_kind==="vehicle_rc"?"Legacy Vehicle RC":"Legacy Compliance Document"):r.skill_name+" · "+r.document_type;
   const details=identity
    ? '<div><b>Provider:</b> '+esc(r.provider)+' · <b>Method:</b> '+esc(r.verification_method)+'</div><div><b>Masked ID:</b> '+esc(r.masked_identifier||"Not supplied")+' · <b>Provider result:</b> '+esc(r.provider_status_code||"Pending")+'</div><div><b>Reference:</b> '+esc(r.provider_reference||"—")+'</div><div>'+esc(r.provider_message||"No provider message")+'</div><div><b>Consent:</b> '+esc(r.consent_at||"—")+' · <b>Provider verified:</b> '+esc(r.verified_at||"—")+'</div>'
    : personal
     ? '<div><b>DOB:</b> '+esc(r.date_of_birth)+' · <b>Masked Aadhaar:</b> '+esc(r.masked_aadhaar||"Not supplied")+'</div><div><b>Address:</b> '+fmt(r.residential_address)+'</div><div><b>Identity type:</b> '+esc(r.identity_document_type)+'</div>'
     : compliance
      ? '<div><b>Document:</b> '+esc(r.document_label)+' · <b>Kind:</b> '+esc(r.document_kind)+'</div><div><b>Masked ID:</b> '+esc(r.masked_identifier||"Not provided")+' · <b>Vehicle:</b> '+esc(r.vehicle_type||"N/A")+'</div><div><b>Verification method:</b> '+esc(r.verification_method||"admin_review")+'</div>'
      : '<div><b>Skill:</b> '+esc(r.skill_name)+' · <b>Document:</b> '+esc(r.document_type)+'</div><div><b>AI pre-check:</b> '+fmt(r.ai_analysis||{})+'</div>';
   const bucket=personal?"partner-kyc-private":"partner-skills-private";
   const documentControls=identity?"":'<button type="button" data-kyc-action="prepare" style="margin:5px 6px 5px 0">View uploaded document</button><a data-kyc-open hidden target="_blank" rel="noopener noreferrer">Open secure document (short-lived link)</a>';
   return '<article class="admin-kpi" style="margin:12px 0;padding:16px" data-kyc-card data-kind="'+kind+'" data-id="'+esc(r.id)+'" data-partner="'+esc(r.partner_user_id)+'" data-bucket="'+bucket+'" data-path="'+esc(r.identity_object_path||r.object_path||"")+'"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><strong style="font-size:16px;color:#f4f8fc">'+esc(title)+'</strong><span>'+esc(r.status)+'</span></div><p style="margin:7px 0"><b>Partner:</b> '+esc(p.display_name||"Partner")+" · "+esc(r.partner_user_id)+'</p>'+details+'<p class="admin-muted">Submitted: '+esc(r.submitted_at||r.created_at)+'</p>'+documentControls+'<label style="display:block;margin-top:8px">Admin review note<textarea data-kyc-note rows="2" style="display:block;width:100%;margin-top:5px;background:#081a2a;color:#fff;border:1px solid #52708b;border-radius:8px;padding:9px">'+esc(r.admin_note||"")+'</textarea></label><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-kyc-action="approve">Approve</button><button type="button" data-kyc-action="reject" style="background:#7d3035;color:#fff">Reject</button></div></article>';
  };
  content.innerHTML='<h3>Private Partner KYC & Skill Verification</h3><section class="admin-kpi" style="margin:10px 0 16px"><strong style="font-size:16px">Supabase KYC Portal: Connected</strong><span>Admin review is connected to live identity-verification, personal-KYC, compliance and skill-document records. Provider: APITxT. New live APITxT verification initiation is not enabled yet because the IFSC/identity API endpoint contract and production credentials are not verified. Existing provider responses continue to appear below.</span><button id="kyc-refresh" type="button" style="margin-top:10px">Refresh KYC records</button></section><p class="admin-muted">Provider identity results are shown as masked metadata only. Manual uploads are retained only for skill certificates. AI analysis is advisory only; Admin makes the final decision.</p><h4>Provider Identity Verification ('+(identityRes.data||[]).length+')</h4>'+((identityRes.data||[]).map(r=>card(r,"identity")).join("")||'<p class="admin-muted">No provider identity verifications yet.</p>')+'<h4 style="margin-top:22px">Legacy Personal KYC ('+(personalRes.data||[]).length+')</h4>'+((personalRes.data||[]).map(r=>card(r,"personal")).join("")||'<p class="admin-muted">No legacy personal KYC submissions.</p>')+'<h4 style="margin-top:22px">Partner KYC Live Photos ('+(livePhotoRes.data||[]).length+')</h4>'+((livePhotoRes.data||[]).map(r=>{const p=byId.get(r.partner_user_id)||{};return '<article class="admin-kpi" style="margin:12px 0;padding:16px" data-live-photo-card data-id="'+esc(r.id)+'" data-partner="'+esc(r.partner_user_id)+'" data-path="'+esc(r.object_path)+'"><strong>Live Photo · '+esc(r.status)+'</strong><p><b>Partner:</b> '+esc(p.display_name||"Partner")+' · '+esc(r.partner_user_id)+'</p><p><b>Camera capture:</b> '+esc(r.captured_at)+' · '+esc(r.mime_type)+'</p><button type="button" data-live-photo-open>View secure live photo</button><a data-live-photo-link hidden target="_blank" rel="noopener noreferrer">Open photo (2-minute link)</a><label>Admin review note<textarea data-live-photo-note rows="2"></textarea></label><div style="display:flex;gap:8px"><button type="button" data-live-photo-decision="reviewed">Mark reviewed</button><button type="button" data-live-photo-decision="rejected">Reject</button></div></article>';}).join("")||'<p class="admin-muted">No Partner live photos submitted.</p>')+'<h4 style="margin-top:22px">Skill & Qualification Documents ('+(skillRes.data||[]).length+')</h4>'+((skillRes.data||[]).map(r=>card(r,"skill")).join("")||'<p class="admin-muted">No skill documents uploaded yet.</p>')+'<h4 style="margin-top:22px">Legacy PAN / RC Documents ('+(complianceRes.data||[]).length+')</h4>'+((complianceRes.data||[]).map(r=>card(r,"compliance")).join("")||'<p class="admin-muted">No legacy manual PAN / RC records.</p>')+'<h4 style="margin-top:22px">KYC Access & Decision Audit</h4>'+table(auditRes.data||[],[["actor_user_id","Admin"],["partner_user_id","Partner"],["resource_type","Record type"],["action","Action"],["resource_id","Record ID"],["created_at","Time"]].map(([key,label])=>({key,label})));
  $("kyc-refresh").addEventListener("click",()=>loadModule("kyc"));
  content.querySelectorAll("[data-kyc-action]").forEach(btn=>btn.addEventListener("click",async()=>{
   const c=btn.closest("[data-kyc-card]"),kind=c.dataset.kind,resourceId=c.dataset.id,partnerId=c.dataset.partner;
   const tableName=kind==="identity"?"partner_identity_verifications":kind==="personal"?"partner_kyc_submissions":kind==="compliance"?"partner_compliance_documents":"partner_skill_documents";
   const resourceType=kind==="identity"?"identity_verification":kind==="personal"?"personal_kyc":kind==="compliance"?"compliance_document":"skill_document";
   const note=c.querySelector("[data-kyc-note]").value.trim();
   btn.disabled=true;
   try{
    if(btn.dataset.kycAction==="prepare"){
     await writeKycAudit(partnerId,resourceType,resourceId,"open_document");
     const {data,error}=await supabase.storage.from(c.dataset.bucket).createSignedUrl(c.dataset.path,120);
     if(error)throw error;
     const a=c.querySelector("[data-kyc-open]");a.href=data.signedUrl;a.hidden=false;
     moduleStatus.textContent="Document access logged. Link expires in 2 minutes; select Open secure document.";
    }else{
     const decision=btn.dataset.kycAction==="approve"?(kind==="identity"||kind==="compliance"?"verified":"approved"):(kind==="identity"?"failed":"rejected");
     if((decision==="rejected"||decision==="failed")&&!note)throw new Error("Rejection ke liye reason/review note zaroor likhein.");
     const {data:{user},error:userError}=await supabase.auth.getUser();if(userError||!user)throw new Error("Admin session expired.");
     const {error}=await supabase.from(tableName).update({status:decision,admin_note:note,reviewed_by:user.id,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",resourceId);
     if(error)throw error;
     if(kind==="identity")await writeKycAudit(partnerId,resourceType,resourceId,decision==="verified"?"approve":"reject");
     moduleStatus.textContent=(kind==="identity"?"Provider identity verification":kind==="personal"?"Legacy Personal KYC":kind==="compliance"?"Legacy PAN / RC document":"Skill document")+" "+decision+". Partner activation remains a separate Admin action.";
     await loadPartnerKyc();
    }
   }catch(error){moduleStatus.textContent="KYC action failed: "+(error.message||"Unknown error");}
   finally{btn.disabled=false;}
  }));

  content.querySelectorAll("[data-live-photo-open]").forEach(btn=>btn.addEventListener("click",async()=>{
   const c=btn.closest("[data-live-photo-card]");
   try{
    await writeKycAudit(c.dataset.partner,"live_photo",c.dataset.id,"open_document");
    const {data,error}=await supabase.storage.from("partner-live-photos-private").createSignedUrl(c.dataset.path,120);
    if(error)throw error;
    const a=c.querySelector("[data-live-photo-link]");a.href=data.signedUrl;a.hidden=false;
    moduleStatus.textContent="Live photo access recorded in KYC audit. Link expires in 2 minutes.";
   }catch(error){moduleStatus.textContent="Could not open live photo: "+(error.message||"Unknown error");}
  }));
  content.querySelectorAll("[data-live-photo-decision]").forEach(btn=>btn.addEventListener("click",async()=>{
   const c=btn.closest("[data-live-photo-card]"),decision=btn.dataset.livePhotoDecision,note=c.querySelector("[data-live-photo-note]").value.trim();
   if(decision==="rejected"&&!note){moduleStatus.textContent="Rejection ke liye reason likhein.";return;}
   try{
    const {data:{user},error:userError}=await supabase.auth.getUser();if(userError||!user)throw new Error("Admin session expired.");
    const {error}=await supabase.from("partner_live_photos").update({status:decision,admin_note:note,reviewed_by:user.id,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",c.dataset.id);
    if(error)throw error;
    await writeKycAudit(c.dataset.partner,"live_photo",c.dataset.id,decision==="reviewed"?"approve":"reject");
    await loadPartnerKyc();
   }catch(error){moduleStatus.textContent="Live photo review failed: "+(error.message||"Unknown error");}
  }));

  moduleStatus.textContent="Provider KYC, Partner Live Photo and Skill Review loaded. Admin access is restricted and audited.";
 }

const modules={
 bookings:{title:"Bookings",table:"bookings",select:"booking_number,id,customer_user_id,partner_user_id,service_category_id,service_area_id,booking_status,payment_status,requested_date,requested_time,estimated_total,created_at",cols:[["booking_number","Booking #"],["id","Booking ID"],["customer_user_id","Customer ID"],["partner_user_id","Partner ID"],["service_category_id","Service"],["service_area_id","Area"],["booking_status","Status"],["payment_status","Payment"],["requested_date","Date"],["requested_time","Time"],["estimated_total","Total"],["created_at","Created"]]},
 customers:{title:"Customers",table:"customer_profiles",select:"user_id,first_name,last_name,date_of_birth,created_at",cols:[["user_id","User ID"],["first_name","First name"],["last_name","Last name"],["date_of_birth","DOB"],["created_at","Created"]]},
 partners:{title:"Partners",table:"partner_profiles",select:"user_id,display_name,city,state,onboarding_status,availability_status,vehicle_type,created_at",cols:[["user_id","User ID"],["display_name","Name"],["city","City"],["state","State"],["onboarding_status","Onboarding"],["availability_status","Availability"],["vehicle_type","Vehicle"],["created_at","Created"]]},
 kyc:{title:"Partner KYC Review",table:"partner_kyc_review_cases",select:"id,partner_user_id,document_type,review_status,mismatch_flags,issuer_verification,created_at",cols:[["id","Case ID"],["partner_user_id","Partner ID"],["document_type","Document"],["review_status","Review status"],["mismatch_flags","Mismatch flags"],["issuer_verification","Issuer verification"],["created_at","Created"]]},
 support:{title:"Support Tickets",table:"support_tickets",select:"id,requester_user_id,requester_role,subject,status,priority,booking_id,created_at",cols:[["id","Ticket ID"],["requester_user_id","Requester"],["requester_role","Role"],["subject","Subject"],["status","Status"],["priority","Priority"],["booking_id","Booking"],["created_at","Created"]]},
 feedback:{title:"App Feedback",table:"app_feedback",select:"id,reporter_user_id,reporter_role,app_version,feature_area,feedback_type,status,created_at",cols:[["id","Feedback ID"],["reporter_user_id","Reporter"],["reporter_role","Role"],["app_version","Version"],["feature_area","Feature"],["feedback_type","Type"],["status","Status"],["created_at","Created"]]},
 alerts:{title:"SAARTHI Alerts",table:"saarthi_alerts",select:"id,category,severity,title,status,created_at",cols:[["id","Alert ID"],["category","Category"],["severity","Severity"],["title","Title"],["status","Status"],["created_at","Created"]]},
 audit:{title:"Admin Audit Log",table:"admin_audit_log",select:"id,actor_user_id,action,target_type,target_id,created_at",cols:[["id","ID"],["actor_user_id","Actor"],["action","Action"],["target_type","Target"],["target_id","Target ID"],["created_at","Time"]]}
};


async function loadBusinessProfile(){
 moduleStatus.textContent="Founder business profile is loading…";
 const {data,error}=await supabase.functions.invoke("department-admin-management",{body:{action:"business_profile_get"}});
 if(error||!data?.success)throw new Error(data?.error||error?.message||"Business profile unavailable.");
 const p=data.profile||{};
 content.innerHTML='<h3>TaskBuddy Business Profile</h3><p class="admin-muted">Founder-only business identity. Enter only verified legal and contact details. Blank fields remain blank; no legal registration information is invented.</p><div style="display:flex;align-items:center;gap:14px;margin:12px 0 18px"><img src="./taskbuddy-icon.svg" alt="TaskBuddy" style="width:72px;height:72px"><div><strong>'+esc(p.brand_name||"TaskBuddy")+'</strong><div class="admin-muted">'+esc(p.slogan||"Everyday help. Trusted local partners.")+'</div><div class="admin-muted">4D: Discover · Connect · Book · Grow</div></div></div><form id="business-profile-form" class="admin-form"><label>Brand name<input name="brand_name" maxlength="100" required value="'+esc(p.brand_name||"TaskBuddy")+'"></label><label>Brand slogan<input name="slogan" maxlength="180" required value="'+esc(p.slogan||"Everyday help. Trusted local partners.")+'"></label><label>Registered legal name<input name="legal_name" maxlength="160" value="'+esc(p.legal_name||"")+'"></label><label>Business email<input name="business_email" type="email" maxlength="254" value="'+esc(p.business_email||"")+'"></label><label>Business phone<input name="business_phone" type="tel" maxlength="30" value="'+esc(p.business_phone||"")+'"></label><label>Official website<input name="website_url" type="url" maxlength="300" placeholder="https://..." value="'+esc(p.website_url||"")+'"></label><label>Registered address<textarea name="registered_address" maxlength="500">'+esc(p.registered_address||"")+'</textarea></label><div class="admin-form-grid"><label>City<input name="city" maxlength="100" value="'+esc(p.city||"")+'"></label><label>State<input name="state" maxlength="100" value="'+esc(p.state||"")+'"></label><label>PIN code<input name="postal_code" maxlength="12" value="'+esc(p.postal_code||"")+'"></label></div><label>GSTIN (15 characters)<input name="gstin" maxlength="15" value="'+esc(p.gstin||"")+'"></label><label>PAN last 4 characters only<input name="pan_last4" maxlength="4" value="'+esc(p.pan_last4||"")+'"></label><label>Udyam registration number<input name="udyam_registration" maxlength="40" value="'+esc(p.udyam_registration||"")+'"></label><button type="submit">Save verified business profile</button></form><p class="admin-muted">Legal identifiers are restricted to the Founder Admin backend. Do not upload full Aadhaar or other unnecessary identity documents here.</p>';
 const form=$("business-profile-form");
 form.addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(form),payload=Object.fromEntries(["brand_name","slogan","legal_name","business_email","business_phone","website_url","registered_address","city","state","postal_code","gstin","pan_last4","udyam_registration"].map(k=>[k,String(fd.get(k)||"").trim()]));const btn=form.querySelector("button[type=submit]");btn.disabled=true;moduleStatus.textContent="Saving business profile securely…";try{const saved=await supabase.functions.invoke("department-admin-management",{body:{action:"business_profile_save",...payload}});if(saved.error||!saved.data?.success)throw new Error(saved.data?.error||saved.error?.message||"Business profile save failed.");moduleStatus.textContent="Business profile saved."+(saved.data.audit_recorded?" Audit entry recorded.":" Audit entry could not be recorded; review Security/Audit.");await loadBusinessProfile();}catch(err){moduleStatus.textContent="Business profile save failed: "+err.message;btn.disabled=false;}});
 moduleStatus.textContent="Founder-only business profile loaded.";
}

async function loadProfitLoss(){
 moduleStatus.textContent="Verified finance and paid expense totals are loading…";
 const result=await supabase.functions.invoke("department-admin-management",{body:{action:"profit_loss"}});
 if(result.error||!result.data?.success)throw new Error(result.data?.error||result.error?.message||"Profit & Loss summary unavailable.");
 const s=result.data.summary||{},money=v=>"₹"+Number(v||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
 const cards=[["Platform fee credits",money(s.platform_fee_credits)],["Paid operating expenses",money(s.paid_operating_expenses)],["Operating result before tax",money(s.operating_result_before_tax)],["Pending expenses",money(s.pending_expenses)],["Refunds (separate)",money(s.recorded_refunds)],["Partner payouts (separate)",money(s.partner_payouts)],["Customer payment volume",money(s.customer_payment_volume)]];
 content.innerHTML='<h3>Business Profit & Loss</h3><p class="admin-muted">Calculated from recorded platform-fee credits and paid operating expenses in Supabase. Refunds, partner payouts and customer payment volume are shown separately to avoid double counting. This is a management view before tax, not statutory accounts.</p><div class="admin-kpis">'+cards.map(x=>'<div class="admin-kpi"><strong>'+esc(x[1])+'</strong><span>'+esc(x[0])+'</span></div>').join("")+'</div>'+(result.data.warning?'<p class="admin-warning">'+esc(result.data.warning)+'</p>':'')+'<p class="admin-muted">Rows counted: '+esc(s.ledger_rows_counted||0)+' finance ledger · '+esc(s.expense_rows_counted||0)+' expenses. Empty records produce ₹0.00; no sample revenue or costs are generated.</p>';
 if(currentAdminRole!=="admin"){moduleStatus.textContent="Aggregate Profit & Loss loaded. Individual expense records are restricted to Founder.";return;}
 const expenses=await supabase.functions.invoke("department-admin-management",{body:{action:"expenses_list"}});
 if(expenses.error||!expenses.data?.success)throw new Error(expenses.data?.error||expenses.error?.message||"Expense register unavailable.");
 const categories=[["rent","Rent"],["salary","Salary"],["partner_incentive","Partner incentives"],["marketing","Marketing"],["software","Software"],["telecom","Telecom"],["travel","Travel"],["legal","Legal"],["compliance","Compliance"],["bank_charges","Bank charges"],["equipment","Equipment"],["office_supplies","Office supplies"],["other","Other"]];
 content.innerHTML+='<h4 style="margin-top:20px">Record operating expense</h4><form id="business-expense-form" class="admin-form"><div class="admin-form-grid"><label>Date<input name="expense_date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></label><label>Category<select name="category">'+categories.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join("")+'</select></label><label>Vendor / payee<input name="vendor_name" maxlength="160"></label><label>Amount (₹)<input name="amount" type="number" min="0.01" step="0.01" required></label><label>GST amount (₹)<input name="gst_amount" type="number" min="0" step="0.01" value="0"></label><label>Payment status<select name="payment_status"><option value="pending">Pending</option><option value="paid">Paid</option></select></label><label>Payment method<select name="payment_method"><option value="">Not specified</option><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="card">Card</option><option value="other">Other</option></select></label><label>Payment reference<input name="payment_reference" maxlength="160"></label></div><label>Description<input name="description" maxlength="1000" minlength="3" required></label><label>Receipt reference (optional)<input name="receipt_reference" maxlength="300" placeholder="Invoice / receipt number or secure file reference"></label><button type="submit">Save expense record</button></form><h4 style="margin-top:20px">Expense register</h4>'+table(expenses.data.expenses||[],[["expense_date","Date"],["category","Category"],["vendor_name","Vendor"],["description","Description"],["amount","Amount"],["gst_amount","GST"],["payment_status","Status"],["payment_method","Method"],["payment_reference","Reference"],["receipt_reference","Receipt reference"]].map(x=>({key:x[0],label:x[1]})))+'<div id="expense-status-actions">'+(expenses.data.expenses||[]).map(x=>'<article data-expense="'+esc(x.id)+'" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:9px;margin:7px 0;border:1px solid #31536e;border-radius:10px"><span style="flex:1;min-width:170px">'+esc(x.category)+' · '+money(Number(x.amount)+Number(x.gst_amount))+' · '+esc(x.payment_status)+'</span><select data-expense-status><option value="pending">Pending</option><option value="paid">Paid</option><option value="voided">Voided</option></select><button type="button" data-expense-save>Update status</button></article>').join("")+'</div>';
 const form=$("business-expense-form");
 form.addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(form),payload=Object.fromEntries(["expense_date","category","vendor_name","description","amount","gst_amount","payment_status","payment_method","payment_reference","receipt_reference"].map(k=>[k,String(fd.get(k)||"").trim()]));const btn=form.querySelector("button[type=submit]");btn.disabled=true;try{const saved=await supabase.functions.invoke("department-admin-management",{body:{action:"expense_create",...payload}});if(saved.error||!saved.data?.success)throw new Error(saved.data?.error||saved.error?.message||"Expense could not be saved.");moduleStatus.textContent="Expense record saved."+(saved.data.audit_recorded?" Audit entry recorded.":" Audit entry could not be recorded.");await loadProfitLoss();}catch(err){moduleStatus.textContent="Expense save failed: "+err.message;btn.disabled=false;}});
 content.querySelectorAll("[data-expense]").forEach(card=>{const row=(expenses.data.expenses||[]).find(x=>x.id===card.dataset.expense),select=card.querySelector("[data-expense-status]");select.value=row.payment_status;card.querySelector("[data-expense-save]").addEventListener("click",async e=>{const btn=e.currentTarget,next=select.value;if(next==="voided"&&!confirm("Void this expense record? This removes it from the operating P&L."))return;btn.disabled=true;try{const updated=await supabase.functions.invoke("department-admin-management",{body:{action:"expense_update_status",id:row.id,payment_status:next}});if(updated.error||!updated.data?.success)throw new Error(updated.data?.error||updated.error?.message||"Expense status update failed.");moduleStatus.textContent="Expense status updated."+(updated.data.audit_recorded?" Audit entry recorded.":" Audit entry could not be recorded.");await loadProfitLoss();}catch(err){moduleStatus.textContent="Expense update failed: "+err.message;btn.disabled=false;}});});
 moduleStatus.textContent="Profit & Loss and Founder expense register loaded from Supabase.";
}

async function loadFinance(){
 moduleStatus.textContent="Loading Finance ledger and Customer Wallet records…";
 const {data,error}=await supabase.functions.invoke("department-admin-management",{body:{action:"finance"}});
 if(error||!data?.success)throw new Error(data?.error||error?.message||"Finance ledger unavailable.");
 const summary=data.summary||{};
 const cards=[["Ledger entries",summary.ledger_entries??0],["Recorded credits","₹"+Number(summary.recorded_credits||0).toFixed(2)],["Recorded debits","₹"+Number(summary.recorded_debits||0).toFixed(2)],["Pending entries",summary.pending_entries??0]];
 if(currentAdminRole==="department_admin"){
  content.innerHTML='<h3>Finance & Ledger</h3><p class="admin-muted">Department Finance access is aggregate-only. Individual Customer Wallet balances, transactions, personal records and manual adjustments remain Founder-only.</p><div class="admin-kpis">'+cards.map(x=>'<div class="admin-kpi"><strong>'+esc(x[1])+'</strong><span>'+esc(x[0])+'</span></div>').join("")+'</div>';
  moduleStatus.textContent="Aggregate Finance summary loaded from secure backend.";
  return;
 }
 const rowsLive=data.entries||[];
 const [walletAccountsRes,walletLedgerRes,onlineTxRes,refundsRes,payoutsRes,qrSessionsRes,paymentOrdersRes]=await Promise.all([
   supabase.from("taskbuddy_customer_wallet_accounts").select("customer_user_id,balance_paise,wallet_status,currency,created_at,updated_at").order("updated_at",{ascending:false}).limit(1000),
   supabase.from("taskbuddy_customer_wallet_ledger").select("id,customer_user_id,entry_type,direction,amount_paise,balance_after_paise,status,payment_order_id,booking_id,gateway,gateway_payment_id,description,created_by,created_at").order("created_at",{ascending:false}).limit(1000),
   supabase.from("taskbuddy_finance_transactions").select("id,transaction_type,status,direction,booking_id,customer_user_id,partner_user_id,payment_order_id,gateway,gateway_order_id,gateway_transaction_id,gross_paise,platform_fee_paise,tax_paise,gateway_fee_paise,gateway_fee_tax_paise,partner_payable_paise,net_platform_amount_paise,payment_method,description,occurred_at,settled_at").order("created_at",{ascending:false}).limit(1000),
   supabase.from("taskbuddy_finance_refunds").select("id,transaction_id,payment_order_id,booking_id,customer_user_id,requested_by,approved_by,status,reason_code,reason,amount_paise,currency,gateway,gateway_refund_id,requested_at,approved_at,completed_at").order("requested_at",{ascending:false}).limit(1000),
   supabase.from("taskbuddy_partner_payouts").select("id,partner_user_id,booking_id,status,amount_paise,currency,payout_method,beneficiary_name_snapshot,beneficiary_reference_masked,gateway_transfer_id,gateway_payout_id,prepared_at,approved_at,paid_at,failure_code,failure_reason,created_at").order("created_at",{ascending:false}).limit(1000),
   supabase.from("taskbuddy_payment_qr_sessions").select("id,booking_id,customer_user_id,partner_user_id,creator_role,gateway,gateway_qr_code_id,gateway_payment_id,amount_paise,currency,status,image_url,expires_at,paid_at,created_at").order("created_at",{ascending:false}).limit(1000),
   supabase.from("taskbuddy_payment_orders").select("id,order_id,booking_id,customer_user_id,amount,currency,purpose,status,gateway,gateway_order_id,gateway_payment_id,gateway_payment_method,payment_status_detail,created_at,paid_at").order("created_at",{ascending:false}).limit(1000)
  ]);
  for(const result of [walletAccountsRes,walletLedgerRes,onlineTxRes,refundsRes,payoutsRes,qrSessionsRes,paymentOrdersRes])if(result.error)throw result.error;
  const walletAccounts=walletAccountsRes.data||[],walletLedger=walletLedgerRes.data||[],onlineTx=onlineTxRes.data||[],refunds=refundsRes.data||[],payouts=payoutsRes.data||[],qrSessions=qrSessionsRes.data||[],paymentOrders=paymentOrdersRes.data||[];
  const walletMoney=v=>"₹"+(Number(v||0)/100).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
 const accountCards=walletAccounts.map(w=>'<article data-wallet-customer="'+esc(w.customer_user_id)+'" style="padding:13px;margin:9px 0;border:1px solid #31536e;border-radius:13px;background:#102d48"><strong>Customer Wallet</strong><div class="admin-muted">Customer ID: '+esc(w.customer_user_id)+'</div><div class="admin-muted">Balance: '+walletMoney(w.balance_paise)+' · Status: '+esc(w.wallet_status)+' · Currency: INR</div><div class="admin-muted">Updated: '+esc(w.updated_at||"—")+'</div><label class="admin-muted">Status action reason<input data-wallet-reason maxlength="300" placeholder="Reason for freeze/unfreeze" style="width:100%;padding:9px;margin-top:5px"></label><button type="button" data-wallet-status="'+(w.wallet_status==="frozen"?"active":"frozen")+'">'+(w.wallet_status==="frozen"?"Unfreeze Wallet":"Freeze Wallet")+'</button><form data-wallet-adjust style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px"><label class="admin-muted">Adjustment<select name="direction" style="width:100%;padding:8px"><option value="credit">Credit</option><option value="debit">Debit</option></select></label><label class="admin-muted">Amount (₹)<input name="amount" type="number" min="0.01" step="0.01" required style="width:100%;padding:8px"></label><label class="admin-muted" style="grid-column:1/-1">Reason<input name="reason" minlength="5" maxlength="300" required style="width:100%;padding:8px"></label><button type="submit" style="grid-column:1/-1">Founder approve adjustment</button></form></article>');
 const ledgerRows=walletLedger.map(w=>({...w,amount_display:walletMoney(w.amount_paise),balance_display:walletMoney(w.balance_after_paise)}));
 content.innerHTML='<h3>Finance & Ledger</h3><p class="admin-muted">Verified ledger entries from the secure backend. Money movement is not initiated from this screen. No sample transactions are generated.</p><div class="admin-kpis">'+cards.map(x=>'<div class="admin-kpi"><strong>'+esc(x[1])+'</strong><span>'+esc(x[0])+'</span></div>').join("")+'</div><h4 style="margin-top:18px">Recent finance ledger entries</h4>'+table(rowsLive,[["created_at","Date"],["entry_type","Entry"],["direction","Direction"],["amount","Amount"],["currency","Currency"],["status","Status"],["booking_id","Booking"],["partner_user_id","Partner"],["external_reference","Reference"],["description","Description"]].map(([key,label])=>({key,label})))+'<h4 style="margin-top:22px">Customer Wallet Management</h4><p class="admin-muted">Wallet balance is separate from Rewards Points. Wallet funds are usable only for TaskBuddy services and cannot be withdrawn. Manual balance changes require Founder Admin authorization, a reason and an immutable audit entry.</p><div class="admin-kpis"><div class="admin-kpi"><strong>'+walletAccounts.length+'</strong><span>Wallet accounts in latest 1,000</span></div><div class="admin-kpi"><strong>'+walletMoney(walletAccounts.reduce((n,x)=>n+Number(x.balance_paise||0),0))+'</strong><span>Recorded wallet liability in this page</span></div><div class="admin-kpi"><strong>'+walletLedger.length+'</strong><span>Latest wallet transactions</span></div></div>'+ (accountCards.join("")||'<p class="admin-muted">No Customer Wallet accounts have been created yet.</p>')+'<h4 style="margin-top:18px">Customer Wallet Transaction Ledger · Latest 1,000</h4>'+table(ledgerRows,[["created_at","Time"],["customer_user_id","Customer"],["entry_type","Type"],["direction","Direction"],["amount_display","Amount"],["balance_display","Balance after"],["status","Status"],["payment_order_id","Payment order"],["booking_id","Booking"],["gateway","Gateway"],["gateway_payment_id","Gateway payment"],["description","Description"]].map(([key,label])=>({key,label})))+'<p class="admin-muted">Wallet history is append-only. Corrections must be new reversal or adjustment entries; old transactions are not edited or deleted.</p><h4 style="margin-top:22px">Online Payment Transactions · '+onlineTx.length+'</h4>'+table(onlineTx,[["occurred_at","Time"],["transaction_type","Type"],["status","Status"],["direction","Direction"],["gross_paise","Gross paise"],["platform_fee_paise","Platform fee paise"],["tax_paise","Tax paise"],["gateway_fee_paise","Gateway fee paise"],["gateway_fee_tax_paise","Gateway fee tax paise"],["partner_payable_paise","Partner payable paise"],["net_platform_amount_paise","Net platform paise"],["gateway","Gateway"],["gateway_transaction_id","Gateway transaction"],["booking_id","Booking"],["customer_user_id","Customer"],["partner_user_id","Partner"]].map(([key,label])=>({key,label})))+'<h4 style="margin-top:22px">Payment Orders · '+paymentOrders.length+'</h4>'+table(paymentOrders,[["created_at","Created"],["order_id","Order"],["booking_id","Booking"],["customer_user_id","Customer"],["amount","Amount ₹"],["purpose","Purpose"],["status","Status"],["gateway","Gateway"],["gateway_order_id","Gateway order"],["gateway_payment_id","Gateway payment"],["paid_at","Paid"]].map(([key,label])=>({key,label})))+'<h4 style="margin-top:22px">Refund Register · '+refunds.length+'</h4>'+table(refunds,[["requested_at","Requested"],["booking_id","Booking"],["customer_user_id","Customer"],["amount_paise","Amount paise"],["status","Status"],["reason_code","Reason code"],["reason","Reason"],["gateway","Gateway"],["gateway_refund_id","Gateway refund"],["approved_at","Approved"],["completed_at","Completed"]].map(([key,label])=>({key,label})))+'<h4 style="margin-top:22px">Partner Payout Register · '+payouts.length+'</h4>'+table(payouts,[["created_at","Created"],["partner_user_id","Partner"],["booking_id","Booking"],["amount_paise","Amount paise"],["status","Status"],["payout_method","Method"],["beneficiary_reference_masked","Beneficiary masked"],["gateway_transfer_id","Transfer ID"],["gateway_payout_id","Payout ID"],["approved_at","Approved"],["paid_at","Paid"],["failure_reason","Failure reason"]].map(([key,label])=>({key,label})))+'<h4 style="margin-top:22px">QR Payment Sessions · '+qrSessions.length+'</h4>'+table(qrSessions,[["created_at","Created"],["booking_id","Booking"],["customer_user_id","Customer"],["partner_user_id","Partner"],["amount_paise","Amount paise"],["status","Status"],["gateway_qr_code_id","Gateway QR"],["gateway_payment_id","Payment ID"],["expires_at","Expires"],["paid_at","Paid"]].map(([key,label])=>({key,label})))+'<p class="admin-muted">Read-only financial registers; this screen does not execute refunds or payouts. Gateway and bank transfers remain disabled until test validation and explicit Founder approval.</p></p><p class="admin-muted">Gateway and bank transfers remain disabled until test validation and explicit Founder approval.</p>';
 content.querySelectorAll("[data-wallet-customer]").forEach(card=>{
  const customerId=card.dataset.walletCustomer;
  card.querySelector("[data-wallet-status]")?.addEventListener("click",async e=>{
   const button=e.currentTarget,reason=card.querySelector("[data-wallet-reason]").value.trim();
   if(reason.length<5){moduleStatus.textContent="Enter at least 5 characters explaining the Wallet status change.";return;}
   button.disabled=true;
   try{const next=button.dataset.walletStatus;const {data:change,error:changeError}=await supabase.rpc("taskbuddy_admin_set_customer_wallet_status",{p_customer_user_id:customerId,p_wallet_status:next,p_reason:reason});if(changeError)throw changeError;if(!change?.success)throw new Error("Wallet status change was not confirmed.");moduleStatus.textContent="Customer Wallet "+next+". Status change and audit record saved.";await loadFinance();}
   catch(err){moduleStatus.textContent="Wallet status change failed: "+err.message;button.disabled=false;}
  });
  card.querySelector("[data-wallet-adjust]")?.addEventListener("submit",async e=>{
   e.preventDefault();const form=e.currentTarget,fd=new FormData(form),amount=Number(fd.get("amount")),direction=String(fd.get("direction")),reason=String(fd.get("reason")||"").trim(),button=form.querySelector("button[type=submit]");
   if(!Number.isFinite(amount)||amount<=0||Math.round(amount*100)!==amount*100||reason.length<5){moduleStatus.textContent="Enter a valid amount and a reason of at least 5 characters.";return;}
   button.disabled=true;
   try{const {data:change,error:changeError}=await supabase.rpc("taskbuddy_admin_adjust_customer_wallet",{p_customer_user_id:customerId,p_direction:direction,p_amount_paise:Math.round(amount*100),p_reason:reason,p_idempotency_key:"admin-wallet-"+crypto.randomUUID()});if(changeError)throw changeError;if(!change?.success)throw new Error("Wallet adjustment was not confirmed.");moduleStatus.textContent="Wallet adjustment saved. Before: "+walletMoney(change.balance_before_paise)+" · After: "+walletMoney(change.balance_after_paise)+". Audit record saved.";await loadFinance();}
   catch(err){moduleStatus.textContent="Wallet adjustment failed: "+err.message;button.disabled=false;}
  });
 });
 moduleStatus.textContent="Finance ledger and Customer Wallet register loaded · "+walletAccounts.length+" accounts · "+walletLedger.length+" latest transactions.";
}
async function loadCashManagement(){
 if(currentAdminRole!=="admin")throw new Error("Central Cash Management is Founder Admin only.");
 const [limits,collections,obligations,refills,settlements,partners]=await Promise.all([
  supabase.from("taskbuddy_partner_cash_limits").select("*").order("updated_at",{ascending:false}).limit(1000),
  supabase.from("taskbuddy_cash_collections").select("*").order("collected_at",{ascending:false}).limit(1000),
  supabase.from("taskbuddy_partner_cash_obligations").select("*").order("created_at",{ascending:false}).limit(1000),
  supabase.from("taskbuddy_partner_cash_refills").select("*").order("submitted_at",{ascending:false}).limit(1000),
  supabase.from("taskbuddy_partner_cash_settlements").select("*").order("created_at",{ascending:false}).limit(1000),
  supabase.from("partner_profiles").select("user_id,display_name").order("created_at",{ascending:false}).limit(1000)
 ]);
 for(const r of [limits,collections,obligations,refills,settlements,partners])if(r.error)throw r.error;
 const money=v=>"₹"+(Number(v||0)/100).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
 const names=new Map((partners.data||[]).map(p=>[p.user_id,p.display_name||p.user_id]));
 const decorate=(rows,fields)=>rows.map(x=>({...x,...Object.fromEntries(fields.map(([k,fn])=>[k,fn(x)]))}));
 const l=decorate(limits.data||[],[["partner_name",x=>names.get(x.partner_user_id)||x.partner_user_id],["limit",x=>money(x.cash_limit_paise)],["outstanding",x=>money(x.collected_cash_outstanding_paise)],["available",x=>money(x.available_cash_limit_paise)]]);
 const c=decorate(collections.data||[],[["partner_name",x=>names.get(x.partner_user_id)||x.partner_user_id],["amount",x=>money(x.amount_paise)]]);
 const o=decorate(obligations.data||[],[["partner_name",x=>names.get(x.partner_user_id)||x.partner_user_id],["amount",x=>money(x.amount_paise)],["outstanding",x=>money(x.outstanding_paise)]]);
 const r=decorate(refills.data||[],[["partner_name",x=>names.get(x.partner_user_id)||x.partner_user_id],["amount",x=>money(x.amount_paise)]]);
 const s=decorate(settlements.data||[],[["partner_name",x=>names.get(x.partner_user_id)||x.partner_user_id],["amount",x=>money(x.amount_paise)]]);
 const options=(partners.data||[]).map(x=>'<option value="'+esc(x.user_id)+'">'+esc(x.display_name||"Partner")+' · '+esc(x.user_id)+'</option>').join("");
 content.innerHTML='<h3>Central Cash Management</h3><p class="admin-muted">Global Cash register. Cash Limit measures the TaskBuddy platform-fee/tax share allocated from confirmed Customer cash collections, not Partner earnings already retained.</p>'+
 '<form id="cashLimitForm" class="admin-form"><label>Partner<select name="partner" required><option value="">Select Partner</option>'+options+'</select></label><label>Cash Limit (₹)<input name="limit" type="number" min="0" step="0.01" required></label><label>Reason<input name="reason" minlength="5" maxlength="300" required></label><button type="submit">Save Cash Limit</button></form>'+
 '<h4>Partner Cash Limits</h4>'+table(l,[["partner_name","Partner"],["partner_user_id","Partner ID"],["limit","Limit"],["outstanding","TaskBuddy share outstanding"],["available","Available capacity"],["limit_status","Status"],["block_reason","Block reason"]].map(([key,label])=>({key,label})))+
 '<h4>Cash Collections</h4>'+table(c,[["collected_at","Date"],["booking_id","Booking"],["customer_user_id","Customer"],["partner_name","Partner"],["amount","Amount"],["collection_stage","Stage"],["status","Status"]].map(([key,label])=>({key,label})))+
 '<div id="cashVerifyActions">'+c.filter(x=>["reported","customer_confirmed"].includes(x.status)).map(x=>'<article data-cash="'+esc(x.id)+'" class="admin-kpi" style="margin:8px 0"><b>'+esc(x.booking_id)+' · '+esc(x.amount)+'</b><p class="admin-muted">'+esc(x.partner_name)+' · '+esc(x.status)+'</p><input data-reason minlength="5" placeholder="Verification reason"><button type="button" data-verify>Verify collection</button></article>').join("")+'</div>'+
 '<h4>TaskBuddy Cash Obligations</h4>'+table(o,[["created_at","Created"],["booking_id","Booking"],["partner_name","Partner"],["obligation_type","Type"],["amount","Original amount"],["outstanding","Outstanding"],["status","Status"]].map(([key,label])=>({key,label})))+
 '<h4>Cash Refills</h4>'+table(r,[["submitted_at","Submitted"],["partner_name","Partner"],["amount","Amount"],["refill_method","Method"],["status","Status"],["gateway_payment_id","Gateway payment"],["verified_at","Verified"],["rejection_reason","Reason"]].map(([key,label])=>({key,label})))+
 '<h4>Cash Settlements</h4>'+table(s,[["settled_at","Settled"],["partner_name","Partner"],["obligation_id","Obligation"],["amount","Amount"],["settlement_method","Method"],["status","Status"]].map(([key,label])=>({key,label})))+'<p class="admin-muted">Latest 1,000 records per register are shown here. Historical export/pagination remains a required follow-up before financial reconciliation.</p>';
 $("cashLimitForm").addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(e.currentTarget),amount=Number(fd.get("limit")),reason=String(fd.get("reason")||"").trim(),button=e.submitter;if(!Number.isFinite(amount)||amount<0||Math.round(amount*100)!==amount*100||reason.length<5){moduleStatus.textContent="Enter a valid limit and reason.";return;}button.disabled=true;try{const {data,error}=await supabase.rpc("taskbuddy_admin_set_partner_cash_limit",{p_partner_user_id:String(fd.get("partner")),p_cash_limit_paise:Math.round(amount*100),p_reason:reason});if(error)throw error;if(!data?.success)throw new Error("Cash Limit update not confirmed.");moduleStatus.textContent="Cash Limit saved and audited.";await loadCashManagement();}catch(err){moduleStatus.textContent=err.message;button.disabled=false;}});
 content.querySelectorAll("[data-cash]").forEach(card=>card.querySelector("[data-verify]").addEventListener("click",async e=>{const reason=card.querySelector("[data-reason]").value.trim(),button=e.currentTarget;if(reason.length<5){moduleStatus.textContent="Verification reason is required.";return;}button.disabled=true;try{const {data,error}=await supabase.rpc("taskbuddy_admin_verify_cash_collection",{p_collection_id:card.dataset.cash,p_reason:reason});if(error)throw error;if(!data?.success)throw new Error("Verification not confirmed.");moduleStatus.textContent="Cash collection verified and obligation posted.";await loadCashManagement();}catch(err){moduleStatus.textContent=err.message;button.disabled=false;}}));
 moduleStatus.textContent="Central Cash Management loaded: "+l.length+" limits, "+c.length+" collections, "+o.length+" obligations, "+r.length+" refills, "+s.length+" settlements.";
}
async function loadReports(){
 moduleStatus.textContent="Calculating operational reports from the secure backend…";
 const {data,error}=await supabase.functions.invoke("department-admin-management",{body:{action:"reports"}});
 if(error||!data?.success)throw new Error(data?.error||error?.message||"Reports unavailable.");
 const totals=data.totals||[];
 if(currentAdminRole==="department_admin"){
  content.innerHTML='<h3>Reports & Analytics</h3><p class="admin-muted">This department receives aggregate totals only. Customer, Partner, Booking and payment-level personal records are not exposed.</p>'+table(totals,[{key:"metric",label:"Metric"},{key:"total",label:"Total"}]);
  moduleStatus.textContent="Aggregate-only reports loaded.";
  return;
 }
 const stats=data.status_stats||[];
 content.innerHTML='<h3>Reports & Analytics</h3><p class="admin-muted">Calculated from live Supabase records through the secure backend. Status breakdowns are capped at 5,000 records per source. Revenue is not estimated from booking totals; use the verified Finance Ledger.</p><div class="admin-kpis">'+stats.map(x=>'<div class="admin-kpi"><strong>'+esc(x.total)+'</strong><span>'+esc(x.metric)+'</span></div>').join("")+'</div><h4 style="margin-top:18px">Platform totals</h4>'+table(totals,[{key:"metric",label:"Metric"},{key:"total",label:"Live records"}]);
 moduleStatus.textContent="Reports calculated from live database.";
}

async function loadApprovals(){
 moduleStatus.textContent="Loading Founder approval queue…";
 const {data,error}=await supabase.functions.invoke("department-admin-management",{body:{action:"approvals_list"}});
 if(error||!data?.success)throw new Error(data?.error||error?.message||"Approval queue unavailable.");
 const list=data.approvals||[];
 content.innerHTML='<h3>Founder Approvals</h3><p class="admin-muted">Approval decisions are recorded here. Approving a request does not itself execute a payment, refund, suspension or policy change; those actions need their own verified backend handler.</p><form class="admin-form" id="approval-form"><label>Action key<input name="action_key" required maxlength="100" placeholder="e.g. activate_service_area"></label><label>Request title<input name="title" required maxlength="160"></label><label>Details<textarea name="details" required maxlength="2000" style="min-height:74px"></textarea></label><label>Target type<input name="target_type" maxlength="80" placeholder="optional"></label><label>Target ID<input name="target_id" maxlength="120" placeholder="optional"></label><button type="submit">Create approval request</button></form><h4>Approval queue</h4>'+table(list,[["created_at","Created"],["title","Request"],["action_key","Action"],["target_type","Target type"],["target_id","Target ID"],["status","Status"],["decision_note","Decision note"],["decided_at","Decision time"]].map(([key,label])=>({key,label})))+'<div id="approval-actions" style="display:grid;gap:8px;margin-top:12px">'+list.filter(x=>x.status==="pending").map(x=>'<div style="border:1px solid #31536e;border-radius:12px;padding:12px" data-approval-id="'+esc(x.id)+'"><strong>'+esc(x.title)+'</strong><p class="admin-muted">'+esc(x.details)+'</p><input data-decision-note placeholder="Decision note (required for reject)" maxlength="500" style="width:100%;padding:10px;margin:6px 0"><div style="display:flex;gap:8px"><button data-approval-decision="approved" type="button">Approve request</button><button class="secondary" data-approval-decision="rejected" type="button">Reject request</button></div></div>').join("")+'</div>';
 $("approval-form").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,fd=new FormData(form),button=form.querySelector("button[type=submit]");button.disabled=true;try{const res=await supabase.functions.invoke("department-admin-management",{body:{action:"approvals_create",action_key:String(fd.get("action_key")).trim(),title:String(fd.get("title")).trim(),details:String(fd.get("details")).trim(),target_type:String(fd.get("target_type")||"").trim(),target_id:String(fd.get("target_id")||"").trim()}});if(res.error||!res.data?.success)throw new Error(res.data?.error||res.error?.message||"Approval request could not be created.");await loadApprovals();moduleStatus.textContent="Approval request created and audit logged.";}catch(err){moduleStatus.textContent="Approval request failed: "+err.message;button.disabled=false;}});
 content.querySelectorAll("[data-approval-decision]").forEach(button=>button.addEventListener("click",async()=>{const wrap=button.closest("[data-approval-id]"),id=wrap.dataset.approvalId,note=wrap.querySelector("[data-decision-note]").value.trim(),decision=button.dataset.approvalDecision;if(decision==="rejected"&&!note){moduleStatus.textContent="Enter a decision note before rejecting this request.";return;}button.disabled=true;try{const res=await supabase.functions.invoke("department-admin-management",{body:{action:"approvals_decide",id,decision,decision_note:note}});if(res.error||!res.data?.success)throw new Error(res.data?.error||res.error?.message||"Decision save failed.");await loadApprovals();moduleStatus.textContent=res.data.message||"Decision saved and audit logged.";}catch(err){moduleStatus.textContent="Decision save failed: "+err.message;button.disabled=false;}}));
 moduleStatus.textContent=list.length+" approval requests loaded.";
}


function directorySearchMarkup(accountType){
 const label=accountType==="customer"?"Customer":"Partner";
 return '<section style="padding:14px;margin:0 0 16px;border:1px solid #31536e;border-radius:14px;background:#0c2540"><h3 style="margin:0 0 6px">'+label+' Directory Search</h3><p class="admin-muted">Search by name, email, mobile number or User ID. Full personal details are available only to authorized roles.</p><form id="directory-search-form" style="display:flex;gap:8px;flex-wrap:wrap"><input name="query" type="search" minlength="2" maxlength="100" required placeholder="Name / email / mobile / User ID" style="flex:1;min-width:190px;padding:11px;border-radius:9px;border:1px solid #52708b;background:#081a2a;color:#fff"><button type="submit">Search</button></form><div id="directory-search-status" class="admin-muted" style="margin-top:8px"></div><div id="directory-search-results"></div><div id="directory-detail" style="margin-top:12px"></div></section>';
}
function renderDirectoryRows(label,items){
 if(!Array.isArray(items)||!items.length)return '<h4>'+esc(label)+'</h4><p class="admin-muted">No records found.</p>';
 const keys=Object.keys(items[0]).filter(k=>!["object_path","latitude","longitude"].includes(k)).slice(0,9);
 return '<h4>'+esc(label)+'</h4>'+table(items,keys.map(k=>({key:k,label:k.replace(/_/g," ")})));
}
async function bindDirectorySearch(accountType){
 const form=$("directory-search-form");if(!form)return;
 const status=$("directory-search-status"),results=$("directory-search-results"),detail=$("directory-detail");
 let lastQuery="";
 async function search(query){
  lastQuery=query;status.textContent="Searching secure TaskBuddy directory…";results.innerHTML="";detail.innerHTML="";
  const {data,error}=await supabase.functions.invoke("department-admin-management",{body:{action:"directory_search",account_type:accountType,query}});
  if(error||!data?.success)throw new Error(data?.error||error?.message||"Directory search failed.");
  const rowsLive=data.results||[];
  status.textContent=rowsLive.length+" matching accounts found."+(data.truncated?" Search is capped to the first 20,000 Auth accounts.":"");
  if(!rowsLive.length){results.innerHTML='<p class="admin-muted">No matching '+(accountType==="customer"?"Customer":"Partner")+' accounts.</p>';return;}
  results.innerHTML=rowsLive.map((r,i)=>'<article data-directory-index="'+i+'" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px;margin:8px 0;border:1px solid #31536e;border-radius:11px;background:#102d48"><div style="min-width:190px;flex:1"><strong>'+esc(r.display_name||r.email||r.user_id)+'</strong><div class="admin-muted">'+esc(r.email||"Email unavailable")+' · '+esc(r.phone||"Phone unavailable")+'</div><div class="admin-muted">Status: '+esc(r.account_status)+' · Email verified: '+(r.email_confirmed?"Yes":"No")+' · Mobile verified: '+(r.phone_confirmed?"Yes":"No")+'</div><small class="admin-muted">User ID: '+esc(r.user_id)+'</small></div><button type="button" data-directory-view>View full file</button></article>').join("");
  results.querySelectorAll("[data-directory-view]").forEach(btn=>btn.addEventListener("click",async()=>{
   const row=rowsLive[Number(btn.closest("[data-directory-index]").dataset.directoryIndex)];btn.disabled=true;detail.innerHTML='<p class="admin-muted">Loading secure account file…</p>';
   try{
    const res=await supabase.functions.invoke("department-admin-management",{body:{action:"directory_detail",account_type:accountType,user_id:row.user_id}});
    if(res.error||!res.data?.success)throw new Error(res.data?.error||res.error?.message||"Account details unavailable.");
    const d=res.data;
     const sections=accountType==="customer"?[
      ["Account",d.user?[d.user]:[]],["Profile",d.profile?[d.profile]:[]],["Addresses",d.addresses||[]],["Bookings",d.bookings||[]],["Booking Event History",d.booking_events||[]],["Admin Action History",d.admin_action_history||[]],["Payment Orders",d.payments||[]],["Wallet Account",d.wallet_account?[d.wallet_account]:[]],["Wallet Transaction Ledger",d.wallet_ledger||[]],["Online Finance Transactions",d.finance_transactions||[]],["Refunds & Reversals",d.refunds||[]],["Cash Collection Confirmations",d.cash_collections||[]],["QR Payment Sessions",d.qr_sessions||[]],["Booking Start OTP History (no OTP codes)",d.booking_start_challenges||[]],["Booking Completion OTP History (no OTP codes)",d.booking_completion_challenges||[]],["Booking Stage OTP History (no OTP codes)",d.booking_otp_challenges||[]],["Account Deletion Requests",d.account_deletion_requests||[]],["Notification Preferences",d.notification_preferences?[d.notification_preferences]:[]],["Notification Devices (tokens hidden)",d.notification_devices||[]],["User Preferences",d.user_preferences?[d.user_preferences]:[]],["Support Tickets",d.support_tickets||[]],["App Feedback",d.feedback||[]],["App Error Events",d.error_events||[]],["SAARTHI Conversations",d.saarthi_conversations||[]],["SAARTHI Messages",d.saarthi_messages||[]]
     ]:[
      ["Account",d.user?[d.user]:[]],["Profile",d.profile?[d.profile]:[]],["Bookings",d.bookings||[]],["Booking Event History",d.booking_events||[]],["Admin Action History",d.admin_action_history||[]],["KYC Verified Identity Checks (masked)",d.identity_checks||[]],["KYC Legal Profile Submissions",d.kyc_submissions||[]],["Compliance & Vehicle Documents (masked)",d.compliance_documents||[]],["Live Photo Review Records",d.live_photos||[]],["Basic Skills",d.basic_skills||[]],["Skill & Training Documents",d.skill_documents||[]],["Service Categories",d.services||[]],["Service Areas",d.areas||[]],["Cash Limit",d.cash_limit?[d.cash_limit]:[]],["Cash Collections",d.cash_collections||[]],["Cash Obligations",d.cash_obligations||[]],["Cash Refills",d.cash_refills||[]],["Cash Settlements",d.cash_settlements||[]],["Online Finance Transactions",d.finance_transactions||[]],["Partner Earnings Ledger",d.ledger||[]],["Payout History",d.payouts||[]],["QR Payment Sessions",d.qr_sessions||[]],["KYC Access Audit",d.kyc_access_audit||[]],["Notification Preferences",d.notification_preferences?[d.notification_preferences]:[]],["Notification Devices (tokens hidden)",d.notification_devices||[]],["User Preferences",d.user_preferences?[d.user_preferences]:[]],["Support Tickets",d.support_tickets||[]],["App Feedback",d.feedback||[]],["App Error Events",d.error_events||[]],["SAARTHI Conversations",d.saarthi_conversations||[]],["SAARTHI Messages",d.saarthi_messages||[]]
     ];
     const visibleSections=sections.filter(x=>x[1]!==undefined);
     const accountAction=currentAdminRole==="admin"?'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" data-directory-status="'+(d.user.account_status==="suspended"?"active":"suspended")+'">'+(d.user.account_status==="suspended"?"Reactivate Account":"Suspend Account")+'</button></div>':'<p class="admin-muted">Department Admin access is read-only.</p>';
     detail.innerHTML='<article style="padding:13px;border:1px solid #467092;border-radius:12px;background:#102d48"><h3 style="margin-top:0">'+esc(row.display_name||row.email||row.user_id)+' · '+(accountType==="customer"?"Customer":"Partner")+' 360° File</h3><nav data-directory-sections style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0">'+visibleSections.map((x,i)=>'<button type="button" data-directory-section="'+i+'" class="'+(i===0?"active":"")+'">'+esc(x[0])+'</button>').join("")+'</nav><div data-directory-section-panel></div><div data-directory-actions></div></article>';
     const sectionPanel=detail.querySelector("[data-directory-section-panel]"),sectionButtons=[...detail.querySelectorAll("[data-directory-section]")];
     const renderSection=index=>{const section=visibleSections[index];sectionButtons.forEach((b,i)=>b.classList.toggle("active",i===index));sectionPanel.innerHTML=renderDirectoryRows(section[0],Array.isArray(section[1])?section[1]:[]);const actions=detail.querySelector("[data-directory-actions]");actions.innerHTML=section[0]==="Account"?accountAction:["Wallet Account","Wallet Transaction Ledger","Payment Orders","Online Finance Transactions","Refunds & Reversals","Payout History","QR Payment Sessions"].includes(section[0])?'<button type="button" data-open-wallet-finance>Open Finance & Wallet Management</button>':["Cash Limit","Cash Collections","Cash Obligations","Cash Refills","Cash Settlements"].includes(section[0])?'<button type="button" data-open-cash-management>Open Central Cash Management</button>':section[0]==="Bookings"?'<button type="button" data-open-bookings>Open Booking Management</button>':section[0]==="Support Tickets"?'<button type="button" data-open-support>Open Support Management</button>':["KYC Verified Identity Checks (masked)","KYC Legal Profile Submissions","Compliance & Vehicle Documents (masked)","Live Photo Review Records","Skill & Training Documents"].includes(section[0])?'<button type="button" data-open-kyc>Open Partner KYC Review</button>':"";actions.querySelector("[data-open-wallet-finance]")?.addEventListener("click",()=>loadModule("finance"));actions.querySelector("[data-open-cash-management]")?.addEventListener("click",()=>loadModule("cash-management"));actions.querySelector("[data-open-bookings]")?.addEventListener("click",()=>loadModule("bookings"));actions.querySelector("[data-open-support]")?.addEventListener("click",()=>loadModule("support"));actions.querySelector("[data-open-kyc]")?.addEventListener("click",()=>loadModule("kyc"));};
     sectionButtons.forEach((button,index)=>button.addEventListener("click",()=>renderSection(index)));renderSection(0);
     const statusButton=detail.querySelector("[data-directory-status]");
    if(statusButton)statusButton.addEventListener("click",async()=>{
     const next=statusButton.dataset.directoryStatus,reason=next==="suspended"?prompt("Suspension reason (required):"):"";
     if(next==="suspended"&&!String(reason||"").trim())return;
     statusButton.disabled=true;
     try{
      const action=await supabase.functions.invoke("department-admin-management",{body:{action:"directory_set_status",account_type:accountType,user_id:row.user_id,status:next,reason}});
      if(action.error||!action.data?.success)throw new Error(action.data?.error||action.error?.message||"Account status could not be updated.");
      await search(lastQuery);
      status.textContent=action.data.message+(action.data.audit_recorded?" Audit entry recorded.":" Warning: audit entry could not be recorded.");
     }catch(err){status.textContent="Account control failed: "+err.message;statusButton.disabled=false;}
    });
   }catch(err){detail.innerHTML='<p class="admin-error">Account file could not be loaded: '+esc(err.message)+'</p>';}
   finally{btn.disabled=false;}
  }));
 }
 form.addEventListener("submit",async e=>{e.preventDefault();const query=String(new FormData(form).get("query")||"").trim();if(query.length<2){status.textContent="Enter at least 2 characters.";return;}try{await search(query);}catch(err){status.textContent="Search failed: "+err.message;}});
}
async function loadCustomerDirectory(){
 content.innerHTML=directorySearchMarkup("customer")+'<p class="admin-muted">Customer directory is connected to Supabase Auth and customer profile, address, booking, payment-order, support and feedback records. Customer data is not fabricated.</p>';
 await bindDirectorySearch("customer");
 moduleStatus.textContent="Customer directory ready. Search by name, email, mobile number or User ID.";
}

async function loadPartnersAdmin(){
 const [{data,error},{data:kycFlag,error:flagError}]=await Promise.all([
  supabase.from("partner_profiles").select("user_id,display_name,city,state,onboarding_status,availability_status,vehicle_type,created_at").order("created_at",{ascending:false}).limit(100),
  supabase.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","partner_kyc_provider").maybeSingle()
 ]);
 if(error)throw error;if(flagError)throw flagError;
 const ids=(data||[]).map(x=>x.user_id),kycRequired=!!kycFlag?.enabled;
 const [vr,skills,docs]=await Promise.all([
  ids.length?supabase.from("partner_identity_verifications").select("partner_user_id,identity_type,status").in("partner_user_id",ids):Promise.resolve({data:[],error:null}),
  ids.length?supabase.from("partner_basic_skill_declarations").select("partner_user_id,skill_key,can_perform").in("partner_user_id",ids):Promise.resolve({data:[],error:null}),
  ids.length?supabase.from("partner_skill_documents").select("partner_user_id,status").in("partner_user_id",ids):Promise.resolve({data:[],error:null})
 ]);
 for(const r of [vr,skills,docs])if(r.error)throw r.error;
 const required=["aadhaar","pan","driving_license"];
 const verified=new Set();
 for(const id of ids){if(required.every(t=>(vr.data||[]).some(x=>x.partner_user_id===id&&x.identity_type===t&&x.status==="verified")))verified.add(id);}
 const skillLabels={cleaning_support:"Cleaning",parcel_pickup_drop:"Pickup/drop",delivery:"Delivery",carrying_items:"Carrying",basic_household_tasks:"Household"};
 const skillCount=id=>(skills.data||[]).filter(x=>x.partner_user_id===id&&x.can_perform).length;
 const skillSummary=id=>(skills.data||[]).filter(x=>x.partner_user_id===id).map(x=>(skillLabels[x.skill_key]||x.skill_key)+": "+(x.can_perform?"Yes":"No")).join(" · ")||"Not declared";
 const docCounts=id=>{const list=(docs.data||[]).filter(x=>x.partner_user_id===id);return {approved:list.filter(x=>x.status==="approved").length,pending:list.filter(x=>x.status==="pending"||x.status==="under_review").length};};
 const superAdmin=currentAdminRole==="admin";
 const ready=p=>(!!p.display_name?.trim()&&!!p.city?.trim()&&!!p.state?.trim()&&skillCount(p.user_id)===5&&(!kycRequired||verified.has(p.user_id)));
 content.innerHTML=directorySearchMarkup("partner")+'<h3>Partner Operations & Activation</h3><p class="admin-muted">'+(kycRequired?'Partner KYC provider is ON: provider identity checks and all five basic-skill declarations are required before activation.':'Partner KYC provider is OFF: Founder can manually review profile and all five basic-skill declarations, then activate for basic eligible work. Driving and two-wheeler pickup/drop remain restricted until required licence/RC verification is available.')+' All activation and suspension decisions are Founder-controlled.</p>'+((data||[]).map(p=>{const dc=docCounts(p.user_id),count=skillCount(p.user_id),ok=ready(p);return '<article data-partner="'+esc(p.user_id)+'" style="padding:13px;margin:9px 0;border:1px solid #31536e;border-radius:12px;background:#102d48"><strong>'+esc(p.display_name)+'</strong><div class="admin-muted">'+esc(p.city)+', '+esc(p.state)+' · '+esc(p.vehicle_type)+'</div><div class="admin-muted">Onboarding: '+esc(p.onboarding_status)+' · Availability: '+esc(p.availability_status)+'</div><div class="admin-muted">Basic skills declared: '+count+'/5 · '+esc(skillSummary(p.user_id))+' · Skill documents: '+dc.approved+' approved / '+dc.pending+' pending · Provider KYC: '+(kycRequired?(verified.has(p.user_id)?'verified':'pending'):'paused; manual profile review')+'</div>'+(superAdmin&&p.onboarding_status!=="verified"&&ok?'<button type="button" data-partner-activate>Founder approve & activate</button>':superAdmin&&p.onboarding_status!=="verified"?'<div class="hint">Activation locked: complete profile, all five basic-skill declarations'+(kycRequired?' and required provider identity checks':'')+'.</div>':'')+(superAdmin&&p.onboarding_status==="verified"?'<button type="button" data-partner-deactivate class="secondary">Suspend Partner</button>':'')+'</article>';}).join("")||'<p class="admin-muted">No Partner accounts registered yet.</p>');
 await bindDirectorySearch("partner");
 content.querySelectorAll("[data-partner-activate]").forEach(btn=>btn.addEventListener("click",async()=>{const id=btn.closest("[data-partner]").dataset.partner;btn.disabled=true;try{const {error}=await supabase.from("partner_profiles").update({onboarding_status:"verified",availability_status:"offline",updated_at:new Date().toISOString()}).eq("user_id",id);if(error)throw error;try{const partner=data.find(x=>x.user_id===id);await writeAdminAudit("partner_activated","partner",id,{onboarding_status:partner?.onboarding_status,availability_status:partner?.availability_status},{onboarding_status:"verified",availability_status:"offline"});}catch(auditError){console.error("Partner activation audit failed",auditError);}moduleStatus.textContent=kycRequired?"Partner activated after provider KYC and basic-skill checks; starts OFFLINE.":"Partner manually activated by Founder while provider KYC remains OFF; sensitive vehicle/licence-dependent services stay restricted.";await loadPartnersAdmin();}catch(e){moduleStatus.textContent="Partner activation failed: "+e.message;btn.disabled=false;}}));
 content.querySelectorAll("[data-partner-deactivate]").forEach(btn=>btn.addEventListener("click",async()=>{const id=btn.closest("[data-partner]").dataset.partner;btn.disabled=true;try{const {error}=await supabase.from("partner_profiles").update({onboarding_status:"suspended",availability_status:"offline",updated_at:new Date().toISOString()}).eq("user_id",id);if(error)throw error;try{const partner=data.find(x=>x.user_id===id);await writeAdminAudit("partner_suspended","partner",id,{onboarding_status:partner?.onboarding_status,availability_status:partner?.availability_status},{onboarding_status:"suspended",availability_status:"offline"});}catch(auditError){console.error("Partner suspension audit failed",auditError);}moduleStatus.textContent="Partner suspended and forced offline.";await loadPartnersAdmin();}catch(e){moduleStatus.textContent="Partner suspension failed: "+e.message;btn.disabled=false;}}));
 moduleStatus.textContent=(data||[]).length+" Partner profiles loaded · "+(kycRequired?"provider KYC activation mode":"manual activation mode (KYC provider paused)")+".";
}

async function loadFeatureControls(){
 moduleStatus.textContent="Loading platform feature controls…";
 const {data,error}=await supabase.from("taskbuddy_feature_controls").select("feature_key,display_name,description,enabled,category,is_locked,updated_at").order("category").order("display_name");
 if(error)throw error;
 const groups={apps:"Apps & Access",operations:"Operations",partner_controls:"Partner Controls",ai_controls:"SAARTHI AI Permissions",integrations:"Pending Integrations",finance:"Finance & Wallet",platform:"Platform"};
 content.innerHTML='<h3>Platform Feature Control Center</h3><p class="admin-muted">All controls use the shared Supabase backend. Customer and Partner app access can be managed separately. Booking limits apply by service area and category. AI, Cashfree, Partner KYC and Maps remain OFF until provider credentials and end-to-end tests are complete.</p><label style="display:block;margin:12px 0">Admin action note <input id="feature-control-note" maxlength="300" placeholder="Reason for this change (required)" style="width:100%;padding:11px;margin-top:6px;border-radius:9px;border:1px solid #52708b;background:#081a2a;color:#fff"></label>'+Object.entries(groups).map(([key,label])=>{const list=(data||[]).filter(x=>x.category===key);return list.length?'<h4 style="margin:18px 0 8px">'+label+'</h4>'+list.map(x=>'<article data-feature="'+esc(x.feature_key)+'" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:13px;margin:8px 0;border:1px solid #31536e;border-radius:13px;background:#102d48"><div style="flex:1;min-width:190px"><strong>'+esc(x.display_name)+'</strong><div class="admin-muted">'+esc(x.description)+'</div><small class="admin-muted">Key: '+esc(x.feature_key)+' · Updated: '+esc(x.updated_at||"—")+'</small></div><label style="display:flex;align-items:center;gap:8px;color:#fff"><input type="checkbox" data-feature-toggle '+(x.enabled?'checked':'')+' style="width:20px;height:20px" '+(x.is_locked?'disabled':'')+'><b>'+(x.enabled?'ON':'OFF')+'</b></label></article>').join(""):''}).join("")+'<h4 style="margin-top:20px">Recent switch audit</h4><div id="feature-audit-list" class="admin-muted">Loading audit…</div>';
 content.querySelectorAll("[data-feature-toggle]").forEach(toggle=>toggle.addEventListener("change",async()=>{const card=toggle.closest("[data-feature]"),key=card.dataset.feature,row=(data||[]).find(x=>x.feature_key===key),next=toggle.checked,note=$("feature-control-note").value.trim();if(!note){toggle.checked=!next;moduleStatus.textContent="Enter an action note before changing a feature switch.";return;}if(row?.is_locked){toggle.checked=!next;return;}toggle.disabled=true;try{const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error("Admin session expired.");const {data:change,error:changeError}=await supabase.rpc("admin_set_taskbuddy_feature_control",{p_feature_key:key,p_enabled:next,p_note:note});if(changeError)throw changeError;if(!change?.success)throw new Error("Feature switch was not saved.");moduleStatus.textContent=row.display_name+" "+(next?"enabled":"disabled")+". Change and audit saved atomically.";await loadFeatureControls();}catch(e){toggle.checked=!next;moduleStatus.textContent="Feature control update failed: "+e.message;}finally{toggle.disabled=false;}}));
 const audit=await supabase.from("taskbuddy_feature_control_audit").select("feature_key,old_enabled,new_enabled,note,actor_user_id,created_at").order("created_at",{ascending:false}).limit(30);
 if(audit.error)throw audit.error;
 $("feature-audit-list").innerHTML=table(audit.data||[],[["created_at","Time"],["feature_key","Feature"],["old_enabled","Old"],["new_enabled","New"],["note","Admin note"],["actor_user_id","Admin"]].map(([key,label])=>({key,label})));
 moduleStatus.textContent=(data||[]).length+" backend feature switches loaded. Changes are audited.";
}
async function loadBookingsAdmin(){
 const {data,error}=await supabase.from("bookings").select("id,booking_number,customer_user_id,partner_user_id,service_category_id,service_area_id,task_description,required_skill_name,requested_date,requested_time,booking_status,payment_status,estimated_subtotal,platform_fee,gst_amount,estimated_total,advance_percent,quote_approved_at,created_at").order("created_at",{ascending:false}).limit(100);
 if(error)throw error;
 const rowsLive=data||[];
 content.innerHTML='<h3>Bookings, Quotes & Partner Dispatch</h3><p class="admin-muted">Founder can set a manual quote and send eligible booking offers to active, online Partners who selected the exact service and area. Partner acceptance is atomic: only the first eligible acceptance gets the booking. Customer scope/time/price changes still require approval.</p>'+rowsLive.map(b=>'<article data-booking="'+esc(b.id)+'" style="border:1px solid #31536e;border-radius:13px;padding:13px;margin:10px 0;background:#102d48"><strong>Booking #'+esc(b.booking_number)+'</strong><div class="admin-muted">'+esc(b.task_description)+' · '+esc(b.requested_date)+' '+esc(b.requested_time)+'</div><div class="admin-muted">Specialist skill: '+esc(b.required_skill_name||"None — general matching") +'</div><div class="admin-muted">Status: '+esc(b.booking_status)+' · Partner: '+esc(b.partner_user_id||"Unassigned")+' · Quote: ₹'+esc(b.estimated_total)+' · Customer approval: '+(b.quote_approved_at?'Approved':'Pending')+'</div><form data-quote-form style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:10px"><label class="admin-muted">Base amount<input name="subtotal" type="number" min="0" step="0.01" value="'+esc(b.estimated_subtotal)+'" style="width:100%;padding:8px"></label><label class="admin-muted">Platform fee<input name="fee" type="number" min="0" step="0.01" value="'+esc(b.platform_fee)+'" style="width:100%;padding:8px"></label><label class="admin-muted">GST amount<input name="gst" type="number" min="0" step="0.01" value="'+esc(b.gst_amount)+'" style="width:100%;padding:8px"></label><label class="admin-muted">Advance %<select name="advance" style="width:100%;padding:8px"><option value="50" '+(Number(b.advance_percent)===50?'selected':'')+'>50%</option><option value="100" '+(Number(b.advance_percent)===100?'selected':'')+'>100% (Gift)</option></select></label><button type="submit">Save Founder Quote</button></form><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><select data-admin-status style="flex:1;min-width:170px;padding:9px"><option value="requested" '+(b.booking_status==="requested"?'selected':'')+'>Requested</option><option value="matching" '+(b.booking_status==="matching"?'selected':'')+'>Matching</option><option value="assigned" '+(b.booking_status==="assigned"?'selected':'')+'>Assigned</option><option value="partner_en_route" '+(b.booking_status==="partner_en_route"?'selected':'')+'>Partner en route</option><option value="in_progress" '+(b.booking_status==="in_progress"?'selected':'')+'>In progress</option><option value="awaiting_customer_approval" '+(b.booking_status==="awaiting_customer_approval"?'selected':'')+'>Awaiting Customer approval</option><option value="completed" '+(b.booking_status==="completed"?'selected':'')+'>Completed</option><option value="cancelled" '+(b.booking_status==="cancelled"?'selected':'')+'>Cancelled</option><option value="disputed" '+(b.booking_status==="disputed"?'selected':'')+'>Disputed</option></select><button type="button" data-admin-save-status>Save status</button></div>'+(b.partner_user_id?'':'<button type="button" data-dispatch-booking style="margin-top:10px">Send to eligible Partners</button>')+'</article>').join("")||'<p class="admin-muted">No booking records yet.</p>';
 content.querySelectorAll("[data-quote-form]").forEach(form=>form.addEventListener("submit",async e=>{e.preventDefault();const card=form.closest("[data-booking]"),booking=rowsLive.find(x=>x.id===card.dataset.booking),fd=new FormData(form),subtotal=Number(fd.get("subtotal")),fee=Number(fd.get("fee")),gst=Number(fd.get("gst")),advance=Number(fd.get("advance"));if([subtotal,fee,gst].some(x=>!Number.isFinite(x)||x<0))return moduleStatus.textContent="Quote amounts must be valid non-negative numbers.";const total=Number((subtotal+fee+gst).toFixed(2));const {error}=await supabase.from("bookings").update({estimated_subtotal:subtotal,platform_fee:fee,gst_amount:gst,estimated_total:total,advance_percent:advance,quote_approved_at:null,updated_at:new Date().toISOString()}).eq("id",booking.id);if(error){moduleStatus.textContent="Quote save failed: "+error.message;return;}const {data:{user}}=await supabase.auth.getUser();if(user){const {error:eventError}=await supabase.from("booking_events").insert({booking_id:booking.id,actor_user_id:user.id,actor_role:"admin",event_type:"admin_quote_updated",details:{subtotal,platform_fee:fee,gst_amount:gst,estimated_total:total,advance_percent:advance}});if(eventError)moduleStatus.textContent="Quote saved, but audit event failed: "+eventError.message;}moduleStatus.textContent="Founder quote saved: ₹"+total.toFixed(2)+". Payment gateway remains disabled.";await loadBookingsAdmin();}));
 content.querySelectorAll("[data-admin-save-status]").forEach(btn=>btn.addEventListener("click",async()=>{const card=btn.closest("[data-booking]"),booking=rowsLive.find(x=>x.id===card.dataset.booking),next=card.querySelector("[data-admin-status]").value;btn.disabled=true;try{const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error("Admin session expired.");const payload={booking_status:next,updated_at:new Date().toISOString()};if(next==="cancelled")payload.cancellation_reason="Cancelled by Founder Admin.";const {error}=await supabase.from("bookings").update(payload).eq("id",booking.id);if(error)throw error;const {error:eventError}=await supabase.from("booking_events").insert({booking_id:booking.id,actor_user_id:user.id,actor_role:"admin",event_type:"admin_status_changed",details:{from:booking.booking_status,to:next}});if(eventError)throw eventError;moduleStatus.textContent="Founder status update saved and logged.";await loadBookingsAdmin();}catch(e){moduleStatus.textContent="Status update failed: "+e.message;btn.disabled=false;}}));
 content.querySelectorAll("[data-dispatch-booking]").forEach(btn=>btn.addEventListener("click",async()=>{const card=btn.closest("[data-booking]"),booking=rowsLive.find(x=>x.id===card.dataset.booking);btn.disabled=true;try{const {data,error}=await supabase.functions.invoke("taskbuddy-booking-dispatch",{body:{booking_id:booking.id,manual_admin:true}});if(error)throw error;if(!data?.success)throw new Error(data?.error||"Partner dispatch failed.");moduleStatus.textContent=data.message||((data.matched_count||0)+" eligible Partner offers dispatched for booking #"+booking.booking_number+".");await loadBookingsAdmin();}catch(e){moduleStatus.textContent="Partner dispatch failed: "+e.message;btn.disabled=false;}}));
 moduleStatus.textContent=rowsLive.length+" bookings loaded. Dispatch is Founder-controlled.";
}


async function loadProfileSecurity(){
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)throw error||new Error("Founder session expired. Please sign in again.");
 content.innerHTML='<h3>'+(currentAdminRole==="admin"?"Founder Profile & Security":"Department Admin Profile & Security")+'</h3><p class="admin-muted">Authorized Admin account: '+esc(user.email||"Verified account")+'. Password changes require the current password and a fresh authentication check.</p><form id="founder-password-change" class="admin-form" style="max-width:520px"><label>Current password<input name="current_password" type="password" autocomplete="current-password" required></label><label>New password (minimum 12 characters)<input name="new_password" type="password" autocomplete="new-password" minlength="12" required></label><label>Confirm new password<input name="confirm_password" type="password" autocomplete="new-password" minlength="12" required></label><button type="submit">Verify current password & change password</button></form><p class="admin-muted">Forgot your current password? Sign out and use Forgot password to receive a secure recovery link.</p>';
 const form=$("founder-password-change");
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const fd=new FormData(form),currentPassword=String(fd.get("current_password")||""),nextPassword=String(fd.get("new_password")||""),confirmPassword=String(fd.get("confirm_password")||"");
  if(!currentPassword||!nextPassword||!confirmPassword){moduleStatus.textContent="All three password fields are required.";return;}
  if(nextPassword.length<12){moduleStatus.textContent="New password must contain at least 12 characters.";return;}
  if(nextPassword!==confirmPassword){moduleStatus.textContent="New password and confirmation do not match.";return;}
  if(nextPassword===currentPassword){moduleStatus.textContent="Choose a new password different from the current password.";return;}
  const submit=form.querySelector('button[type="submit"]');submit.disabled=true;moduleStatus.textContent="Current password is being verified…";
  try{
   const {data:reauth,error:reauthError}=await supabase.auth.signInWithPassword({email:user.email,password:currentPassword});
   if(reauthError)throw new Error("Current password is incorrect. Password was not changed.");
   if(!reauth?.user?.app_metadata?.taskbuddy_role||reauth.user.app_metadata.taskbuddy_role!==user.app_metadata?.taskbuddy_role||!["admin","department_admin"].includes(reauth.user.app_metadata.taskbuddy_role)||(reauth.user.app_metadata.taskbuddy_role==="department_admin"&&reauth.user.app_metadata.taskbuddy_admin_status!=="active"))throw new Error("Admin permission could not be re-verified. Password was not changed.");
   const {error:updateError}=await supabase.auth.updateUser({password:nextPassword});
   if(updateError)throw updateError;
   form.reset();moduleStatus.textContent="Password changed successfully after current-password verification.";
  }catch(err){moduleStatus.textContent="Password change failed: "+(err.message||"Unknown error");}
  finally{submit.disabled=false;}
 });
 moduleStatus.textContent="Founder profile loaded. Current password is required for every password change.";
}


async function loadDepartmentAdmins(){
 moduleStatus.textContent="Loading Department Admin directory…";
 const {data,error}=await supabase.functions.invoke("department-admin-management",{body:{action:"list"}});
 if(error||!data?.success)throw new Error(data?.error||error?.message||"Admin directory unavailable.");
 const admins=data.admins||[];
 const departments=[["customer_care","Customer Care"],["partner_operations","Partner Operations"],["booking_operations","Booking Operations"],["kyc","KYC"],["services_areas","Services & Areas"],["finance","Finance"],["reports","Reports"],["technical_operations","Technical Operations"],["security_audit","Security & Audit"]];
 content.innerHTML='<h3>Department Admin Management</h3><p class="admin-muted">Only Super Admin can add, suspend or revoke department access. Department Admins receive read-only access to their assigned data. Founder-only approvals, payouts, refunds, service activation and system controls remain restricted.</p><form id="department-admin-invite" class="admin-form"><label>Admin email<input name="email" type="email" required maxlength="254" placeholder="department.admin@example.com"></label><label>Display name<input name="display_name" maxlength="100" placeholder="Full name"></label><label>Department<select name="department" required>'+departments.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join("")+'</select></label><button type="submit">Send secure invitation</button></form><h4 style="margin-top:18px">Department Admin accounts</h4>'+admins.map(a=>'<article data-department-admin="'+esc(a.user_id)+'" style="border:1px solid #31536e;border-radius:12px;padding:12px;margin:9px 0"><strong>'+esc(a.display_name||a.email)+'</strong><div class="admin-muted">'+esc(a.email)+' · '+esc(a.department)+' · '+esc(a.status)+'</div><div class="admin-muted">Permissions: '+esc((a.permissions||[]).join(", "))+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+(a.status==="active"?'<button type="button" data-admin-status="suspended" class="secondary">Suspend access</button>':'')+(a.status==="suspended"?'<button type="button" data-admin-status="active">Reactivate access</button>':'')+(a.status!=="revoked"?'<button type="button" data-admin-status="revoked" class="secondary">Revoke access</button>':'')+'</div></article>').join("")||'<p class="admin-muted">No Department Admins added yet.</p>';
 $("department-admin-invite").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,fd=new FormData(form),button=form.querySelector("button[type=submit]");button.disabled=true;try{const res=await supabase.functions.invoke("department-admin-management",{body:{action:"invite",email:String(fd.get("email")).trim(),display_name:String(fd.get("display_name")||"").trim(),department:String(fd.get("department"))}});if(res.error||!res.data?.success)throw new Error(res.data?.error||res.error?.message||"Invitation failed.");moduleStatus.textContent=res.data.message||"Invitation sent.";await loadDepartmentAdmins();}catch(err){moduleStatus.textContent="Invitation failed: "+err.message;button.disabled=false;}});
 content.querySelectorAll("[data-admin-status]").forEach(button=>button.addEventListener("click",async()=>{const card=button.closest("[data-department-admin]");button.disabled=true;try{const res=await supabase.functions.invoke("department-admin-management",{body:{action:"set_status",user_id:card.dataset.departmentAdmin,status:button.dataset.adminStatus}});if(res.error||!res.data?.success)throw new Error(res.data?.error||res.error?.message||"Access update failed.");moduleStatus.textContent=res.data.message;await loadDepartmentAdmins();}catch(err){moduleStatus.textContent="Access update failed: "+err.message;button.disabled=false;}}));
 moduleStatus.textContent=admins.length+" Department Admin accounts loaded.";
}


async function writeAdminAudit(action,targetType,targetId,beforeState,afterState){
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)throw new Error("Admin session expired before audit logging.");
 const {error}=await supabase.from("admin_audit_log").insert({actor_user_id:user.id,action,target_type:targetType,target_id:String(targetId),before_state:beforeState||{},after_state:afterState||{}});
 if(error)throw error;
}
async function loadSupportTickets(){
 const data=await rows("support_tickets","id,requester_user_id,requester_role,subject,description,status,priority,booking_id,created_at,updated_at","created_at");
 const ids=data.map(x=>x.id);
 const messageRes=ids.length?await supabase.from("support_ticket_messages").select("id,ticket_id,sender_user_id,sender_role,message,created_at").in("ticket_id",ids).order("created_at",{ascending:true}):{data:[],error:null};
 if(messageRes.error)throw messageRes.error;
 const messages=messageRes.data||[],superAdmin=currentAdminRole==="admin";
 content.innerHTML='<h3>Support Desk</h3><p class="admin-muted">Live Customer and Partner support tickets with secure two-way message threads. Super Admin can reply and manage ticket status/priority. Department access is read-only.</p>'+table(data,[["created_at","Created"],["requester_role","Role"],["subject","Subject"],["description","Description"],["status","Status"],["priority","Priority"],["booking_id","Booking"],["requester_user_id","Requester"],["id","Ticket ID"]].map(([key,label])=>({key,label})))+'<h4>Ticket conversations</h4><div id="support-ticket-actions">'+data.map(x=>'<article data-ticket="'+esc(x.id)+'" style="border:1px solid #31536e;border-radius:12px;padding:12px;margin:9px 0"><strong>'+esc(x.subject)+'</strong><div class="admin-muted">'+esc(x.requester_role)+' · '+esc(x.status)+' · '+esc(x.priority)+'</div><div style="margin:8px 0">'+messages.filter(m=>m.ticket_id===x.id).map(m=>'<div style="padding:8px;margin:5px 0;border-radius:8px;background:'+(m.sender_role==="admin"?'#173e5c':'#0a2035')+'"><b>'+esc(m.sender_role==="admin"?"TaskBuddy Support":m.sender_role)+'</b><div>'+esc(m.message)+'</div><small class="admin-muted">'+esc(m.created_at)+'</small></div>').join("")+'</div>'+(superAdmin?'<textarea data-ticket-reply maxlength="5000" placeholder="Write a secure reply to Customer / Partner" style="width:100%;min-height:70px"></textarea><button type="button" data-ticket-send>Send reply</button><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select data-ticket-status><option value="open">Open</option><option value="in_progress">In progress</option><option value="waiting_for_customer">Waiting for customer</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select><select data-ticket-priority><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select><button type="button" data-ticket-save>Save status / priority</button></div>':'<p class="admin-muted">Read-only Department Admin view.</p>')+'</article>').join("")+'</div>';
 if(superAdmin)content.querySelectorAll("[data-ticket]").forEach(card=>{const row=data.find(x=>x.id===card.dataset.ticket),s=card.querySelector("[data-ticket-status]"),p=card.querySelector("[data-ticket-priority]");s.value=row.status;p.value=row.priority;
  card.querySelector("[data-ticket-save]").addEventListener("click",async e=>{const btn=e.currentTarget;btn.disabled=true;try{const {error}=await supabase.from("support_tickets").update({status:s.value,priority:p.value,updated_at:new Date().toISOString()}).eq("id",row.id);if(error)throw error;try{await writeAdminAudit("support_ticket_updated","support_ticket",row.id,{status:row.status,priority:row.priority},{status:s.value,priority:p.value});}catch(auditError){console.error("Support audit log failed",auditError);}moduleStatus.textContent="Support ticket updated.";await loadSupportTickets();}catch(err){moduleStatus.textContent="Ticket update failed: "+err.message;btn.disabled=false;}});
  card.querySelector("[data-ticket-send]").addEventListener("click",async e=>{const btn=e.currentTarget,box=card.querySelector("[data-ticket-reply]"),message=box.value.trim();if(!message){moduleStatus.textContent="Reply message cannot be empty.";return;}btn.disabled=true;try{const {data:{user},error:ue}=await supabase.auth.getUser();if(ue||!user)throw new Error("Admin session expired.");const {error}=await supabase.from("support_ticket_messages").insert({ticket_id:row.id,sender_user_id:user.id,sender_role:"admin",message});if(error)throw error;try{await writeAdminAudit("support_ticket_reply_sent","support_ticket",row.id,{}, {message_length:message.length});}catch(auditError){console.error("Support reply audit log failed",auditError);}moduleStatus.textContent="Support reply sent.";await loadSupportTickets();}catch(err){moduleStatus.textContent="Reply failed: "+err.message;btn.disabled=false;}});
 });
 moduleStatus.textContent=data.length+" support tickets and "+messages.length+" secure messages loaded.";
}
async function loadFeedback(){
 const data=await rows("app_feedback","id,reporter_user_id,reporter_role,app_version,feature_area,feedback_type,details,status,created_at","created_at");
 const superAdmin=currentAdminRole==="admin";
 content.innerHTML='<h3>App Feedback</h3><p class="admin-muted">Customer and Partner feedback from Supabase. Super Admin can triage and update the feedback lifecycle. Department access is read-only.</p>'+table(data,[["created_at","Created"],["reporter_role","Role"],["app_version","App version"],["feature_area","Feature"],["feedback_type","Type"],["details","Details"],["status","Status"],["reporter_user_id","Reporter"],["id","Feedback ID"]].map(([key,label])=>({key,label})))+(superAdmin?'<h4>Update feedback status</h4><div id="feedback-actions">'+data.map(x=>'<article data-feedback="'+esc(x.id)+'" style="border:1px solid #31536e;border-radius:12px;padding:12px;margin:9px 0"><strong>'+esc(x.feature_area||x.feedback_type)+'</strong><div class="admin-muted">'+esc(x.feedback_type)+' · '+esc(x.status)+'</div><select data-feedback-status><option value="received">Received</option><option value="triaged">Triaged</option><option value="in_progress">In progress</option><option value="fixed">Fixed</option><option value="closed">Closed</option></select><button type="button" data-feedback-save>Save status</button></article>').join("")+'</div>':'<p class="admin-muted">Only Super Admin can change feedback status.</p>');
 if(superAdmin)content.querySelectorAll("[data-feedback]").forEach(card=>{const row=data.find(x=>x.id===card.dataset.feedback),s=card.querySelector("[data-feedback-status]");s.value=row.status;card.querySelector("[data-feedback-save]").addEventListener("click",async e=>{const btn=e.currentTarget;btn.disabled=true;try{const {error}=await supabase.from("app_feedback").update({status:s.value,updated_at:new Date().toISOString()}).eq("id",row.id);if(error)throw error;try{await writeAdminAudit("feedback_status_updated","app_feedback",row.id,{status:row.status},{status:s.value});}catch(auditError){console.error("Feedback audit log failed",auditError);}moduleStatus.textContent="Feedback status updated.";await loadFeedback();}catch(err){moduleStatus.textContent="Feedback update failed: "+err.message;btn.disabled=false;}});});
 moduleStatus.textContent=data.length+" live feedback records loaded.";
}
async function loadAlerts(){
 const data=await rows("saarthi_alerts","id,category,severity,title,summary,status,created_at,admin_user_id","created_at");
 const superAdmin=currentAdminRole==="admin";
 content.innerHTML='<h3>Operational Alerts</h3><p class="admin-muted">Alerts already recorded in the database. SAARTHI AI remains OFF; this screen does not generate AI alerts. Assigned alerts can be acknowledged or resolved by the authorized Super Admin.</p>'+table(data,[["created_at","Created"],["severity","Severity"],["category","Category"],["title","Alert"],["summary","Summary"],["status","Status"],["admin_user_id","Assigned Admin"],["id","Alert ID"]].map(([key,label])=>({key,label})))+(superAdmin?'<div id="alert-actions">'+data.filter(x=>x.admin_user_id).map(x=>'<article data-alert="'+esc(x.id)+'" style="border:1px solid #31536e;border-radius:12px;padding:12px;margin:9px 0"><strong>'+esc(x.title)+'</strong><div class="admin-muted">'+esc(x.severity)+' · '+esc(x.status)+'</div><select data-alert-status><option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option></select><button type="button" data-alert-save>Save status</button></article>').join("")+'</div>':'<p class="admin-muted">Department Admins can view authorized alerts only.</p>');
 if(superAdmin)content.querySelectorAll("[data-alert]").forEach(card=>{const row=data.find(x=>x.id===card.dataset.alert),s=card.querySelector("[data-alert-status]");s.value=row.status;card.querySelector("[data-alert-save]").addEventListener("click",async e=>{const btn=e.currentTarget;btn.disabled=true;try{const patch={status:s.value};if(s.value==="acknowledged")patch.acknowledged_at=new Date().toISOString();if(s.value==="resolved")patch.resolved_at=new Date().toISOString();const {error}=await supabase.from("saarthi_alerts").update(patch).eq("id",row.id);if(error)throw error;try{await writeAdminAudit("alert_status_updated","saarthi_alert",row.id,{status:row.status},{status:s.value});}catch(auditError){console.error("Alert audit log failed",auditError);}moduleStatus.textContent="Alert status updated.";await loadAlerts();}catch(err){moduleStatus.textContent="Alert update failed: "+err.message;btn.disabled=false;}});});
 moduleStatus.textContent=data.length+" operational alerts loaded.";
}
async function loadDiagnostics(){
 const data=await rows("taskbuddy_error_events","id,app_id,app_version,environment,severity,error_code,error_message,screen,feature,status,admin_note,created_at","created_at");
 const superAdmin=currentAdminRole==="admin";
 content.innerHTML='<h3>Technical Diagnostics</h3><p class="admin-muted">Redacted app error telemetry from Customer, Partner and Admin clients. No passwords, tokens, request bodies or full contact details are displayed. AI diagnostics remain OFF; these are actual captured application errors.</p>'+table(data,[["created_at","Time"],["app_id","App"],["app_version","Version"],["environment","Environment"],["severity","Severity"],["error_code","Code"],["error_message","Message"],["screen","Screen"],["feature","Feature"],["status","Status"],["admin_note","Admin note"],["id","Event ID"]].map(([key,label])=>({key,label})))+(superAdmin?'<h4>Update diagnostic status</h4><div id="diagnostic-actions">'+data.map(x=>'<article data-diagnostic="'+esc(x.id)+'" style="border:1px solid #31536e;border-radius:12px;padding:12px;margin:9px 0"><strong>'+esc(x.error_code)+' · '+esc(x.app_id)+'</strong><div class="admin-muted">'+esc(x.error_message)+' · '+esc(x.status)+'</div><select data-diagnostic-status><option value="open">Open</option><option value="investigating">Investigating</option><option value="fixed">Fixed</option><option value="verified">Verified</option><option value="ignored">Ignored</option></select><input data-diagnostic-note maxlength="500" placeholder="Admin note (optional)"><button type="button" data-diagnostic-save>Save</button></article>').join("")+'</div>':'<p class="admin-muted">Technical Operations department access is read-only.</p>');
 if(superAdmin)content.querySelectorAll("[data-diagnostic]").forEach(card=>{const row=data.find(x=>x.id===card.dataset.diagnostic),s=card.querySelector("[data-diagnostic-status]"),n=card.querySelector("[data-diagnostic-note]");s.value=row.status;n.value=row.admin_note||"";card.querySelector("[data-diagnostic-save]").addEventListener("click",async e=>{const btn=e.currentTarget;btn.disabled=true;try{const {data:{user},error:ue}=await supabase.auth.getUser();if(ue||!user)throw new Error("Admin session expired.");const {error}=await supabase.from("taskbuddy_error_events").update({status:s.value,admin_note:n.value.trim()||null,resolved_by:user.id,resolved_at:["fixed","verified","ignored"].includes(s.value)?new Date().toISOString():null}).eq("id",row.id);if(error)throw error;try{await writeAdminAudit("diagnostic_status_updated","taskbuddy_error_event",row.id,{status:row.status,admin_note:row.admin_note},{status:s.value,admin_note:n.value.trim()||null});}catch(auditError){console.error("Diagnostic audit log failed",auditError);}moduleStatus.textContent="Diagnostic event updated.";await loadDiagnostics();}catch(err){moduleStatus.textContent="Diagnostic update failed: "+err.message;btn.disabled=false;}});});
 moduleStatus.textContent=data.length+" redacted diagnostic events loaded.";
}


async function loadServicesAdmin(){
 const [data,readinessRes]=await Promise.all([
  rows("service_categories","id,slug,name,description,pricing_mode,activation_status,requires_partner_opt_in","created_at"),
  supabase.functions.invoke("department-admin-management",{body:{action:"launch_readiness"}})
 ]);
 if(readinessRes.error||!readinessRes.data?.success)throw new Error(readinessRes.data?.error||readinessRes.error?.message||"Launch coverage summary unavailable.");
 const readiness=new Map((readinessRes.data.services||[]).map(x=>[x.id,x]));
 const canControl=currentAdminRole==="admin";
 const cards=(data||[]).map(service=>{
  const r=readiness.get(service.id)||{},future=service.activation_status==="future",active=service.activation_status==="active",next=future?"draft":active?"inactive":"active",label=future?"Move to Draft":active?"Deactivate":"Activate",ready=!!r.activation_ready,disabled=canControl&&next==="active"&&!ready;
  return '<article style="padding:13px;margin:9px 0;border:1px solid #31536e;border-radius:12px;background:#102d48"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><strong>'+esc(service.name)+'</strong><div class="admin-muted">'+esc(service.slug)+' · '+esc(service.activation_status)+' · '+esc(service.pricing_mode)+'</div><div class="admin-muted">Active areas: '+esc(r.active_areas??0)+' · Verified matching Partners: '+esc(r.verified_matching_partners??0)+'</div><div class="admin-muted">'+(ready?"Coverage ready for Founder review.":"Activation blocked until verified Partner and active-area coverage is ready.")+'</div></div>'+(canControl?'<button type="button" data-service-control="'+esc(service.id)+'" data-next-status="'+next+'" '+(disabled?"disabled":"")+'>'+label+'</button>':'')+'</div></article>';
 }).join("");
 content.innerHTML='<h3>Service Catalogue & Launch Controls</h3><p class="admin-muted">New categories remain Draft until an active service area and a Founder-verified Partner mapped to both the service and area are available. Furniture Assembly, Utility Bill and Materials Purchase remain excluded from launch.</p>'+(canControl?'<form class="admin-form" id="service-form"><label>Service name<input name="name" required maxlength="100"></label><label>Slug<input name="slug" required pattern="[a-z0-9-]+" maxlength="100"></label><label>Pricing model<select name="pricing_mode"><option value="scope">Scope based</option><option value="fixed">Fixed</option><option value="hourly">Hourly</option><option value="quote">Quote</option></select></label><label>Partner opt-in<select name="requires_partner_opt_in"><option value="false">No</option><option value="true">Yes</option></select></label><button type="submit">Save as Draft</button></form>':'<p class="admin-muted">Department Admin access is read-only.</p>')+table(data,[["name","Name"],["slug","Slug"],["pricing_mode","Pricing"],["activation_status","Status"],["requires_partner_opt_in","Opt-in"]].map(x=>({key:x[0],label:x[1]})))+'<h4 style="margin-top:20px">Activation readiness & controls</h4>'+(cards||'<p class="admin-muted">No service categories found.</p>');
 if(canControl){
  $("service-form").addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(e.currentTarget),payload={name:String(fd.get("name")).trim(),slug:String(fd.get("slug")).trim(),pricing_mode:String(fd.get("pricing_mode")),requires_partner_opt_in:fd.get("requires_partner_opt_in")==="true",activation_status:"draft"};const result=await supabase.from("service_categories").insert(payload);if(result.error){moduleStatus.textContent="Save failed: "+result.error.message;return;}await loadServicesAdmin();moduleStatus.textContent="Service draft saved. Activation remains coverage-gated.";});
  content.querySelectorAll("[data-service-control]").forEach(button=>button.addEventListener("click",async()=>{button.disabled=true;const result=await supabase.functions.invoke("department-admin-management",{body:{action:"service_control",service_id:button.dataset.serviceControl,status:button.dataset.nextStatus}});if(result.error||!result.data?.success){moduleStatus.textContent="Service control blocked: "+(result.data?.error||result.error?.message||"Could not update service status.");button.disabled=false;return;}await loadServicesAdmin();moduleStatus.textContent="Service status updated to "+result.data.service.activation_status+"."+(result.data.audit_recorded?" Audit entry recorded.":" Audit entry could not be recorded.")+" Coverage: "+result.data.coverage.verified_matching_partners+" verified Partners across "+result.data.coverage.active_areas+" active areas.";}));
 }
 moduleStatus.textContent=(data||[]).length+" service categories loaded · activation is Founder-controlled and coverage-gated.";
}
async function loadAreasAdmin(){
 const [data,readinessRes]=await Promise.all([
  rows("service_areas","id,name,city,state,activation_status,daily_booking_limit,postal_codes","created_at"),
  supabase.functions.invoke("department-admin-management",{body:{action:"launch_readiness"}})
 ]);
 if(readinessRes.error||!readinessRes.data?.success)throw new Error(readinessRes.data?.error||readinessRes.error?.message||"Launch coverage summary unavailable.");
 const readiness=new Map((readinessRes.data.areas||[]).map(x=>[x.id,x]));
 const canControl=currentAdminRole==="admin";
 const cards=(data||[]).map(area=>{
  const r=readiness.get(area.id)||{},active=area.activation_status==="active",next=active?"inactive":"active",ready=!!r.activation_ready,disabled=canControl&&next==="active"&&!ready;
  return '<article data-area-card="'+esc(area.id)+'" style="padding:13px;margin:9px 0;border:1px solid #31536e;border-radius:12px;background:#102d48"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><strong>'+esc(area.name)+'</strong><div class="admin-muted">'+esc(area.city)+', '+esc(area.state)+' · '+esc(area.activation_status)+'</div><div class="admin-muted">Verified Partners: '+esc(r.verified_partners??0)+' · Eligible services: '+esc(r.eligible_services??0)+'</div><div class="admin-muted">'+(ready?"Coverage ready for Founder review.":"Activation blocked until Partner, service and daily-limit requirements are met.")+'</div></div>'+(canControl?'<div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap"><label>Daily limit <input data-area-limit type="number" min="0" max="1000" step="1" value="'+esc(area.daily_booking_limit)+'" style="width:88px"></label><button type="button" data-area-save-limit>Save limit</button><button type="button" data-area-control data-next-status="'+next+'" '+(disabled?"disabled":"")+'>'+(active?"Deactivate":"Activate")+'</button></div>':'')+'</div></article>';
 }).join("");
 content.innerHTML='<h3>Launch Areas & Daily Booking Limits</h3><p class="admin-muted">Areas remain Draft until at least one Founder-verified Partner is mapped to the area and an eligible launch service. Active areas require a daily booking limit greater than zero. In-flight bookings prevent deactivation.</p>'+(canControl?'<form class="admin-form" id="area-form"><label>Area / locality<input name="name" required maxlength="100"></label><label>City<input name="city" required maxlength="100"></label><label>State<input name="state" required maxlength="100"></label><label>Postal codes (comma separated)<input name="postal_codes" placeholder="800001, 800002"></label><label>Daily booking limit<input name="daily_booking_limit" type="number" min="0" max="1000" step="1" value="0" required></label><button type="submit">Save Area as Draft</button></form>':'<p class="admin-muted">Department Admin access is read-only.</p>')+table(data,[["name","Area"],["city","City"],["state","State"],["activation_status","Status"],["daily_booking_limit","Daily limit"],["postal_codes","Postal codes"]].map(x=>({key:x[0],label:x[1]})))+'<h4 style="margin-top:20px">Area coverage & controls</h4>'+(cards||'<p class="admin-muted">No service areas created yet.</p>');
 if(canControl){
  $("area-form").addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(e.currentTarget),postal=String(fd.get("postal_codes")||"").split(",").map(x=>x.trim()).filter(Boolean),limit=Number(fd.get("daily_booking_limit"));const payload={name:String(fd.get("name")).trim(),city:String(fd.get("city")).trim(),state:String(fd.get("state")).trim(),postal_codes:postal,activation_status:"draft",daily_booking_limit:limit};const result=await supabase.from("service_areas").insert(payload);if(result.error){moduleStatus.textContent="Save failed: "+result.error.message;return;}await loadAreasAdmin();moduleStatus.textContent="Area draft saved. Set coverage and activate only after readiness checks.";});
  content.querySelectorAll("[data-area-card]").forEach(card=>{
   const area=data.find(x=>x.id===card.dataset.areaCard),limitInput=card.querySelector("[data-area-limit]");
   card.querySelector("[data-area-save-limit]").addEventListener("click",async event=>{const button=event.currentTarget;button.disabled=true;const result=await supabase.functions.invoke("department-admin-management",{body:{action:"area_control",area_id:area.id,status:area.activation_status,daily_booking_limit:Number(limitInput.value)}});if(result.error||!result.data?.success){moduleStatus.textContent="Booking limit update blocked: "+(result.data?.error||result.error?.message||"Could not update daily limit.");button.disabled=false;return;}await loadAreasAdmin();moduleStatus.textContent="Daily booking limit saved."+(result.data.audit_recorded?" Audit entry recorded.":" Audit entry could not be recorded.");});
   card.querySelector("[data-area-control]").addEventListener("click",async event=>{const button=event.currentTarget;button.disabled=true;const result=await supabase.functions.invoke("department-admin-management",{body:{action:"area_control",area_id:area.id,status:button.dataset.nextStatus,daily_booking_limit:Number(limitInput.value)}});if(result.error||!result.data?.success){moduleStatus.textContent="Area control blocked: "+(result.data?.error||result.error?.message||"Could not update area status.");button.disabled=false;return;}await loadAreasAdmin();moduleStatus.textContent="Area status updated to "+result.data.area.activation_status+"."+(result.data.audit_recorded?" Audit entry recorded.":" Audit entry could not be recorded.")+" Coverage: "+result.data.coverage.verified_partners+" verified Partners and "+result.data.coverage.eligible_services+" eligible services.";});
  });
 }
 moduleStatus.textContent=(data||[]).length+" service areas loaded · daily booking limits and activation are Founder-controlled.";
}


async function loadOtaControl(){
 if(currentAdminRole!=="admin")throw new Error("Only the Founder Super Admin can control app releases.");
 moduleStatus.textContent="Loading OTA release catalogue and device reports…";
 const {data:catalogData,error:catalogError}=await supabase.functions.invoke("taskbuddy-ota-update",{body:{action:"catalog"}});
 if(catalogError||catalogData?.error)throw new Error(catalogData?.error||catalogError?.message||"OTA catalogue unavailable.");
 const candidates=catalogData?.candidates||[];
 const {data:releases,error:releaseError}=await supabase.from("taskbuddy_ota_releases").select("*").order("created_at",{ascending:false}).limit(100);
 if(releaseError)throw releaseError;
 const {data:events,error:eventError}=await supabase.from("taskbuddy_ota_device_events").select("id,app_id,device_id,action,version_name,version_build,platform,plugin_version,percent,event_at").order("event_at",{ascending:false}).limit(250);
 if(eventError)throw eventError;
 const appNames={"com.taskbuddy.customer":"Customer App","com.taskbuddy.partner":"Partner App","com.taskbuddy.admin":"Founder / Admin App"};
 const latestFor=appId=>(releases||[]).find(r=>r.app_id===appId);
 const summary=(appId,actions)=>events.filter(e=>e.app_id===appId&&actions.includes(e.action)).length;
 const deviceOutcomes=[];
 const seenDevices=new Set();
 const outcomeActions=["app_ready","set","download_complete","update_fail","set_fail","unzip_fail","download_fail","checksum_fail","decrypt_fail","app_crash","app_crash_native","app_initialization_failure","app_anr","app_killed_low_memory","webview_render_process_gone"];
 for(const event of events){
  const key=event.app_id+"|"+event.device_id;
  if(seenDevices.has(key))continue;
  seenDevices.add(key);
  const decision=events.find(e=>e.app_id===event.app_id&&e.device_id===event.device_id&&outcomeActions.includes(e.action));
  const action=decision?.action||event.action;
  const failed=["update_fail","set_fail","unzip_fail","download_fail","checksum_fail","decrypt_fail","app_crash","app_crash_native","app_initialization_failure","app_anr","app_killed_low_memory","webview_render_process_gone"].includes(action);
  const releaseVersionConfirmed=(releases||[]).some(r=>r.app_id===event.app_id&&r.version===decision?.version_name&&["approved","paused","completed"].includes(r.status));
  const success=action==="app_ready"&&releaseVersionConfirmed;
  const outcome=success?"SUCCESS · Approved bundle ready":failed?"FAILED · "+action:action==="set"?"APPLIED · Awaiting ready confirmation":action==="download_complete"?"DOWNLOADED · Awaiting install":"PENDING · No final confirmation";
  deviceOutcomes.push({app_id:event.app_id,device_id:event.device_id,version_name:decision?.version_name||event.version_name,last_event:action,outcome,event_at:decision?.event_at||event.event_at});
 }
 const cards=candidates.map(c=>{
  const current=latestFor(c.app_id);
  const title=appNames[c.app_id]||c.app_id;
  const candidate=c.available?'<p class="admin-muted">Published candidate: <b>'+esc(c.version)+'</b> · GitHub release '+esc(c.release_tag)+'</p>':'<p class="admin-muted">No published OTA candidate found yet.</p>';
  let controls='';
  if(c.available){
   if(!current||current.version!==c.version){
    controls='<button type="button" data-ota-action="draft" data-app="'+esc(c.app_id)+'">Create Pending Release</button>';
   }else if(current.status==="pending"||current.status==="rejected"){
    controls='<button type="button" data-ota-action="approve" data-id="'+esc(current.id)+'">Approve 5% Test</button> <button type="button" data-ota-action="reject" data-id="'+esc(current.id)+'">Reject</button>';
   }else if(current.status==="approved"){
    controls='<button type="button" data-ota-action="rollout" data-id="'+esc(current.id)+'" data-percent="25">Expand to 25%</button> <button type="button" data-ota-action="rollout" data-id="'+esc(current.id)+'" data-percent="100">Release to 100%</button> <button type="button" data-ota-action="pause" data-id="'+esc(current.id)+'">Pause</button>';
   }else{
    controls='<button type="button" data-ota-action="approve" data-id="'+esc(current.id)+'">Approve 5% Test</button>';
   }
  }
  const releaseInfo=current?'<p><b>Status:</b> '+esc(current.status)+' · <b>Rollout:</b> '+esc(current.rollout_percent)+'% · <b>Version:</b> '+esc(current.version)+'</p>':'<p class="admin-muted">No release approval record yet.</p>';
  return '<article class="admin-kpi" style="margin:10px 0;padding:14px"><h4 style="margin:0 0 8px">'+esc(title)+'</h4>'+candidate+releaseInfo+'<p class="admin-muted">Download events: '+summary(c.app_id,["download_complete"])+' · Install failures: '+summary(c.app_id,["update_fail","set_fail","unzip_fail","app_crash","app_crash_native","app_initialization_failure"])+' · Download failures: '+summary(c.app_id,["download_fail","checksum_fail","decrypt_fail"])+' · Ready confirmations: '+summary(c.app_id,["app_ready"])+'</p><div style="display:flex;gap:8px;flex-wrap:wrap">'+controls+'</div></article>';
 }).join("");
 content.innerHTML='<h3>App Update Control · OTA</h3><p class="admin-muted">Every app is controlled independently. New bundles remain blocked until Founder approval. Test rollout starts at 5%; expand only after reviewing device results.</p>'+cards+'<h3 style="margin-top:22px">Per-device rollout result</h3><p class="admin-muted">SUCCESS requires the app-ready confirmation. A download or set event alone is not counted as success. Devices with no final event remain pending.</p>'+table(deviceOutcomes,[{key:"app_id",label:"App"},{key:"device_id",label:"Privacy-safe Device ID"},{key:"version_name",label:"Version"},{key:"last_event",label:"Last Event"},{key:"outcome",label:"Result"},{key:"event_at",label:"Last Seen"}])+'<h3 style="margin-top:22px">Latest Raw Device Events</h3>'+table(events,[{key:"event_at",label:"Time"},{key:"app_id",label:"App"},{key:"device_id",label:"Device ID"},{key:"action",label:"Event"},{key:"version_name",label:"Installed version"},{key:"platform",label:"Platform"},{key:"percent",label:"Download %"}]);
 content.querySelectorAll("[data-ota-action]").forEach(button=>button.addEventListener("click",async()=>{
  button.disabled=true;const action=button.dataset.otaAction;
  try{
   let result;
   if(action==="draft"){
    const c=candidates.find(x=>x.app_id===button.dataset.app);
    if(!c?.available)throw new Error("No published release candidate is available.");
    const {data:{user}}=await supabase.auth.getUser();
    result=await supabase.from("taskbuddy_ota_releases").upsert({app_id:c.app_id,version:c.version,release_tag:c.release_tag,manifest_name:c.manifest_name,status:"pending",rollout_percent:0,min_native_version_code:c.min_native_version_code,created_by:user.id},{onConflict:"app_id,version"});
   }else if(action==="approve"){
    const {data:{user}}=await supabase.auth.getUser();
    result=await supabase.from("taskbuddy_ota_releases").update({status:"approved",rollout_percent:5,approved_by:user.id,approved_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",button.dataset.id);
   }else if(action==="rollout"){
    result=await supabase.from("taskbuddy_ota_releases").update({status:"approved",rollout_percent:Number(button.dataset.percent),updated_at:new Date().toISOString()}).eq("id",button.dataset.id);
   }else if(action==="pause"){
    result=await supabase.from("taskbuddy_ota_releases").update({status:"paused",rollout_percent:0,paused_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",button.dataset.id);
   }else if(action==="reject"){
    result=await supabase.from("taskbuddy_ota_releases").update({status:"rejected",rollout_percent:0,updated_at:new Date().toISOString()}).eq("id",button.dataset.id);
   }
   if(result?.error)throw result.error;
   moduleStatus.textContent=action==="approve"?"5% test rollout approved.":action==="rollout"?"Rollout changed to "+button.dataset.percent+"%.":action==="pause"?"OTA delivery paused.":action==="reject"?"Release rejected.":"Pending release record created.";
   await loadOtaControl();
  }catch(error){moduleStatus.textContent="OTA action failed: "+(error.message||"Unknown error");button.disabled=false;}
 }));
 moduleStatus.textContent="OTA release controls loaded. Showing up to 250 recent device events.";
}

async function loadModule(name){
 activeModule=name;
 content.inert=currentAdminRole==="department_admin"&&!["profile","customers","partners","profit-loss"].includes(name);
 document.querySelectorAll("#admin-nav [data-module]").forEach(b=>b.classList.toggle("active",b.dataset.module===name));
 try{
  if(name==="profile")return await loadProfileSecurity();
  if(name==="business-profile")return await loadBusinessProfile();
  if(name==="profit-loss")return await loadProfitLoss();
  if(name==="admin-users")return await loadDepartmentAdmins();
  if(name==="overview")return await loadOverview();
   if(name==="diagnostics")return await loadDiagnostics();
  if(name==="booking-controls")return await renderBookingControls({supabase,content,moduleStatus});
  if(name==="feature-controls")return await loadFeatureControls();
  if(name==="ota-control")return await loadOtaControl();
  if(name==="customers")return await loadCustomerDirectory();
  if(name==="partners")return await loadPartnersAdmin();
  if(name==="bookings")return await loadBookingsAdmin();
  if(name==="finance")return await loadFinance();
   if(name==="cash-management")return await loadCashManagement();
  if(name==="reports")return await loadReports();
  if(name==="approvals")return await loadApprovals();
  if(name==="kyc")return await loadPartnerKyc();
  if(name==="support")return await loadSupportTickets();
  if(name==="feedback")return await loadFeedback();
  if(name==="alerts")return await loadAlerts();
  if(name==="audit"){const data=await rows("admin_audit_log","id,actor_user_id,action,target_type,target_id,before_state,after_state,created_at","created_at");content.innerHTML="<h3>Security & Audit Log</h3><p class=admin-muted>Immutable record of privileged operations.</p>"+table(data,[["created_at","Time"],["actor_user_id","Actor"],["action","Action"],["target_type","Target type"],["target_id","Target ID"],["before_state","Before"],["after_state","After"]].map(([key,label])=>({key,label})));moduleStatus.textContent=data.length+" audit records loaded.";return;}
  if(name==="services")return await loadServicesAdmin();
  if(name==="areas")return await loadAreasAdmin();
  const m=modules[name];if(!m)throw new Error("Unknown Admin module");
  const data=await rows(m.table,m.select);
  content.innerHTML='<h3>'+esc(m.title)+'</h3>'+table(data,m.cols.map(([key,label])=>({key,label})));
  moduleStatus.textContent=m.title+" loaded from Supabase. Showing up to 100 recent records.";
 }catch(e){window.TaskBuddyDiagnostics?.capture(e,{source:"admin-module",errorCode:"TB-ADMIN-MODULE",feature:name});content.innerHTML='<p class="admin-error">Could not load this module: '+esc(e.message||"Unknown error")+'</p>';moduleStatus.textContent="Module load failed. Check the authorized role and RLS permissions.";}
}
async function verifyAdmin(session){
 if(verifyInFlight)return;
 verifyInFlight=true;
 try{
  const user=session?.user;
  if(!user){if(widget){widget.destroy();widget=null;}showLoginView("login");say("Sign in with your Admin User ID and password.");return;}
  if(recoveryMode){workspace.hidden=true;showRecovery(true);say("Recovery session verified. Set a new password before opening the dashboard.");return;}
  loginBtn.hidden=true;resetBtn.hidden=true;logoutBtn.hidden=false;
  let role=user.app_metadata?.taskbuddy_role;
  if(role!=="admin"&&role!=="department_admin"){
   say("Verifying Founder account permissions…");
   const {data,error}=await supabase.functions.invoke("bootstrap-founder-admin",{body:{}});
   if(error||!data?.success){say(data?.error||error?.message||"This account is not authorized for Admin access.");await supabase.auth.signOut();return;}
   const {error:refreshError}=await supabase.auth.refreshSession();
   if(refreshError){say("Permissions were updated. Sign out and sign in again.");return;}
  }
  const {data:{user:verified},error}=await supabase.auth.getUser();
  role=verified?.app_metadata?.taskbuddy_role;
  if(error||!["admin","department_admin"].includes(String(role))){say("Admin permission could not be verified. Sign in again.");return;}
  if(role==="department_admin"&&verified.app_metadata?.taskbuddy_admin_status!=="active"){
   const adminStatus=String(verified.app_metadata?.taskbuddy_admin_status??"");
   if(adminStatus==="invited"&&emailSetupVerified&&!verified.app_metadata?.taskbuddy_login_id){
    loginPanel.hidden=false;workspace.hidden=true;showLoginView("setup");
    firstSetup.hidden=false;createCredentialsFields.hidden=false;logoutBtn.hidden=false;
    say("Invitation verified. Create your Department Admin User ID and password to activate access.");
    return;
   }
   say(adminStatus==="suspended"||adminStatus==="revoked"?"Department Admin access is suspended or revoked. Contact the Founder.":"Department Admin invitation is not active yet. Contact the Founder.");
   await supabase.auth.signOut();return;
  }
  if(new URLSearchParams(location.search).get("admin_recover_login_id")==="1"){
   const {data:recoveryData,error:recoveryError}=await supabase.functions.invoke("founder-admin-auth",{body:{action:"get_login_id"}});
   if(recoveryError||!recoveryData?.success)throw new Error(recoveryData?.error||recoveryError?.message||"User ID recovery could not be verified.");
   const recoveredId=recoveryData.login_id||"";
   history.replaceState({},document.title,location.pathname);
   loginPanel.hidden=false;workspace.hidden=true;showLoginView("login");
   if(recoveredId)loginIdEl.value=recoveredId;
   say(recoveredId?"Your User ID is: "+recoveredId+". Sign in using your User ID and password.":"No User ID is set for this account. Use your registered email and password.");
   await supabase.auth.signOut();
   return;
  }
  if(recoveryMode){workspace.hidden=true;showRecovery(true);say("Set a new password. Dashboard access remains disabled during recovery.");return;}
  if(firstSetup)firstSetup.hidden=true;
  const isSuperAdmin=role==="admin";
  currentAdminRole=role;
  const permissions=Array.isArray(verified.app_metadata?.taskbuddy_permissions)?verified.app_metadata.taskbuddy_permissions:[];
  const modulePermissions={"profit-loss":"finance.read",customers:"customers.read",partners:"partners.read",bookings:"bookings.read",services:"services.read",areas:"services.read",support:"support.read",feedback:"support.read",kyc:"kyc.read",finance:"finance.read",diagnostics:"diagnostics.read",alerts:"diagnostics.read",audit:"security.read",reports:"reports.read"};
  visibleAdminModules=new Set();
  document.querySelectorAll("#admin-nav [data-module]").forEach(button=>{
    const mod=button.dataset.module;
    const allowed=isSuperAdmin||mod==="profile"||(mod==="admin-users"&&isSuperAdmin)||(modulePermissions[mod]&&permissions.includes(modulePermissions[mod]));
    if(allowed)visibleAdminModules.add(mod);
    button.hidden=!allowed;
  });
  if(!isSuperAdmin&&(!modulePermissions[activeModule]||!permissions.includes(modulePermissions[activeModule]))) {
    activeModule=Object.keys(modulePermissions).find(mod=>permissions.includes(modulePermissions[mod]))||"profile";
  }
  if(isSuperAdmin&&!widget)widget=mountSaarthi({supabase,expectedRole:"admin"});

  loginPanel.hidden=true;workspace.hidden=false;logoutBtn.hidden=false;
  if(!adminNotifications)adminNotifications=mountTaskBuddyNotifications({supabase,expectedRole:"admin"});
  if(!adminLiveChannel)startAdminLiveSync();
  say((role==="admin"?"Super Admin session verified. Secure live modules are loading.":"Department Admin session verified. Assigned read-only modules are loading.")+(recoveredLoginIdMessage?" "+recoveredLoginIdMessage:""));recoveredLoginIdMessage="";
  await loadModule(activeModule);
 }finally{verifyInFlight=false;}
}
loginBtn.addEventListener("click",async()=>{
 const login_id=loginIdEl.value.trim(),password=passwordEl.value;
 if(!login_id||!password){say("Enter both your User ID and password.");return;}
 loginBtn.disabled=true;say("Signing in securely…");
 try{
  const {data,error}=await supabase.functions.invoke("founder-admin-auth",{body:{action:"login",login_id,password}});
  if(error||!data?.success||!data?.session)throw new Error(data?.error||error?.message||"The User ID or password is incorrect.");
  const {data:sessionData,error:setError}=await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
  if(setError||!sessionData?.session)throw new Error(setError?.message||"A secure session could not be created.");
  await verifyAdmin(sessionData.session);
 }catch(error){say("Login failed: "+(error.message||"The User ID or password is incorrect."));}
 finally{loginBtn.disabled=false;}
});
$("admin-complete-setup").addEventListener("click",async()=>{
 const login_id=$("admin-create-login-id").value.trim(),password=$("admin-create-password").value,confirm=$("admin-confirm-password").value;
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{3,31}$/.test(login_id)){say("User ID 4–32 characters ka ho: letters, numbers, dot, underscore ya hyphen.");return;}
 if(password.length<12){say("Password must contain at least 12 characters.");return;}
 if(password!==confirm){say("Password and confirmation do not match.");return;}
 const button=$("admin-complete-setup");button.disabled=true;say("Setting your Admin password securely…");
 try{
  const {data:{user},error:userError}=await supabase.auth.getUser();
  if(userError||!["admin","department_admin"].includes(String(user?.app_metadata?.taskbuddy_role??""))||!user.email_confirmed_at)throw new Error("No verified, authorized Admin session was found. Verify your email and try again.");
  const {data,error}=await supabase.functions.invoke("founder-admin-auth",{body:{action:"set_login_id",login_id,password}});
  if(error||!data?.success)throw new Error(data?.error||error?.message||"User ID could not be saved.");
  say("User ID and password created. Sign in with these credentials.");
  await supabase.auth.signOut();
  emailSetupVerified=false;history.replaceState({},document.title,location.pathname);
  firstSetup.hidden=true;loginPanel.hidden=false;showLoginView("login");loginIdEl.value=login_id;passwordEl.value="";logoutBtn.hidden=true;
 }catch(error){say("First-time setup failed: "+(error.message||"Please retry."));}
 finally{button.disabled=false;}
});
forgotUserIdBtn.addEventListener("click",()=>{showLoginView("forgot-user-id");say("Enter your registered Admin email. The login form is hidden while you recover your User ID.");});
resetBtn.addEventListener("click",()=>{showLoginView("forgot-password");say("Enter your registered Admin email. The login form is hidden while you recover your User ID.");});
$("admin-back-from-user-id").addEventListener("click",()=>{showLoginView("login");say("Admin login screen.");});
$("admin-back-from-password").addEventListener("click",()=>{showLoginView("login");say("Admin login screen.");});
$("admin-send-user-id-link").addEventListener("click",async()=>{
 const email=forgotUserEmailEl.value.trim().toLowerCase(),button=$("admin-send-user-id-link");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){say("Enter a valid registered Admin email address.");return;}
 button.disabled=true;say("Sending the secure User ID recovery link…");
 try{
  const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:"https://taskbuddy-founder-private.pages.dev/?admin_recover_login_id=1"}});
  if(error)throw error;
  say("If this is an active Admin email, a User ID recovery link has been sent. Open the link to view your User ID on this login page.");
 }catch(error){say("User ID recovery failed: "+(error.message||"Please retry."));}
 finally{button.disabled=false;}
});
$("admin-send-password-link").addEventListener("click",async()=>{
 const email=forgotPasswordEmailEl.value.trim().toLowerCase(),button=$("admin-send-password-link");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){say("Enter a valid registered Admin email address.");return;}
 button.disabled=true;say("Sending the secure password reset link…");
 try{
  const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:"https://taskbuddy-founder-private.pages.dev/"});
  if(error)throw error;
  say("If this is an authorized Admin account, a password reset link has been sent to the registered email.");
 }catch(error){say("Password reset request failed: "+(error.message||"Please retry."));}
 finally{button.disabled=false;}
});
$("admin-save-password").addEventListener("click",async()=>{
 const password=newPasswordEl.value;
 if(password.length<12){say("Choose a new password with at least 12 characters.");return;}
 const {error}=await supabase.auth.updateUser({password});
 if(error){say("Password update failed: "+error.message);return;}
 recoveryMode=false;newPasswordEl.value="";history.replaceState({},document.title,location.pathname);
 await supabase.auth.signOut();loginPanel.hidden=false;showLoginView("login");say("Password updated. Sign in with your User ID and new password.");
});
logoutBtn.addEventListener("click",async()=>{if(adminNotifications){adminNotifications.destroy();adminNotifications=null;}await supabase.auth.signOut();if(widget){widget.destroy();widget=null;}if(adminLiveChannel){supabase.removeChannel(adminLiveChannel);adminLiveChannel=null;}workspace.hidden=true;say("Aap sign out ho gaye.");});
let adminModuleStack=["overview"];
function navigateAdminModule(name){
 if(!name||name===activeModule)return;
 adminModuleStack.push(name);
 history.pushState({taskbuddyAdminModule:name},"",location.pathname+location.search);
 loadModule(name);
}
function handleAdminBack(){
 if(adminModuleStack.length>1){adminModuleStack.pop();loadModule(adminModuleStack[adminModuleStack.length-1]);}
 else if(activeModule!=="overview"){adminModuleStack=["overview"];loadModule("overview");}
}
window.addEventListener("popstate",()=>{
 if(adminModuleStack.length>1){adminModuleStack.pop();loadModule(adminModuleStack[adminModuleStack.length-1]);}
 else if(activeModule!=="overview"){adminModuleStack=["overview"];loadModule("overview");}
});
$("admin-back-button")?.addEventListener("click",()=>{
 handleAdminBack();
});
$("admin-home-button")?.addEventListener("click",()=>{
 adminModuleStack=["overview"];
 history.pushState({taskbuddyAdminModule:"overview"},"",location.pathname+location.search);
 loadModule("overview");
});
$("admin-nav").addEventListener("click",e=>{const b=e.target.closest("[data-module]");if(b)navigateAdminModule(b.dataset.module);});
const adminNavSearch=$("admin-nav-search");
if(adminNavSearch)adminNavSearch.addEventListener("input",()=>{const q=adminNavSearch.value.trim().toLowerCase();document.querySelectorAll("#admin-nav [data-module]").forEach(b=>{const authorized=visibleAdminModules.has(b.dataset.module);b.hidden=!authorized||(!!q&&!((b.textContent||"").toLowerCase().includes(q)||(b.dataset.module||"").includes(q)));});document.querySelectorAll("#admin-nav details").forEach(folder=>{const visible=[...folder.querySelectorAll("[data-module]")].some(b=>!b.hidden);folder.hidden=!visible||(!!q&&!visible);if(q&&visible)folder.open=true;});});

supabase.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){recoveryMode=true;workspace.hidden=true;showRecovery(true);say("Password recovery verified. Set a new Founder password before opening the dashboard.");return;}if(event==="SIGNED_OUT"){recoveryMode=false;workspace.hidden=true;loginPanel.hidden=false;showLoginView("login");}queueMicrotask(()=>verifyAdmin(session));});
try { await window.taskbuddyConfirmAppReady?.("com.taskbuddy.admin"); } catch (error) { console.error("[TaskBuddy OTA] Startup readiness failed:", error); }
const {data:{session}}=await supabase.auth.getSession();await verifyAdmin(session);
