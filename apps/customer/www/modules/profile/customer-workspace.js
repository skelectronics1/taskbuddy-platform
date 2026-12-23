const esc = (value) => String(value ?? "");
const money = (value) => "₹" + Number(value || 0).toFixed(2);
const el = (tag, cls, text) => { const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=esc(text); return n; };
const css = `
.tb-customer-workspace{margin-top:16px;color:#eff7ff}
.tb-customer-workspace .tbw-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:12px 0}
.tb-customer-workspace button{min-height:39px;margin:0;padding:8px 9px;font-size:12px}
.tb-customer-workspace .tbw-tabs button{background:rgba(17,48,75,.78)!important}
.tb-customer-workspace .tbw-tabs button[aria-selected="true"]{background:linear-gradient(115deg,#167bd0,#0b5eaa)!important}
.tb-customer-workspace .tbw-panel{display:none;border:1px solid rgba(125,190,235,.23);border-radius:15px;padding:14px;background:rgba(7,25,45,.72);margin-top:9px}
.tb-customer-workspace .tbw-panel.active{display:block}
.tb-customer-workspace .tbw-panel h3{margin:0 0 10px;font-size:16px}
.tb-customer-workspace .tbw-panel p,.tb-customer-workspace .tbw-panel li{font-size:12px;line-height:1.55;color:#b6cce0}
.tb-customer-workspace .tbw-panel label{font-size:12px;color:#d9eaff;margin:10px 0 5px}
.tb-customer-workspace .tbw-panel input,.tb-customer-workspace .tbw-panel textarea,.tb-customer-workspace .tbw-panel select{width:100%;min-height:40px;padding:9px;border:1px solid rgba(142,193,230,.3);border-radius:10px;background:#041323;color:#f4faff}
.tb-customer-workspace .tbw-panel textarea{min-height:78px}
.tb-customer-workspace .tbw-row{padding:10px 0;border-bottom:1px solid rgba(125,190,235,.15)}
.tb-customer-workspace .tbw-row:last-child{border-bottom:0}
.tb-customer-workspace .tbw-muted{font-size:11px;color:#9db7cf}
.tb-customer-workspace .tbw-pill{display:inline-block;border-radius:20px;padding:4px 8px;background:#173e5c;color:#ccecff;font-size:10px;font-weight:700}
.tb-customer-workspace .tbw-danger{background:#5a2530!important}
.tb-customer-workspace .tbw-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tb-customer-workspace .tbw-notice{border-radius:10px;padding:10px;background:rgba(20,74,111,.38);font-size:12px;line-height:1.5;color:#d7ecff;margin:9px 0}
@media(max-width:390px){.tb-customer-workspace .tbw-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}.tb-customer-workspace .tbw-grid{grid-template-columns:1fr}}
`;
export function mountCustomerWorkspace({supabase, expectedRole="customer"}) {
  const host=document.getElementById("customerWorkspace");
  if(!host) return {destroy(){}};
  if(host.dataset.mounted==="1") return {destroy(){}};
  host.dataset.mounted="1";
  const style=document.createElement("style"); style.textContent=css; host.append(style);
  const root=el("section","tb-customer-workspace");
  root.innerHTML=`
    <div class="dash-note"><strong>TaskBuddy Customer Centre</strong>Manage your profile, addresses, payments, support and app information securely.</div>
    <nav class="tbw-tabs" aria-label="Customer account sections">
      <button type="button" data-tab="profile" aria-selected="true">Profile</button>
      <button type="button" data-tab="addresses" aria-selected="false">Addresses</button>
      <button type="button" data-tab="wallet" aria-selected="false">Wallet</button>
      <button type="button" data-tab="payments" aria-selected="false">Payments</button>
      <button type="button" data-tab="alerts" aria-selected="false">Updates</button>
      <button type="button" data-tab="support" aria-selected="false">Support</button>
      <button type="button" data-tab="feedback" aria-selected="false">Feedback</button>
      <button type="button" data-tab="rules" aria-selected="false">Rules</button>
      <button type="button" data-tab="about" aria-selected="false">About</button>
      <button type="button" data-tab="account" aria-selected="false">Account</button>
    </nav>
    <section class="tbw-panel active" data-panel="profile"><h3>My Profile</h3><p>Your mobile number is verified during signup. Customer KYC is not required.</p>
      <form id="tbwProfile"><label>First name</label><input name="first_name" maxlength="80" required><label>Last name</label><input name="last_name" maxlength="80" required><label>Date of birth</label><input name="date_of_birth" type="date" required><label>Registered email</label><input id="tbwEmail" disabled><label>Verified mobile</label><input id="tbwPhone" disabled><button type="submit">Save profile</button></form><div class="tbw-muted" id="tbwProfileStatus"></div></section>
    <section class="tbw-panel" data-panel="addresses"><h3>Saved service addresses</h3><form id="tbwAddress"><label>Address label</label><select name="label"><option>Home</option><option>Work</option><option>Other</option></select><label>House, street and locality</label><textarea name="address_text" required maxlength="500"></textarea><div class="tbw-grid"><div><label>City</label><input name="city" required maxlength="100"></div><div><label>State</label><input name="state" required maxlength="100"></div></div><label>6-digit PIN code</label><input name="postal_code" inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" required><button type="submit">Save address</button></form><div id="tbwAddressList"></div></section>
    <section class="tbw-panel" data-panel="wallet"><h3>TaskBuddy Wallet</h3>
       <div class="tbw-notice">Wallet money can be used only for TaskBuddy services. Bank, UPI and cash withdrawals are not available. Rewards Points are separate.</div>
       <div class="tbw-row"><span class="tbw-muted">Available Wallet Balance</span><div id="tbwWalletBalance" style="font-size:28px;font-weight:850;margin:5px 0">₹0.00</div><span id="tbwWalletStatus" class="tbw-muted" role="status">Loading wallet…</span></div>
       <form id="tbwWalletTopup"><label for="tbwWalletAmount">Add Money (₹)</label><input id="tbwWalletAmount" name="amount_rupees" type="number" inputmode="decimal" min="1" step="0.01" placeholder="Enter amount" required><p class="tbw-muted">Secure payment through Razorpay. Wallet credit is confirmed only after server-side payment verification.</p><button id="tbwWalletAddButton" type="submit" disabled>Top-ups currently paused</button></form>
       <div style="display:flex;gap:8px;flex-wrap:wrap"><button id="tbwWalletRefresh" type="button" class="secondary">Refresh Wallet</button></div>
       <h3 style="margin-top:18px">Wallet Transaction History</h3><div id="tbwWalletLedger">Loading wallet transactions…</div><h3 style="margin-top:18px">Cash Collection Confirmations</h3><div id="tbwCashCollections">Loading cash collection confirmations…</div>
       <p class="tbw-muted">Every top-up, service use, refund, approved credit and reversal is recorded. Wallet funds cannot be withdrawn.</p>
     </section>
     <section class="tbw-panel" data-panel="payments"><h3>Cashfree payment testing</h3><div class="tbw-notice">Sandbox mode only. This button creates a ₹1.00 test order and never charges real money. Use Cashfree's sandbox test payment details. Actual booking payments will appear here only after a verified final quote is available.</div><button id="tbwTestPayment" type="button">Run ₹1 Sandbox Test Payment</button><div id="tbwPaymentStatus" class="tbw-muted" role="status"></div><div id="tbwCashfreeContainer" hidden class="tbw-notice" aria-label="Cashfree secure checkout"></div><h3 style="margin-top:18px">Payment history & receipts</h3><div id="tbwPaymentList">Loading…</div><p class="tbw-muted">A successful sandbox test is a gateway test record, not a customer invoice or a real payment receipt. Refunds are handled only after Admin review.</p></section>
    <section class="tbw-panel" data-panel="alerts"><h3>Booking & account updates</h3><div id="tbwUpdates">Live updates appear here when the backend records a booking or payment change. Push notifications are not enabled in this release.</div></section>
    <section class="tbw-panel" data-panel="support"><h3>TaskBuddy Support</h3><p>Raise a support request and track its status here. Push notifications are OFF; check this screen for updates.</p><form id="tbwSupport"><label>Subject</label><input name="subject" minlength="3" maxlength="160" required><label>Describe the issue</label><textarea name="description" minlength="5" maxlength="5000" required></textarea><button type="submit">Create support ticket</button></form><div id="tbwSupportStatus" class="tbw-muted"></div><h4>My support requests</h4><div id="tbwSupportHistory" class="tbw-muted">Loading support history…</div></section>
    <section class="tbw-panel" data-panel="feedback"><h3>Share app feedback</h3><form id="tbwFeedback"><label>Feedback type</label><select name="feedback_type"><option value="usability">App usability</option><option value="bug">Report a problem</option><option value="error">Other error</option><option value="performance">App performance</option></select><label>Which section?</label><select name="feature_area"><option>Customer App</option><option>Booking</option><option>Payments</option><option>SAARTHI</option><option>Account</option></select><label>Your feedback</label><textarea name="details" minlength="10" maxlength="3000" required></textarea><button type="submit">Send feedback</button></form><div id="tbwFeedbackStatus" class="tbw-muted"></div></section>
    <section class="tbw-panel" data-panel="rules"><h3>Customer service rules</h3><ul>
      <li>Customer KYC is not required. Keep your mobile number verified and account details accurate.</li>
      <li>Booking availability depends on Founder-approved service categories, active service areas and daily limits.</li>
      <li>TaskBuddy confirms scope, Partner availability and final price before payment is requested.</li>
      <li>Standard booking payment rule: 50% advance and remaining balance. Gift Service, if activated, requires 100% advance.</li>
      <li>Platform Fee and applicable GST are shown separately in the final quote.</li>
      <li>Customer approval is required before any change to scope, time, price or assigned Partner.</li>
      <li>Cleaning: Customer provides the required cleaning materials, tools and consumables.</li>
      <li>Home shifting: Customer arranges and pays for the truck/tempo. Price depends on items, floors, lift/stairs, distance and placement work.</li>
      <li>Pickup & Drop: only eligible Partner cycle/two-wheeler jobs; no three- or four-wheeler Partner deliveries at launch.</li>
      <li>Driving: only the Customer's own vehicle and a Partner with the matching valid driving licence.</li>
      <li>Pet care is opt-in routine care only. No medical or veterinary service is implied.</li>
      <li>Bank-related tasks, utility-bill errands and materials-purchase errands are not offered.</li>
      <li>Do not pay a Partner outside the app for a digital payment booking. Keep all payment and support records in TaskBuddy.</li>
      <li>Cancellation, refund and dispute requests are reviewed by TaskBuddy Admin under the applicable booking status and payment record.</li>
    </ul></section>
    <section class="tbw-panel" data-panel="about"><h3>About TaskBuddy</h3><p><strong>TaskBuddy</strong> — Everyday help. Trusted local partners.</p><p>TaskBuddy connects Customers with eligible local service Partners for Founder-approved everyday assistance. Booking availability, scope, pricing, Partner assignment and sensitive decisions remain controlled by the authorized Founder/Admin. AI assistance is optional and disabled until configured.</p><p>Customer App version: <span id="tbwAppVersion">Current release</span> · Backend: Supabase. Payment gateway is disabled until Founder enables production payment settings.</p><p><strong>MSME / Udyam registration:</strong> Enterprise name: TASK BUDDY · Udyam Registration No.: UDYAM-BR-26-0108832 · Registered: 14/12/2023 · Current classification shown on certificate: Micro · Major activity: Trading. Certificate lists household maintenance, cleaning, movers and packers, courier, web portal and pet-care activities. Public display excludes private contact and street-address details. Details transcribed from the certificate supplied for testing; official portal verification remains to be completed.</p><p><a href="https://udyamregistration.gov.in/" target="_blank" rel="noopener noreferrer">Open official Udyam Registration portal</a></p><p>For help, open Help & Support and submit a ticket. Never share OTPs, passwords, full card details or UPI PINs in chat.</p><div class="taskbuddy-legal-links" style="margin-top:14px;padding:12px;border-top:1px solid rgba(130,170,205,.25);font-size:12px;display:flex;gap:14px;flex-wrap:wrap"><a href="https://github.com/skelectronics1/taskbuddy-platform/blob/main/legal/PRIVACY_POLICY.md" target="_blank" rel="noopener noreferrer">Privacy Policy</a><a href="https://github.com/skelectronics1/taskbuddy-platform/blob/main/legal/TERMS_OF_SERVICE.md" target="_blank" rel="noopener noreferrer">Terms of Service</a></div><h3>Privacy & safety</h3><p>TaskBuddy requests permissions only when needed. Customer KYC documents are not requested. Account data is protected by authenticated access and database row-level security.</p></section>
    <section class="tbw-panel" data-panel="account"><h3>Account & security</h3><p>Sign in with your registered mobile number or email and password. Your mobile number was verified during signup. Never share your OTP, password or login credentials.</p><button id="tbwSignOut" type="button" class="tbw-danger">Sign out</button><div id="tbwAccountStatus" class="tbw-muted"></div></section>
  `;
  host.append(root);
  const appVersion=document.querySelector(".foot")?.textContent.match(/Version\s+([0-9.]+)/)?.[1]||"Current release";
  const versionNode=root.querySelector("#tbwAppVersion");
  if(versionNode)versionNode.textContent=appVersion;
  const status=(id,msg)=>{const n=root.querySelector("#"+id);if(n)n.textContent=esc(msg);};
  const currentUser=async()=>{const {data:{user},error}=await supabase.auth.getUser();if(error)throw error;if(!user)throw new Error("Customer session expired. Sign in again.");const meta=user.app_metadata||{};const roles=Array.isArray(meta.taskbuddy_roles)?meta.taskbuddy_roles:[meta.taskbuddy_role];if(!roles.includes(expectedRole))throw new Error("Customer role could not be verified.");return user;};
  const activate=(name)=>{root.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===name)));root.querySelectorAll("[data-panel]").forEach(p=>p.classList.toggle("active",p.dataset.panel===name));};
  root.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>activate(b.dataset.tab)));
  async function loadProfile(){const user=await currentUser();const {data,error}=await supabase.from("customer_profiles").select("first_name,last_name,date_of_birth").eq("user_id",user.id).maybeSingle();if(error)throw error;if(data){for(const k of ["first_name","last_name","date_of_birth"])root.querySelector('[name="'+k+'"]').value=data[k]||"";}root.querySelector("#tbwEmail").value=user.email||"Not linked";root.querySelector("#tbwPhone").value=user.phone||"Not verified";}
  root.querySelector("#tbwProfile").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser();const fd=new FormData(e.currentTarget);const first=String(fd.get("first_name")).trim(),last=String(fd.get("last_name")).trim(),dob=String(fd.get("date_of_birth"));if(!first||!last||!dob||new Date(dob)>=new Date(new Date().toDateString()))throw new Error("Enter a valid name and date of birth.");const {error}=await supabase.from("customer_profiles").update({first_name:first,last_name:last,date_of_birth:dob,updated_at:new Date().toISOString()}).eq("user_id",user.id);if(error)throw error;status("tbwProfileStatus","Profile updated.");}catch(err){status("tbwProfileStatus",err.message);}finally{b.disabled=false;}});
  async function loadAddresses(){const user=await currentUser();const list=root.querySelector("#tbwAddressList");list.textContent="Loading saved addresses…";const {data,error}=await supabase.from("customer_addresses").select("id,label,address_text,locality,city,state,postal_code,is_default,created_at").eq("customer_user_id",user.id).order("created_at",{ascending:false});if(error)throw error;list.replaceChildren();if(!data?.length){list.textContent="No saved addresses yet.";return;}for(const a of data){const row=el("div","tbw-row");const title=el("strong","",a.label+(a.is_default?" · Default":""));const body=el("p","",a.address_text+", "+a.city+", "+a.state+" "+a.postal_code);const del=el("button","tbw-danger","Delete");del.type="button";del.addEventListener("click",async()=>{del.disabled=true;const r=await supabase.from("customer_addresses").delete().eq("id",a.id).eq("customer_user_id",user.id);if(r.error){del.disabled=false;status("tbwProfileStatus",r.error.message);return;}await loadAddresses();});row.append(title,body,del);list.append(row);}}
  root.querySelector("#tbwAddress").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser();const fd=new FormData(e.currentTarget);const address={customer_user_id:user.id,label:String(fd.get("label")),address_text:String(fd.get("address_text")).trim(),city:String(fd.get("city")).trim(),state:String(fd.get("state")).trim(),postal_code:String(fd.get("postal_code")).trim(),locality:""};const {error}=await supabase.from("customer_addresses").insert(address);if(error)throw error;e.currentTarget.reset();await loadAddresses();}catch(err){status("tbwProfileStatus",err.message);}finally{b.disabled=false;}});

  async function loadSupport(){
    const form=root.querySelector("#tbwSupport"),history=root.querySelector("#tbwSupportHistory");
    const [{data:flags,error:flagError},{data:user,error:userError}]=await Promise.all([
      supabase.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",["customer_app","customer_support"]),
      supabase.auth.getUser()
    ]);
    if(flagError)throw flagError;if(userError)throw userError;
    const flagMap=Object.fromEntries((flags||[]).map(x=>[x.feature_key,x.enabled]));
    const enabled=flagMap.customer_app!==false&&flagMap.customer_support!==false;
    form.hidden=!enabled;history.hidden=!enabled;
    if(!enabled){status("tbwSupportStatus","Support requests are currently paused by Founder Admin.");return;}
    const {data,error}=await supabase.from("support_tickets").select("id,subject,description,status,priority,created_at,updated_at").eq("requester_user_id",user.user.id).eq("requester_role","customer").order("created_at",{ascending:false}).limit(50);
    if(error)throw error;
    const ids=(data||[]).map(x=>x.id);
    const messageRes=ids.length?await supabase.from("support_ticket_messages").select("id,ticket_id,sender_user_id,sender_role,message,created_at").in("ticket_id",ids).order("created_at",{ascending:true}):{data:[],error:null};
    if(messageRes.error)throw messageRes.error;
    const messages=messageRes.data||[];
    history.replaceChildren();
    if(!data?.length){history.append(el("p","tbw-muted","No support requests yet."));return;}
    for(const ticket of data){
      const card=el("article","tbw-row"),title=el("strong","",ticket.subject),meta=el("div","tbw-muted",new Date(ticket.created_at).toLocaleString()),desc=el("p","",ticket.description),pill=el("span","tbw-pill",ticket.status.replaceAll("_"," "));
      const thread=el("div","tbw-row");
      for(const msg of messages.filter(x=>x.ticket_id===ticket.id))thread.append(el("p","tbw-muted",(msg.sender_role==="admin"?"TaskBuddy Support":"You")+": "+msg.message+" · "+new Date(msg.created_at).toLocaleString()));
      const reply=el("form",""),textarea=el("textarea");textarea.name="message";textarea.maxLength=5000;textarea.required=true;textarea.placeholder="Reply to TaskBuddy Support";const send=el("button","");send.type="submit";send.textContent="Send reply";reply.append(textarea,send);
      reply.addEventListener("submit",async e=>{e.preventDefault();send.disabled=true;try{const message=textarea.value.trim();if(!message)throw new Error("Reply cannot be empty.");const {error}=await supabase.from("support_ticket_messages").insert({ticket_id:ticket.id,sender_user_id:user.user.id,sender_role:"customer",message});if(error)throw error;status("tbwSupportStatus","Reply sent to TaskBuddy Support.");await loadSupport();}catch(err){status("tbwSupportStatus",err.message||"Reply could not be sent.");send.disabled=false;}});
      card.append(title,meta,desc,pill,thread,reply);history.append(card);
    }
  }
  root.querySelector("#tbwSupport").addEventListener("submit",async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;
    try{
      const user=await currentUser(),fd=new FormData(e.currentTarget);
      const payload={requester_user_id:user.id,requester_role:"customer",subject:String(fd.get("subject")).trim(),description:String(fd.get("description")).trim(),priority:"normal"};
      const {error}=await supabase.from("support_tickets").insert(payload);if(error)throw error;
      e.currentTarget.reset();status("tbwSupportStatus","Support ticket created. You can track its status below.");await loadSupport();
    }catch(err){status("tbwSupportStatus",err.message||"Support ticket could not be created.");}
    finally{button.disabled=false;}
  });

  async function loadWallet(){
    const user=await currentUser();
    const [{data:account,error:accountError},{data:entries,error:entriesError},{data:flags,error:flagsError},{data:cashCollections,error:cashError}]=await Promise.all([
      supabase.from("taskbuddy_customer_wallet_accounts").select("balance_paise,wallet_status,currency").eq("customer_user_id",user.id).maybeSingle(),
      supabase.from("taskbuddy_customer_wallet_ledger").select("id,entry_type,direction,amount_paise,balance_after_paise,status,payment_order_id,booking_id,gateway,gateway_payment_id,description,created_at").eq("customer_user_id",user.id).order("created_at",{ascending:false}).limit(50),
      supabase.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",["razorpay_payments","customer_wallet_topups"]),
      supabase.from("taskbuddy_cash_collections").select("id,booking_id,partner_user_id,amount_paise,collection_stage,status,collected_at").eq("customer_user_id",user.id).order("collected_at",{ascending:false}).limit(50)
    ]);
    if(accountError)throw accountError;if(entriesError)throw entriesError;if(flagsError)throw flagsError;if(cashError)throw cashError;
    const balance=Number(account?.balance_paise||0);
    root.querySelector("#tbwWalletBalance").textContent=money(balance/100);
    const enabled=(flags||[]).some(x=>x.feature_key==="razorpay_payments"&&x.enabled===true)&&(flags||[]).some(x=>x.feature_key==="customer_wallet_topups"&&x.enabled===true);
    const add=root.querySelector("#tbwWalletAddButton");
    add.disabled=!enabled||account?.wallet_status==="frozen"||account?.wallet_status==="closed";
    add.textContent=add.disabled?(account?.wallet_status==="frozen"?"Wallet temporarily restricted":"Top-ups currently paused"):"Add Money securely";
    status("tbwWalletStatus",account?.wallet_status==="frozen"?"Wallet is temporarily restricted. Contact TaskBuddy Support.":enabled?"Wallet is active. Top-ups are available through secure Razorpay checkout.":"Wallet balance is available; top-ups are paused by TaskBuddy Admin.");
    const list=root.querySelector("#tbwWalletLedger");list.replaceChildren();
    if(!entries?.length){list.textContent="No wallet transactions yet.";}
    for(const entry of (entries||[])){
      const row=el("div","tbw-row");
      const sign=entry.direction==="credit"?"+":"−";
      row.append(el("strong","",sign+money(Number(entry.amount_paise||0)/100)+" · "+String(entry.entry_type||"transaction").replaceAll("_"," ")));
      row.append(el("p","tbw-muted",new Date(entry.created_at).toLocaleString("en-IN")+" · Balance after: "+money(Number(entry.balance_after_paise||0)/100)));
      if(entry.payment_order_id)row.append(el("p","tbw-muted","TaskBuddy order: "+entry.payment_order_id));
      if(entry.gateway_payment_id)row.append(el("p","tbw-muted","Gateway reference: "+entry.gateway_payment_id));
      row.append(el("span","tbw-pill",String(entry.status||"").toUpperCase()));
      list.append(row);
    }
    const cashList=root.querySelector("#tbwCashCollections");cashList.replaceChildren();
    if(!cashCollections?.length){cashList.textContent="No Customer cash collections awaiting confirmation.";}
    for(const item of (cashCollections||[])){
      const row=el("div","tbw-row");
      row.append(el("strong","",money(Number(item.amount_paise||0)/100)+" · "+String(item.collection_stage||"cash").replaceAll("_"," ")));
      row.append(el("p","tbw-muted","Booking: "+item.booking_id+" · Partner: "+item.partner_user_id));
      row.append(el("p","tbw-muted",new Date(item.collected_at).toLocaleString("en-IN")+" · "+item.status));
      if(item.status==="reported"){
        const confirm=el("button","");confirm.type="button";confirm.textContent="Confirm cash received";
        confirm.addEventListener("click",async()=>{confirm.disabled=true;try{const {data,error}=await supabase.rpc("taskbuddy_customer_confirm_cash_collection",{p_collection_id:item.id});if(error)throw error;if(!data?.success)throw new Error("Cash confirmation was not saved.");status("tbwWalletStatus","Cash collection confirmed. TaskBuddy Cash Limit and accounting records updated.");await loadWallet();}catch(err){status("tbwWalletStatus",err.message||"Cash confirmation failed.");confirm.disabled=false;}});
        row.append(confirm);
      }
      cashList.append(row);
    }
  }
  async function loadRazorpaySdk(){if(window.Razorpay)return;await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://checkout.razorpay.com/v1/checkout.js";s.onload=resolve;s.onerror=()=>reject(new Error("Razorpay secure checkout could not load."));document.head.append(s);});}
  async function invokeRazorpay(body){const {data,error}=await supabase.functions.invoke("taskbuddy-razorpay-payments",{body});if(error){let message=error.message||"Razorpay payment service unavailable.";try{const payload=await error.context?.json();if(payload?.error)message=payload.error;}catch{}throw new Error(message);}if(data?.success===false)throw new Error(data.error||"Razorpay payment request failed.");return data;}
  root.querySelector("#tbwWalletRefresh").addEventListener("click",async e=>{e.currentTarget.disabled=true;try{await loadWallet();status("tbwWalletStatus","Wallet balance and transaction history refreshed.");}catch(err){status("tbwWalletStatus",err.message||"Wallet could not be refreshed.");}finally{e.currentTarget.disabled=false;}});
  root.querySelector("#tbwWalletTopup").addEventListener("submit",async e=>{
    e.preventDefault();const button=root.querySelector("#tbwWalletAddButton");if(button.disabled)return;
    const amount=Number(root.querySelector("#tbwWalletAmount").value);
    if(!Number.isFinite(amount)||amount<1||Math.round(amount*100)!==amount*100){status("tbwWalletStatus","Enter a valid amount of at least ₹1, with up to two decimal places.");return;}
    button.disabled=true;button.textContent="Preparing secure checkout…";
    try{
      const user=await currentUser();
      const order=await invokeRazorpay({action:"create_wallet_topup",amount_rupees:amount});
      if(!order?.razorpay_order_id||!order?.key_id||!order?.order_id)throw new Error("Wallet payment order was incomplete. No checkout was opened.");
      await loadRazorpaySdk();
      const checkout=new window.Razorpay({
        key:order.key_id,amount:order.amount,currency:"INR",name:"TaskBuddy",
        description:"Customer Wallet Top-up",order_id:order.razorpay_order_id,
        prefill:{email:user.email||"",contact:user.phone||""},
        theme:{color:"#1478c9"},
        handler:async response=>{
          status("tbwWalletStatus","Payment submitted. Verifying directly with TaskBuddy…");
          try{
            const verified=await invokeRazorpay({action:"verify_order",order_id:order.order_id,razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,razorpay_signature:response.razorpay_signature});
            if(verified?.success&&verified.payment_status==="captured"){status("tbwWalletStatus","Top-up verified. Your Wallet has been credited.");root.querySelector("#tbwWalletAmount").value="";}
            else status("tbwWalletStatus","Payment is not yet confirmed. Wallet balance will change only after verified capture.");
            await loadWallet();await loadPayments();
          }catch(err){status("tbwWalletStatus","Payment verification is pending: "+(err.message||"Check Wallet history shortly."));await loadWallet().catch(()=>{});}
        },
        modal:{ondismiss:()=>{status("tbwWalletStatus","Checkout closed. Wallet balance changes only after verified payment capture.");button.disabled=false;button.textContent="Add Money securely";}}
      });
      checkout.on("payment.failed",response=>{status("tbwWalletStatus",response?.error?.description||"Razorpay reports that this payment failed. No wallet credit was added.");loadWallet().catch(()=>{});});
      checkout.open();
    }catch(err){status("tbwWalletStatus",err.message||"Wallet top-up could not be started.");}
    finally{button.disabled=false;if(button.textContent==="Preparing secure checkout…")button.textContent="Add Money securely";}
  });
  async function loadPayments(){const user=await currentUser();const {data:gatewayFlag,error:gatewayFlagError}=await supabase.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","cashfree_payments").maybeSingle();if(gatewayFlagError)throw gatewayFlagError;const testButton=root.querySelector("#tbwTestPayment");if(testButton)testButton.hidden=gatewayFlag?.enabled!==true;if(gatewayFlag?.enabled!==true)status("tbwPaymentStatus","Cashfree gateway is paused by Founder Admin. Payment testing will appear here after activation.");const list=root.querySelector("#tbwPaymentList");list.textContent="Loading payment history…";const {data,error}=await supabase.from("taskbuddy_payment_orders").select("id,order_id,booking_id,amount,currency,purpose,status,gateway,gateway_order_id,gateway_payment_id,gateway_payment_method,cf_payment_id,payment_mode,payment_status_detail,created_at,paid_at").eq("customer_user_id",user.id).order("created_at",{ascending:false}).limit(50);if(error)throw error;list.replaceChildren();if(!data?.length){list.textContent="No payment records yet.";return;}for(const p of data){const row=el("div","tbw-row");row.append(el("strong","",money(p.amount)+" · "+p.purpose.replaceAll("_"," ")),el("p","", "Order: "+p.order_id+" · "+new Date(p.created_at).toLocaleString()),el("span","tbw-pill",p.status.toUpperCase()));if(p.status==="paid"){row.append(el("p","tbw-muted",(p.gateway==="razorpay"?"Razorpay":"Cashfree")+" payment confirmed. Reference: "+(p.gateway_payment_id||p.cf_payment_id||p.order_id)));}list.append(row);}}
  async function invokePayment(body){const {data,error}=await supabase.functions.invoke("taskbuddy-cashfree-payments",{body});if(error){let message=error.message||"Payment service unavailable.";try{const payload=await error.context?.json();if(payload?.error)message=payload.error;}catch{}throw new Error(message);}if(data?.success===false)throw new Error(data.error||"Payment request failed.");return data;}
  async function loadCashfreeSdk(){if(window.Cashfree)return;await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://sdk.cashfree.com/js/v3/cashfree.js";s.onload=resolve;s.onerror=()=>reject(new Error("Cashfree checkout SDK could not load."));document.head.append(s);});}
  async function verifyOrderStatus(orderId){const data=await invokePayment({action:"verify_order",order_id:orderId});const state=data?.payment_status||"PENDING";status("tbwPaymentStatus",state==="SUCCESS"?"Cashfree Sandbox payment verified successfully.":state==="FAILED"?"Cashfree reports a failed or mismatched test payment.":"Payment status: "+state+". Check again shortly.");await loadPayments();return data;}
  async function runCashfreeCheckout(paymentSessionId,orderId){await loadCashfreeSdk();const cashfree=window.Cashfree({mode:"sandbox"});const container=root.querySelector("#tbwCashfreeContainer");container.hidden=false;container.replaceChildren();activate("payments");status("tbwPaymentStatus","Complete the secure Cashfree Sandbox checkout below.");const result=await cashfree.checkout({paymentSessionId,redirectTarget:container,appearance:{width:"100%",height:"650px"}});if(result?.error)status("tbwPaymentStatus",result.error.message||"Cashfree checkout reported an error. Verifying final status…");else if(result?.redirect)status("tbwPaymentStatus","Cashfree opened its redirect fallback. Final status will be verified when you return.");else status("tbwPaymentStatus","Checkout completed. Verifying payment directly with Cashfree…");if(!result?.redirect)await verifyOrderStatus(orderId);return result;}
  window.taskbuddyCustomerPayment={checkout:runCashfreeCheckout};
  root.querySelector("#tbwTestPayment").addEventListener("click",async e=>{const b=e.currentTarget;b.disabled=true;status("tbwPaymentStatus","Creating secure ₹1 sandbox order…");try{await currentUser();const data=await invokePayment({action:"create_order",purpose:"gateway_test"});if(!data?.payment_session_id)throw new Error("Cashfree sandbox order could not be created. Check server-side Cashfree test credentials.");await runCashfreeCheckout(data.payment_session_id,data.order_id);}catch(err){status("tbwPaymentStatus",err.message||"Cashfree test payment failed.");}finally{b.disabled=false;}});
  async function verifyReturn(){const params=new URLSearchParams(location.search);const orderId=params.get("cashfree_order_id");if(!orderId)return;activate("payments");status("tbwPaymentStatus","Verifying payment directly with Cashfree…");try{await verifyOrderStatus(orderId);}catch(err){status("tbwPaymentStatus","Payment verification pending: "+err.message);}finally{const clean=new URL(location.href);clean.searchParams.delete("cashfree_order_id");history.replaceState({},document.title,clean.toString());}}
  root.querySelector("#tbwFeedback").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser();const fd=new FormData(e.currentTarget);const {error}=await supabase.from("app_feedback").insert({reporter_user_id:user.id,reporter_role:"customer",app_version:"0.1.8",feature_area:String(fd.get("feature_area")),feedback_type:String(fd.get("feedback_type")),details:String(fd.get("details")).trim()});if(error)throw error;e.currentTarget.reset();status("tbwFeedbackStatus","Thank you. Your feedback has been sent to TaskBuddy.");}catch(err){status("tbwFeedbackStatus",err.message);}finally{b.disabled=false;}});
  root.querySelector("#tbwSignOut").addEventListener("click",async e=>{e.currentTarget.disabled=true;const {error}=await supabase.auth.signOut();if(error){status("tbwAccountStatus",error.message);e.currentTarget.disabled=false;}else location.reload();});
  const channelRef={channel:null};
  async function startRealtime(){const user=await currentUser();if(channelRef.channel)supabase.removeChannel(channelRef.channel);const {data:flags,error:flagError}=await supabase.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","customer_live_updates").maybeSingle();if(flagError)throw flagError;if(flags?.enabled===false){status("tbwUpdates","Live booking updates are paused by Founder Admin. Use Refresh to check your bookings.");return;}channelRef.channel=supabase.channel("customer-workspace-"+user.id).on("postgres_changes",{event:"*",schema:"public",table:"taskbuddy_payment_orders",filter:"customer_user_id=eq."+user.id},()=>{loadPayments().catch(()=>{});loadWallet().catch(()=>{});status("tbwUpdates","A payment record changed. Your latest payment history has been refreshed.");})
    .on("postgres_changes",{event:"*",schema:"public",table:"taskbuddy_customer_wallet_ledger",filter:"customer_user_id=eq."+user.id},()=>loadWallet().catch(()=>{}))
    .on("postgres_changes",{event:"*",schema:"public",table:"taskbuddy_cash_collections",filter:"customer_user_id=eq."+user.id},()=>loadWallet().catch(()=>{}))
    .on("postgres_changes",{event:"*",schema:"public",table:"taskbuddy_customer_wallet_accounts",filter:"customer_user_id=eq."+user.id},()=>loadWallet().catch(()=>{}))
    .on("postgres_changes",{event:"*",schema:"public",table:"taskbuddy_feature_controls"},payload=>{if(["razorpay_payments","customer_wallet_topups"].includes(payload.new?.feature_key))loadWallet().catch(()=>{});}).on("postgres_changes",{event:"*",schema:"public",table:"bookings",filter:"customer_user_id=eq."+user.id},payload=>{const b=payload.new||{};status("tbwUpdates","Booking update received: #"+(b.booking_number||"")+". Status: "+(b.booking_status||"updated")+".");}).subscribe();}
  currentUser().then(async()=>{await loadProfile();await loadAddresses();await loadWallet();await loadPayments();await loadSupport();await startRealtime();await verifyReturn();}).catch(err=>{status("tbwProfileStatus",err.message);});
  return {destroy(){if(channelRef.channel)supabase.removeChannel(channelRef.channel);root.remove();style.remove();host.dataset.mounted="0";}};
}
