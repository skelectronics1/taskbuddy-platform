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
.tb-customer-workspace .tbw-settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tb-customer-workspace .tbw-map-search{display:grid;grid-template-columns:1fr auto;gap:8px}
.tb-customer-workspace .tbw-map-search button{margin-top:0}
.tb-customer-workspace .tbw-address-map{height:250px;min-height:250px;border-radius:12px;overflow:hidden;border:1px solid rgba(125,190,235,.3);margin:10px 0;z-index:0}
.tb-customer-workspace .tbw-search-result{display:block;width:100%;text-align:left;margin:6px 0;background:rgba(17,48,75,.78)!important}
.tb-customer-workspace .tbw-settings-grid button{margin-top:0;min-height:48px}
.tb-customer-workspace input[type=checkbox]{width:auto;height:auto;margin-right:8px}
.tb-customer-workspace .tbw-receipt{margin-top:8px}
@media(max-width:390px){.tb-customer-workspace .tbw-settings-grid{grid-template-columns:1fr}}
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
      <button type="button" data-tab="history" aria-selected="false">Booking History</button>
      <button type="button" data-tab="payments" aria-selected="false">Payments</button>
      <button type="button" data-tab="alerts" aria-selected="false">Updates</button>
      <button type="button" data-tab="support" aria-selected="false">Support</button>
      <button type="button" data-tab="feedback" aria-selected="false">Feedback</button>
      <button type="button" data-tab="rules" aria-selected="false">Rules</button>
      <button type="button" data-tab="about" aria-selected="false">About</button>
      <button type="button" data-tab="account" aria-selected="false">Account</button>
      <button type="button" data-tab="settings" aria-selected="false">Settings</button>
    </nav>
    <section class="tbw-panel active" data-panel="profile"><h3>My Profile</h3><p>Your mobile number is verified during signup. Customer KYC is not required.</p>
      <form id="tbwProfile"><label>First name</label><input name="first_name" maxlength="80" required><label>Last name</label><input name="last_name" maxlength="80" required><label>Date of birth</label><input name="date_of_birth" type="date" required><label>Gender</label><select name="gender" required><option value="">Select gender</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select><label>Registered email</label><input id="tbwEmail" disabled><div class="tbw-muted" id="tbwEmailStatus"></div><label>Verified mobile</label><input id="tbwPhone" disabled><button type="submit">Save profile</button></form>
      <form id="tbwMobileChange"><h4>Change mobile number</h4><p class="tbw-muted">For security, verify an OTP sent to your current number and another OTP sent to the new number.</p>
        <label>New mobile number</label><input id="tbwNewMobile" type="tel" inputmode="numeric" maxlength="10" pattern="[6-9][0-9]{9}" placeholder="10-digit Indian mobile number" required>
        <button id="tbwSendOldMobileOtp" type="button">Send OTP to current mobile</button>
        <div class="tbw-grid"><div><label>Current mobile OTP</label><input id="tbwOldMobileOtp" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" placeholder="6-digit OTP"></div><div style="display:flex;align-items:end"><button id="tbwVerifyOldMobileOtp" type="button" disabled>Verify current number</button></div></div>
        <button id="tbwSendNewMobileOtp" type="button" disabled>Send OTP to new mobile</button>
        <div class="tbw-grid"><div><label>New mobile OTP</label><input id="tbwNewMobileOtp" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" placeholder="6-digit OTP"></div><div style="display:flex;align-items:end"><button id="tbwVerifyNewMobileOtp" type="button" disabled>Verify new number</button></div></div>
        <button id="tbwConfirmMobileChange" type="button" disabled>Confirm mobile number change</button><div id="tbwMobileChangeStatus" class="tbw-muted" role="status"></div>
      </form><form id="tbwEmailChange"><label>Change email address</label><input id="tbwNewEmail" type="email" maxlength="254" placeholder="New email address" required><button type="submit">Send verification link</button><button id="tbwResendEmail" type="button" class="tbw-secondary">Resend current email verification</button></form><div class="tbw-muted" id="tbwEmailChangeStatus"></div><div class="tbw-muted" id="tbwProfileStatus"></div></section>
    <section class="tbw-panel" data-panel="addresses"><h3>Saved service addresses</h3><form id="tbwAddress"><label>Address label</label><select name="label"><option>Home</option><option>Work</option><option>Other</option></select><label>Full address / area</label><textarea name="address_text" required maxlength="500"></textarea>
      <div class="tbw-grid"><div><label>Apartment / Building</label><input name="apartment_building" maxlength="160"></div><div><label>Flat / House Number</label><input name="flat_house_number" maxlength="80"></div></div>
      <div class="tbw-grid"><div><label>Floor</label><input name="floor" maxlength="40"></div><div><label>Block / Tower</label><input name="block_tower" maxlength="80"></div></div>
      <label>Street / Road</label><input name="street_road" maxlength="160">
      <label>Area / Locality</label><input name="locality" maxlength="160">
      <label>Landmark</label><input name="landmark" maxlength="160">
      <label>City</label><input name="city" required maxlength="100">
      <div class="tbw-grid"><div><label>State</label><input name="state" required maxlength="100"></div><div><label>6-digit PIN code</label><input name="postal_code" inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" required></div></div>
      <label>Additional instructions</label><textarea name="additional_instructions" maxlength="500"></textarea>
      <input type="hidden" name="latitude"><input type="hidden" name="longitude">
      <button id="tbwUseLocation" type="button" class="tbw-secondary">Use my current GPS location</button>
      <div id="tbwLocationStatus" class="tbw-muted">GPS is optional. You can also enter the address manually.</div>
      <div class="tbw-map-tools"><label>Find an address or landmark</label><div class="tbw-map-search"><input id="tbwAddressSearch" type="search" maxlength="180" placeholder="Search area, street, landmark or PIN code"><button id="tbwSearchAddress" type="button">Search</button></div><div id="tbwAddressSearchResults" class="tbw-muted" role="list"></div><p class="tbw-muted">Place search uses Photon/OpenStreetMap; GPS is requested only after you tap the location button.</p><button id="tbwOpenMap" type="button" class="tbw-secondary">Open map and move pin</button><div id="tbwAddressMap" class="tbw-address-map" hidden></div><div id="tbwMapStatus" class="tbw-muted">Choose a search result or move the pin to set the service location.</div></div>
      <button type="submit">Save address</button></form><div id="tbwAddressList"></div></section>
    <section class="tbw-panel" data-panel="history"><h3>Booking history</h3><p>Upcoming, Ongoing, Completed and Cancelled bookings are loaded from your account records.</p><button id="tbwRefreshBookings" type="button">Refresh history</button><div id="tbwBookingHistory" class="tbw-muted">Loading booking history…</div><button id="tbwLoadOlderBookings" type="button" class="tbw-secondary" hidden>Load older bookings</button><section id="tbwBookingDetails" class="tbw-row" hidden aria-live="polite"></section></section>
    <section class="tbw-panel" data-panel="payments"><h3>Payment & Wallet</h3><div class="tbw-notice">Your service-only Wallet balance is not yet available in this Customer build. Reward Points and wallet credits are separate from payment transactions. Cashfree payment testing is sandbox mode only. This button creates a ₹1.00 test order and never charges real money. Use Cashfree's sandbox test payment details. Actual booking payments will appear here only after a verified final quote is available.</div><button id="tbwTestPayment" type="button">Run ₹1 Sandbox Test Payment</button><div id="tbwPaymentStatus" class="tbw-muted" role="status"></div><div id="tbwCashfreeContainer" hidden class="tbw-notice" aria-label="Cashfree secure checkout"></div><h3 style="margin-top:18px">Payment history & receipts</h3><div id="tbwPaymentList">Loading…</div><p class="tbw-muted">A successful sandbox test is a gateway test record, not a customer invoice or a real payment receipt. Refunds are handled only after Admin review.</p></section>
    <section class="tbw-panel" data-panel="alerts"><h3>Notifications & Updates</h3><p class="tbw-muted">Choose your preferred channels. Delivery depends on Founder activation and provider readiness.</p><form id="tbwNotificationPreferences" class="tbw-row">
      <label><input type="checkbox" name="in_app_enabled"> In-app notifications</label>
      <label><input type="checkbox" name="push_enabled"> Push notifications (currently off until enabled)</label>
      <label><input type="checkbox" name="sms_enabled"> SMS notifications</label>
      <label><input type="checkbox" name="email_enabled"> Email notifications</label>
      <label><input type="checkbox" name="whatsapp_enabled"> WhatsApp notifications</label>
      <label><input type="checkbox" name="quiet_hours_enabled"> Enable quiet hours</label>
      <div class="tbw-grid"><div><label>Quiet hours start</label><input type="time" name="quiet_hours_start"></div><div><label>Quiet hours end</label><input type="time" name="quiet_hours_end"></div></div>
      <button type="submit">Save notification preferences</button><div id="tbwNotificationStatus" class="tbw-muted" role="status"></div>
    </form><h4>Your notifications</h4><button id="tbwRefreshNotifications" type="button" class="tbw-secondary">Refresh notifications</button><div id="tbwNotificationList" class="tbw-muted">Loading notifications…</div><div id="tbwUpdates" class="tbw-muted">Live booking updates appear here when available.</div></section>
    <section class="tbw-panel" data-panel="support"><h3>TaskBuddy Support</h3><p>Raise a support request and track its status here. Push notifications are OFF; check this screen for updates.</p><form id="tbwSupport"><label>Subject</label><input name="subject" minlength="3" maxlength="160" required><label>Describe the issue</label><textarea name="description" minlength="5" maxlength="5000" required></textarea><button type="submit">Create support ticket</button></form><div id="tbwSupportStatus" class="tbw-muted"></div><h4>My support requests</h4><div id="tbwSupportHistory" class="tbw-muted">Loading support history…</div><button id="tbwLoadOlderSupport" type="button" class="tbw-secondary" hidden>Load older support requests</button></section>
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
    <section class="tbw-panel" data-panel="account"><h3>Account Security</h3><p>Sign in using your registered mobile number and a one-time password (OTP). Email is used for account contact and verification, not for login. Never share your OTP.</p><div id="tbwSecurityStatus" class="tbw-notice">Loading account security status…</div><button id="tbwSignOut" type="button" class="tbw-danger">Sign out</button><div id="tbwAccountStatus" class="tbw-muted"></div></section>
    <section class="tbw-panel" data-panel="settings"><h3>Customer Settings</h3><p class="tbw-muted">Manage your account and preferences.</p><div class="tbw-settings-grid">
      <button type="button" data-open-panel="profile">1. My Profile</button>
      <button type="button" data-open-panel="addresses">2. Saved Addresses</button>
      <button type="button" data-open-panel="payments">3. Payment & Wallet</button>
      <button type="button" data-open-panel="alerts">4. Notifications</button>
      <button type="button" data-open-panel="settings-language">5. Language</button>
      <button type="button" data-open-panel="account">6. Account Security</button>
      <button type="button" data-open-panel="settings-privacy">7. Privacy & Permissions</button>
      <button type="button" data-open-panel="support">8. Help & Support</button>
      <button type="button" data-open-panel="settings-delete">9. Delete Account</button>
      <button type="button" id="tbwSettingsLogout" class="tbw-danger">10. Logout</button>
    </div></section>
    <section class="tbw-panel" data-panel="settings-language"><h3>Language</h3><p>Choose your preferred language. This preference is saved to your Customer profile; some service and legal content may remain in English until translated.</p><form id="tbwLanguageForm"><label>Preferred language</label><select name="preferred_language"><option value="en">English</option><option value="hi">हिन्दी</option></select><button type="submit">Save language preference</button><div id="tbwLanguageStatus" class="tbw-muted" role="status"></div></form><button type="button" class="tbw-secondary" data-open-panel="settings">Back to Settings</button></section>
    <section class="tbw-panel" data-panel="settings-privacy"><h3>Privacy & Permissions</h3><p>GPS is requested only when you tap a location action; TaskBuddy does not continuously track your location from this screen. Place-search text is sent to Photon/OpenStreetMap and map tiles are served by OpenStreetMap. You can deny device permissions and enter an address manually.</p><div id="tbwPrivacyPermissionStatus" class="tbw-notice">Permission status has not been checked.</div><button id="tbwCheckPermissions" type="button">Check device permissions</button><h4>Data access</h4><p class="tbw-muted">Your profile, addresses, bookings, payment records and support conversations are restricted to your authenticated account and authorized TaskBuddy operations. Customer KYC is not required.</p><button type="button" class="tbw-secondary" data-open-panel="settings">Back to Settings</button></section>
    <section class="tbw-panel" data-panel="settings-delete"><h3>Request Account Deletion</h3><p>Submitting a request does not instantly erase your account. TaskBuddy will review outstanding bookings, payments, refunds, disputes and legal record-retention requirements before processing it.</p><form id="tbwDeleteRequest"><label>Reason (optional)</label><textarea name="reason" maxlength="1000" placeholder="Tell us why you want to delete your account"></textarea><label><input type="checkbox" name="confirm_request" required> I understand this submits a deletion request for review and does not immediately delete my account.</label><button type="submit" class="tbw-danger">Submit deletion request</button><div id="tbwDeleteStatus" class="tbw-muted" role="status"></div></form><div id="tbwDeleteHistory" class="tbw-muted"></div><button type="button" class="tbw-secondary" data-open-panel="settings">Back to Settings</button></section>
  `;
  host.append(root);
  const appVersion=document.querySelector(".foot")?.textContent.match(/Version\s+([0-9.]+)/)?.[1]||"Current release";
  const versionNode=root.querySelector("#tbwAppVersion");
  if(versionNode)versionNode.textContent=appVersion;
  const status=(id,msg)=>{const n=root.querySelector("#"+id);if(n)n.textContent=esc(msg);};
  const currentUser=async()=>{const {data:{user},error}=await supabase.auth.getUser();if(error)throw error;if(!user)throw new Error("Customer session expired. Sign in again.");const meta=user.app_metadata||{};const roles=Array.isArray(meta.taskbuddy_roles)?meta.taskbuddy_roles:[meta.taskbuddy_role];if(!roles.includes(expectedRole))throw new Error("Customer role could not be verified.");return user;};
  const activate=(name)=>{const selectedTab=name.startsWith("settings")?"settings":name;root.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===selectedTab)));root.querySelectorAll("[data-panel]").forEach(p=>p.classList.toggle("active",p.dataset.panel===name));};
  root.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>activate(b.dataset.tab)));
  root.querySelectorAll("[data-open-panel]").forEach(b=>b.addEventListener("click",()=>activate(b.dataset.openPanel)));
  root.querySelector("#tbwSettingsLogout").addEventListener("click",()=>root.querySelector("#tbwSignOut").click());
  const languageSelect=root.querySelector('#tbwLanguageForm [name="preferred_language"]');
  async function loadLanguage(){const user=await currentUser();const {data,error}=await supabase.from("customer_profiles").select("preferred_language").eq("user_id",user.id).maybeSingle();if(error)throw error;languageSelect.value=data?.preferred_language||"en";}
  root.querySelector("#tbwLanguageForm").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser(),value=languageSelect.value;if(!["en","hi"].includes(value))throw new Error("Choose a supported language.");const {error}=await supabase.from("customer_profiles").update({preferred_language:value,updated_at:new Date().toISOString()}).eq("user_id",user.id);if(error)throw error;status("tbwLanguageStatus","Language preference saved. App translations are applied as each screen becomes available.");}catch(err){status("tbwLanguageStatus",err.message);}finally{b.disabled=false;}});
  async function loadNotificationPreferences(){const user=await currentUser();const {data,error}=await supabase.from("taskbuddy_notification_preferences").select("*").eq("user_id",user.id).maybeSingle();if(error)throw error;const form=root.querySelector("#tbwNotificationPreferences");for(const key of ["in_app_enabled","push_enabled","sms_enabled","email_enabled","whatsapp_enabled","quiet_hours_enabled"])form.elements[key].checked=data?!!data[key]:key==="in_app_enabled";form.elements.quiet_hours_start.value=data?.quiet_hours_start||"";form.elements.quiet_hours_end.value=data?.quiet_hours_end||"";}
  root.querySelector("#tbwNotificationPreferences").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser(),form=e.currentTarget,quiet=form.elements.quiet_hours_enabled.checked,start=form.elements.quiet_hours_start.value||null,end=form.elements.quiet_hours_end.value||null;if(quiet&&(!start||!end||start===end))throw new Error("Set valid start and end times for quiet hours.");const payload={user_id:user.id,in_app_enabled:form.elements.in_app_enabled.checked,push_enabled:form.elements.push_enabled.checked,sms_enabled:form.elements.sms_enabled.checked,email_enabled:form.elements.email_enabled.checked,whatsapp_enabled:form.elements.whatsapp_enabled.checked,quiet_hours_enabled:quiet,quiet_hours_start:start,quiet_hours_end:end,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"Asia/Kolkata",updated_at:new Date().toISOString()};const {error}=await supabase.from("taskbuddy_notification_preferences").upsert(payload,{onConflict:"user_id"});if(error)throw error;status("tbwNotificationStatus","Notification preferences saved. SMS, push, email and WhatsApp delivery remain subject to Founder activation and provider readiness.");}catch(err){status("tbwNotificationStatus",err.message);}finally{b.disabled=false;}});
  async function loadNotifications(){const user=await currentUser(),list=root.querySelector("#tbwNotificationList");list.textContent="Loading notifications…";const {data,error}=await supabase.from("taskbuddy_notifications").select("id,title,body,category,priority,action_url,created_at,read_at").eq("recipient_user_id",user.id).eq("recipient_role","customer").order("created_at",{ascending:false}).limit(50);if(error)throw error;list.replaceChildren();if(!data?.length){list.textContent="No in-app notifications yet.";return;}for(const item of data){const row=el("article","tbw-row"),title=el("strong","",item.title),body=el("p","",item.body),meta=el("div","tbw-muted",new Date(item.created_at).toLocaleString()+" · "+(item.read_at?"Read":"Unread")+" · "+item.priority);row.append(title,body,meta);if(!item.read_at){const read=el("button","tbw-secondary","Mark as read");read.type="button";read.addEventListener("click",async()=>{read.disabled=true;const {error:updateError}=await supabase.from("taskbuddy_notifications").update({read_at:new Date().toISOString()}).eq("id",item.id).eq("recipient_user_id",user.id);if(updateError){read.disabled=false;status("tbwNotificationStatus",updateError.message);return;}await loadNotifications();});row.append(read);}if(item.action_url){const link=el("a","", "Open related item");link.href=item.action_url;link.rel="noopener noreferrer";row.append(link);}list.append(row);}}
  root.querySelector("#tbwRefreshNotifications").addEventListener("click",async e=>{e.currentTarget.disabled=true;try{await loadNotifications();}catch(err){status("tbwNotificationStatus",err.message);}finally{e.currentTarget.disabled=false;}});
  async function loadDeletionRequests(){const user=await currentUser(),host=root.querySelector("#tbwDeleteHistory");const {data,error}=await supabase.from("customer_account_deletion_requests").select("id,status,reason,requested_at,reviewed_at,completed_at").eq("customer_user_id",user.id).order("requested_at",{ascending:false}).limit(10);if(error)throw error;host.replaceChildren();const open=(data||[]).some(x=>["pending","under_review"].includes(x.status));root.querySelector("#tbwDeleteRequest button[type=submit]").disabled=open;if(!data?.length){host.textContent="No account deletion requests submitted.";return;}for(const item of data){host.append(el("p","tbw-muted","Request "+item.status.replaceAll("_"," ")+" · "+new Date(item.requested_at).toLocaleString()));}}
  root.querySelector("#tbwDeleteRequest").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser(),fd=new FormData(e.currentTarget);if(fd.get("confirm_request")!=="on")throw new Error("Confirm that you understand this is a deletion request.");const {error}=await supabase.from("customer_account_deletion_requests").insert({customer_user_id:user.id,reason:String(fd.get("reason")||"").trim(),status:"pending"});if(error){if(error.code==="23505")throw new Error("An account deletion request is already pending review.");throw error;}e.currentTarget.reset();status("tbwDeleteStatus","Deletion request submitted. Your account remains active until the request is reviewed and completed.");await loadDeletionRequests();}catch(err){status("tbwDeleteStatus",err.message);}finally{b.disabled=false;}});
  root.querySelector("#tbwCheckPermissions").addEventListener("click",async e=>{const b=e.currentTarget;b.disabled=true;try{let locationState="Not available";if(window.Capacitor?.isNativePlatform?.()){const {Geolocation}=await import("https://cdn.jsdelivr.net/npm/@capacitor/geolocation@9.0.0/+esm");const p=await Geolocation.checkPermissions();locationState=p.location||p.coarseLocation||"prompt";}else if(navigator.permissions?.query){try{locationState=(await navigator.permissions.query({name:"geolocation"})).state;}catch{locationState="Browser does not expose this permission state";}}const notificationState=("Notification" in window)?Notification.permission:"Not supported";status("tbwPrivacyPermissionStatus","Location permission: "+locationState+". Browser notifications: "+notificationState+". Permissions are controlled by your device settings.");}catch(err){status("tbwPrivacyPermissionStatus","Could not read device permissions: "+err.message);}finally{b.disabled=false;}});
  async function loadSecurityStatus(){const user=await currentUser();const parts=["Registered mobile: "+(user.phone||"Not verified"),"Mobile verification: "+(user.phone_confirmed_at?"Verified":"Pending"),"Email: "+(user.email||"Not linked"),"Email verification: "+(user.email_confirmed_at?"Verified":"Pending"),"Last sign-in: "+(user.last_sign_in_at?new Date(user.last_sign_in_at).toLocaleString():"Not available"),"Customer KYC: Not required"];status("tbwSecurityStatus",parts.join(" · "));}

  async function loadProfile(){const user=await currentUser();const {data,error}=await supabase.from("customer_profiles").select("first_name,last_name,date_of_birth,gender").eq("user_id",user.id).maybeSingle();if(error)throw error;if(data){for(const k of ["first_name","last_name","date_of_birth","gender"])root.querySelector('[name="'+k+'"]').value=data[k]||"";if(!data.gender)status("tbwProfileStatus","Select your gender and save your profile to complete this required field.");}root.querySelector("#tbwEmail").value=user.email||"Not linked";root.querySelector("#tbwEmailStatus").textContent=user.email_confirmed_at?"Email status: Verified":(user.new_email||user.email_change?"New email verification pending":"Email status: Not verified");root.querySelector("#tbwPhone").value=user.phone||"Not verified";}
  const customerEmailCallbackUrl=()=>window.Capacitor?.isNativePlatform?.()?"taskbuddy://auth/callback":window.location.origin+window.location.pathname;
  root.querySelector("#tbwEmailChange").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser();const next=String(root.querySelector("#tbwNewEmail").value||"").trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next))throw new Error("Enter a valid email address.");if(next===String(user.email||"").toLowerCase())throw new Error("Enter an email address different from your current one.");const {data,error}=await supabase.auth.updateUser({email:next},{emailRedirectTo:customerEmailCallbackUrl()});if(error)throw error;root.querySelector("#tbwEmailChangeStatus").textContent="Verification link sent to the new email address. Your current email remains active until verification is completed.";root.querySelector("#tbwEmailStatus").textContent="New email verification pending";root.querySelector("#tbwNewEmail").value="";}catch(err){status("tbwEmailChangeStatus",err.message);}finally{b.disabled=false;}});
  root.querySelector("#tbwResendEmail").addEventListener("click",async()=>{const b=root.querySelector("#tbwResendEmail");b.disabled=true;try{const user=await currentUser();if(user.email_confirmed_at)throw new Error("Your current email is already verified. Use Change email address to update it.");if(!user.email)throw new Error("Registered email address is unavailable.");const {error}=await supabase.auth.resend({type:"signup",email:user.email,options:{emailRedirectTo:window.location.origin+window.location.pathname}});if(error)throw error;status("tbwEmailChangeStatus","Verification email resent. You can continue using TaskBuddy while verification is pending.");}catch(err){status("tbwEmailChangeStatus",err.message);}finally{b.disabled=false;}});
  root.querySelector("#tbwProfile").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser();const fd=new FormData(e.currentTarget);const first=String(fd.get("first_name")).trim(),last=String(fd.get("last_name")).trim(),dob=String(fd.get("date_of_birth")),gender=String(fd.get("gender")||"");if(!first||!last||!dob||new Date(dob)>=new Date(new Date().toDateString()))throw new Error("Enter a valid name and date of birth.");if(!["male","female","other","prefer_not_to_say"].includes(gender))throw new Error("Select your gender to continue.");const {error}=await supabase.from("customer_profiles").update({first_name:first,last_name:last,date_of_birth:dob,gender,updated_at:new Date().toISOString()}).eq("user_id",user.id);if(error)throw error;status("tbwProfileStatus","Profile updated.");}catch(err){status("tbwProfileStatus",err.message);}finally{b.disabled=false;}});
  const mobileChange={requestId:"",oldChallengeId:"",newChallengeId:"",oldVerified:false,newVerified:false};
  const mobileDigits=value=>String(value||"").replace(/\D/g,"");
  const mobilePhone=value=>{const digits=mobileDigits(value);return /^[6-9][0-9]{9}$/.test(digits)?"+91"+digits:null;};
  const makeMobileRequestId=()=>"TB-CUST-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
  async function invokeCustomerOtp(action,phone,extra={}){
    const {data,error}=await supabase.functions.invoke("taskbuddy-phone-otp",{body:{action,phone,app:"customer",request_id:mobileChange.requestId,...extra}});
    if(error){let message=error.message||"Mobile OTP service is unavailable.";try{const payload=await error.context?.json();if(payload?.error)message=payload.error;}catch{}throw new Error(message);}
    if(!data?.success)throw new Error(data?.error||"Mobile OTP request failed.");
    return data;
  }
  const setMobileStatus=message=>status("tbwMobileChangeStatus",message);
  const refreshMobileButtons=()=>{
    root.querySelector("#tbwVerifyOldMobileOtp").disabled=!mobileChange.oldChallengeId||mobileChange.oldVerified;
    root.querySelector("#tbwSendNewMobileOtp").disabled=!mobileChange.oldVerified||mobileChange.newVerified;
    root.querySelector("#tbwVerifyNewMobileOtp").disabled=!mobileChange.newChallengeId||mobileChange.newVerified;
    root.querySelector("#tbwConfirmMobileChange").disabled=!(mobileChange.oldVerified&&mobileChange.newVerified&&mobileChange.oldChallengeId&&mobileChange.newChallengeId);
  };
  root.querySelector("#tbwSendOldMobileOtp").addEventListener("click",async e=>{
    const button=e.currentTarget;button.disabled=true;
    try{
      const user=await currentUser(),phone=mobilePhone(user.phone);
      if(!phone)throw new Error("Your current registered mobile number is invalid. Contact TaskBuddy Support.");
      mobileChange.requestId=makeMobileRequestId();mobileChange.oldChallengeId="";mobileChange.newChallengeId="";mobileChange.oldVerified=false;mobileChange.newVerified=false;
      root.querySelector("#tbwOldMobileOtp").value="";root.querySelector("#tbwNewMobileOtp").value="";
      const result=await invokeCustomerOtp("send_mobile_change_old",phone);
      mobileChange.oldChallengeId=result.challenge_id;setMobileStatus(result.test_mode ? "STAGING TEST OTP: "+result.debug_otp+" (no SMS sent)." : "OTP sent to your currently registered mobile number.");refreshMobileButtons();
    }catch(err){setMobileStatus(err.message);}finally{button.disabled=false;}
  });
  root.querySelector("#tbwVerifyOldMobileOtp").addEventListener("click",async e=>{
    const button=e.currentTarget;button.disabled=true;
    try{
      const user=await currentUser(),phone=mobilePhone(user.phone),otp=String(root.querySelector("#tbwOldMobileOtp").value||"").trim();
      if(!phone||!/^\d{6}$/.test(otp)||!mobileChange.requestId||!mobileChange.oldChallengeId)throw new Error("Enter the 6-digit OTP sent to your current mobile number.");
      await invokeCustomerOtp("verify_mobile_change",phone,{stage:"old",challenge_id:mobileChange.oldChallengeId,otp});
      mobileChange.oldVerified=true;setMobileStatus("Current mobile number verified. Now send an OTP to your new number.");refreshMobileButtons();
    }catch(err){setMobileStatus(err.message);button.disabled=false;}
  });
  root.querySelector("#tbwSendNewMobileOtp").addEventListener("click",async e=>{
    const button=e.currentTarget;button.disabled=true;
    try{
      const user=await currentUser(),oldPhone=mobilePhone(user.phone),newPhone=mobilePhone(root.querySelector("#tbwNewMobile").value);
      if(!mobileChange.oldVerified||!oldPhone)throw new Error("Verify your current mobile number first.");
      if(!newPhone)throw new Error("Enter a valid 10-digit Indian mobile number.");
      if(newPhone===oldPhone)throw new Error("Enter a new mobile number different from your current number.");
      const result=await invokeCustomerOtp("send_mobile_change_new",newPhone);
      mobileChange.newChallengeId=result.challenge_id;mobileChange.newVerified=false;root.querySelector("#tbwNewMobileOtp").value="";
      setMobileStatus(result.test_mode ? "STAGING TEST OTP: "+result.debug_otp+" (no SMS sent)." : "OTP sent to your new mobile number.");refreshMobileButtons();
    }catch(err){setMobileStatus(err.message);button.disabled=false;}
  });
  root.querySelector("#tbwVerifyNewMobileOtp").addEventListener("click",async e=>{
    const button=e.currentTarget;button.disabled=true;
    try{
      const newPhone=mobilePhone(root.querySelector("#tbwNewMobile").value),otp=String(root.querySelector("#tbwNewMobileOtp").value||"").trim();
      if(!newPhone||!/^\d{6}$/.test(otp)||!mobileChange.newChallengeId)throw new Error("Enter the 6-digit OTP sent to your new mobile number.");
      await invokeCustomerOtp("verify_mobile_change",newPhone,{stage:"new",challenge_id:mobileChange.newChallengeId,otp});
      mobileChange.newVerified=true;setMobileStatus("New mobile number verified. Confirm the change to update your account.");refreshMobileButtons();
    }catch(err){setMobileStatus(err.message);button.disabled=false;}
  });
  root.querySelector("#tbwConfirmMobileChange").addEventListener("click",async e=>{
    const button=e.currentTarget;button.disabled=true;
    try{
      const newPhone=mobilePhone(root.querySelector("#tbwNewMobile").value);
      if(!newPhone||!mobileChange.oldVerified||!mobileChange.newVerified)throw new Error("Verify both mobile numbers before confirming.");
      const {data,error}=await supabase.functions.invoke("taskbuddy-customer-mobile-change",{body:{request_id:mobileChange.requestId,new_phone:newPhone,old_challenge_id:mobileChange.oldChallengeId,new_challenge_id:mobileChange.newChallengeId}});
      if(error){let message=error.message||"Mobile number could not be changed.";try{const payload=await error.context?.json();if(payload?.error)message=payload.error;}catch{}throw new Error(message);}
      if(!data?.success)throw new Error(data?.error||"Mobile number could not be changed.");
      const {error:refreshError}=await supabase.auth.refreshSession();if(refreshError)throw refreshError;
      await loadProfile();mobileChange.requestId="";mobileChange.oldChallengeId="";mobileChange.newChallengeId="";mobileChange.oldVerified=false;mobileChange.newVerified=false;
      root.querySelector("#tbwNewMobile").value="";root.querySelector("#tbwOldMobileOtp").value="";root.querySelector("#tbwNewMobileOtp").value="";
      setMobileStatus("Mobile number updated successfully. Both OTP verifications were recorded.");refreshMobileButtons();
    }catch(err){setMobileStatus(err.message);button.disabled=false;}
  });
  refreshMobileButtons();

  async function loadAddresses(){const user=await currentUser();const list=root.querySelector("#tbwAddressList");list.textContent="Loading saved addresses…";const {data,error}=await supabase.from("customer_addresses").select("id,label,address_text,locality,city,state,postal_code,apartment_building,flat_house_number,floor,block_tower,street_road,landmark,additional_instructions,latitude,longitude,is_default,created_at").eq("customer_user_id",user.id).order("created_at",{ascending:false});if(error)throw error;list.replaceChildren();if(!data?.length){list.textContent="No saved addresses yet.";return;}for(const a of data){const row=el("div","tbw-row");const title=el("strong","",a.label+(a.is_default?" · Default":""));const parts=[a.flat_house_number,a.apartment_building,a.floor&&("Floor "+a.floor),a.block_tower,a.street_road,a.address_text,a.locality,a.landmark,a.city,a.state,a.postal_code,a.additional_instructions].filter(Boolean);const body=el("p","",parts.join(", ")+(a.latitude!=null&&a.longitude!=null?" · GPS pin saved":""));const del=el("button","tbw-danger","Delete");del.type="button";del.addEventListener("click",async()=>{del.disabled=true;const r=await supabase.from("customer_addresses").delete().eq("id",a.id).eq("customer_user_id",user.id);if(r.error){del.disabled=false;status("tbwProfileStatus",r.error.message);return;}await loadAddresses();});row.append(title,body,del);list.append(row);}}
  root.querySelector("#tbwAddress").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser();const fd=new FormData(e.currentTarget);const address={customer_user_id:user.id,label:String(fd.get("label")),address_text:String(fd.get("address_text")).trim(),apartment_building:String(fd.get("apartment_building")||"").trim(),flat_house_number:String(fd.get("flat_house_number")||"").trim(),floor:String(fd.get("floor")||"").trim(),block_tower:String(fd.get("block_tower")||"").trim(),street_road:String(fd.get("street_road")||"").trim(),locality:String(fd.get("locality")||"").trim(),landmark:String(fd.get("landmark")||"").trim(),city:String(fd.get("city")).trim(),state:String(fd.get("state")).trim(),postal_code:String(fd.get("postal_code")).trim(),additional_instructions:String(fd.get("additional_instructions")||"").trim(),latitude:fd.get("latitude")?Number(fd.get("latitude")):null,longitude:fd.get("longitude")?Number(fd.get("longitude")):null};const {error}=await supabase.from("customer_addresses").insert(address);if(error)throw error;e.currentTarget.reset();await loadAddresses();}catch(err){status("tbwProfileStatus",err.message);}finally{b.disabled=false;}});

  root.querySelector("#tbwUseLocation").addEventListener("click",async()=>{
    const statusNode=root.querySelector("#tbwLocationStatus");
    statusNode.textContent="Checking Founder-enabled location access…";
    const {data:control,error:controlError}=await supabase.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","maps_provider").maybeSingle();
    if(controlError||control?.enabled!==true){statusNode.textContent="Location services are currently unavailable. Enter the address manually.";return;}
    try{
      let position;
      if(window.Capacitor?.isNativePlatform?.()){
        const {Geolocation}=await import("https://cdn.jsdelivr.net/npm/@capacitor/geolocation@9.0.0/+esm");
        let permission=await Geolocation.checkPermissions();
        if(permission.location!=="granted"&&permission.coarseLocation!=="granted")permission=await Geolocation.requestPermissions();
        if(permission.location!=="granted"&&permission.coarseLocation!=="granted")throw new Error("Location permission was not granted. Enter the address manually.");
        position=await Geolocation.getCurrentPosition({enableHighAccuracy:true,timeout:15000,maximumAge:30000});
      }else{
        if(!navigator.geolocation)throw new Error("Location is unavailable on this device. Enter the address manually.");
        position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:15000,maximumAge:30000}));
      }
      root.querySelector('[name="latitude"]').value=String(position.coords.latitude);
      root.querySelector('[name="longitude"]').value=String(position.coords.longitude);
      statusNode.textContent="GPS coordinates saved with this address. Check that the written address is also correct.";
    }catch(error){statusNode.textContent=error.message||"Could not get GPS location. Enter the address manually.";}
  });

  const addressMapState={map:null,marker:null,leaflet:null,cssLoaded:false};
  function setMapCoordinates(lat,lng){root.querySelector('[name="latitude"]').value=String(Number(lat).toFixed(7));root.querySelector('[name="longitude"]').value=String(Number(lng).toFixed(7));status("tbwMapStatus","Service pin selected: "+Number(lat).toFixed(6)+", "+Number(lng).toFixed(6)+". Save the address to keep this location.");}
  async function ensureAddressMap(){
    if(addressMapState.map){addressMapState.map.invalidateSize();return;}
    if(!addressMapState.cssLoaded){const link=document.createElement("link");link.rel="stylesheet";link.href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";document.head.append(link);addressMapState.cssLoaded=true;}
    const mod=await import("https://esm.sh/leaflet@1.9.4");const L=mod.default||mod;addressMapState.leaflet=L;
    const lat=Number(root.querySelector('[name="latitude"]').value)||25.5941,lng=Number(root.querySelector('[name="longitude"]').value)||85.1376;
    const map=L.map(root.querySelector("#tbwAddressMap")).setView([lat,lng],13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
    const marker=L.marker([lat,lng],{draggable:true}).addTo(map);
    marker.on("dragend",()=>{const p=marker.getLatLng();setMapCoordinates(p.lat,p.lng);});
    map.on("click",event=>{marker.setLatLng(event.latlng);setMapCoordinates(event.latlng.lat,event.latlng.lng);});
    addressMapState.map=map;addressMapState.marker=marker;setMapCoordinates(lat,lng);setTimeout(()=>map.invalidateSize(),150);
  }
  root.querySelector("#tbwOpenMap").addEventListener("click",async e=>{const b=e.currentTarget;b.disabled=true;try{const map=root.querySelector("#tbwAddressMap");map.hidden=false;await ensureAddressMap();}catch(err){status("tbwMapStatus","Map could not load. You can still enter the address manually. "+err.message);}finally{b.disabled=false;}});
  root.querySelector("#tbwAddressSearch").addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();root.querySelector("#tbwSearchAddress").click();}});
  root.querySelector("#tbwSearchAddress").addEventListener("click",async e=>{const b=e.currentTarget;b.disabled=true;const results=root.querySelector("#tbwAddressSearchResults");try{const q=root.querySelector("#tbwAddressSearch").value.trim();if(q.length<3)throw new Error("Enter at least 3 characters to search.");status("tbwMapStatus","Searching OpenStreetMap place index…");const response=await fetch("https://photon.komoot.io/api/?q="+encodeURIComponent(q)+"&limit=5&lang=en",{headers:{Accept:"application/json"}});if(!response.ok)throw new Error("Location search is temporarily unavailable.");const payload=await response.json();results.replaceChildren();const features=payload.features||[];if(!features.length){results.textContent="No matching places found. Try a nearby landmark, street or PIN code.";return;}for(const feature of features){const p=feature.properties||{},coords=feature.geometry?.coordinates;if(!coords||coords.length<2)continue;const label=[p.name,p.street,p.district,p.city||p.town||p.village,p.state,p.postcode].filter(Boolean).join(", ");const choice=el("button","tbw-search-result",label||q);choice.type="button";choice.addEventListener("click",async()=>{try{root.querySelector('[name="address_text"]').value=label||q;if(p.city||p.town||p.village)root.querySelector('[name="city"]').value=p.city||p.town||p.village;if(p.state)root.querySelector('[name="state"]').value=p.state;if(p.postcode)root.querySelector('[name="postal_code"]').value=p.postcode;root.querySelector('[name="locality"]').value=p.district||p.suburb||p.neighbourhood||"";root.querySelector('[name="street_road"]').value=p.street||"";root.querySelector('[name="landmark"]').value=p.name||"";const [lng,lat]=coords;setMapCoordinates(lat,lng);root.querySelector("#tbwAddressMap").hidden=false;await ensureAddressMap();addressMapState.map.setView([lat,lng],16);addressMapState.marker.setLatLng([lat,lng]);status("tbwMapStatus","Search result selected. Drag the pin or tap the map to fine-tune the location.");}catch(err){status("tbwMapStatus",err.message);}});results.append(choice);}status("tbwMapStatus","Select the correct search result. You can then move the map pin.");}catch(err){status("tbwMapStatus",err.message);}finally{b.disabled=false;}});
  root.querySelector("#tbwAddress").addEventListener("reset",()=>{if(addressMapState.marker){addressMapState.marker.setLatLng([25.5941,85.1376]);if(addressMapState.map)addressMapState.map.setView([25.5941,85.1376],13);}});
  const bookingHistoryState={rows:[],offset:0,pageSize:25,hasMore:true,loading:false};
  const displayService=b=>Array.isArray(b.service_categories)?(b.service_categories[0]?.name||"TaskBuddy service"):(b.service_categories?.name||"TaskBuddy service");
  function safePrint(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
  async function loadBookingDetails(booking){
    const panel=root.querySelector("#tbwBookingDetails");panel.hidden=false;panel.replaceChildren(el("p","tbw-muted","Loading booking details…"));
    try{
      const [{data:events,error:eventError},{data:payments,error:paymentError}]=await Promise.all([
        supabase.from("booking_events").select("event_type,actor_role,created_at").eq("booking_id",booking.id).order("created_at",{ascending:true}).limit(100),
        supabase.from("taskbuddy_payment_orders").select("order_id,amount,currency,purpose,status,cf_payment_id,payment_mode,paid_at,created_at").eq("booking_id",booking.id).order("created_at",{ascending:true}).limit(50)
      ]);
      if(eventError)throw eventError;if(paymentError)throw paymentError;
      panel.replaceChildren();
      const head=el("div","tbw-row");head.append(el("strong","","Booking Details · "+displayService(booking)),el("p","tbw-muted","Customer Reference Number: Pending assignment · Internal booking identifier is not displayed."));const close=el("button","tbw-secondary","Close details");close.type="button";close.addEventListener("click",()=>{panel.hidden=true;});head.append(close);panel.append(head);
      const detailRows=[
        ["Status",String(booking.booking_status||"").replaceAll("_"," ")],
        ["Requested date",booking.requested_date||"Not recorded"],
        ["Requested time",booking.requested_time||"Not recorded"],
        ["Created",new Date(booking.created_at).toLocaleString()],
        ["Task description",booking.task_description],
        ["Address",JSON.stringify(booking.address_snapshot||{})],
        ["Approved scope snapshot",JSON.stringify(booking.scope_snapshot||{})],
        ["Service form details",JSON.stringify(booking.service_form_data||{})],
        ["Estimated subtotal",money(booking.estimated_subtotal)],
        ["Platform Fee",money(booking.platform_fee)],
        ["GST",money(booking.gst_amount)],
        ["Estimated total",money(booking.estimated_total)],
        ["Advance percentage",String(booking.advance_percent)+"%"],
        ["Payment status",String(booking.payment_status||"pending").replaceAll("_"," ")]
      ];
      const details=el("div","tbw-row");for(const [label,value] of detailRows){details.append(el("strong","",label),el("p","tbw-muted",String(value??"Not recorded")));}panel.append(details);
      const timeline=el("div","tbw-row");timeline.append(el("strong","","Booking Activity"));if(!events?.length)timeline.append(el("p","tbw-muted","No activity events are available yet."));for(const event of events||[])timeline.append(el("p","tbw-muted",event.event_type.replaceAll("_"," ")+" · "+event.actor_role+" · "+new Date(event.created_at).toLocaleString()));panel.append(timeline);
      const paymentBox=el("div","tbw-row");paymentBox.append(el("strong","","Payment Records"));if(!payments?.length)paymentBox.append(el("p","tbw-muted","No payment transaction records are linked to this booking yet."));for(const pay of payments||[])paymentBox.append(el("p","tbw-muted",money(pay.amount)+" · "+pay.purpose.replaceAll("_"," ")+" · "+pay.status+" · "+(pay.cf_payment_id||pay.order_id)+" · "+new Date(pay.created_at).toLocaleString()));panel.append(paymentBox);
      const printSummary=el("button","tbw-secondary tbw-receipt","Print booking summary / Save as PDF");printSummary.type="button";printSummary.addEventListener("click",()=>{
        const win=window.open("about:blank","_blank");if(!win){status("tbwProfileStatus","Allow pop-ups to print the booking summary.");return;}
        const rows=detailRows.map(([k,v])=>"<tr><th>"+safePrint(k)+"</th><td>"+safePrint(v)+"</td></tr>").join("");
        const paymentHtml=(payments||[]).map(p=>"<tr><td>"+safePrint(p.purpose)+"</td><td>"+safePrint(p.amount+" "+p.currency)+"</td><td>"+safePrint(p.status)+"</td><td>"+safePrint(p.cf_payment_id||p.order_id)+"</td><td>"+safePrint(p.paid_at||"Not paid")+"</td></tr>").join("");
        win.document.write("<!doctype html><html><head><title>TaskBuddy Booking Summary</title><style>body{font:14px Arial,sans-serif;padding:28px;color:#172b3a}h1{color:#12466d}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #ccd6df;padding:8px;text-align:left;vertical-align:top}th{width:28%;background:#f2f6f9}.note{color:#5c6b78;font-size:12px}</style></head><body><h1>TaskBuddy — Booking Summary</h1><p>"+safePrint(displayService(booking))+"</p><p class='note'>Customer Reference Number: Pending assignment. This document is a booking summary, not a tax invoice or proof of payment.</p><table>"+rows+"</table><h2>Payment transactions</h2><table><tr><th>Purpose</th><th>Amount</th><th>Status</th><th>Transaction reference</th><th>Paid at</th></tr>"+(paymentHtml||"<tr><td colspan='5'>No payment transaction recorded.</td></tr>")+"</table><p class='note'>TaskBuddy support is available from the Customer App. Generated "+safePrint(new Date().toLocaleString())+".</p></body></html>");win.document.close();win.focus();win.print();
      });panel.append(printSummary);
      const paid=(payments||[]).filter(p=>p.status==="paid");if(paid.length){const receipt=el("button","tbw-secondary tbw-receipt","Print payment receipt(s)");receipt.type="button";receipt.addEventListener("click",()=>{const win=window.open("","_blank","noopener,noreferrer");if(!win){status("tbwProfileStatus","Allow pop-ups to print the payment receipt.");return;}win.opener=null;const rows=paid.map(p=>"<tr><td>"+safePrint(p.purpose)+"</td><td>"+safePrint(p.amount+" "+p.currency)+"</td><td>"+safePrint(p.cf_payment_id||p.order_id)+"</td><td>"+safePrint(p.paid_at||"")+"</td></tr>").join("");win.document.write("<!doctype html><html><head><title>TaskBuddy Payment Receipt</title><style>body{font:14px Arial;padding:28px;color:#172b3a}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccd6df;padding:9px;text-align:left}</style></head><body><h1>TaskBuddy — Payment Receipt</h1><p>"+safePrint(displayService(booking))+"</p><p>Customer Reference Number: Pending assignment.</p><p>This is a payment confirmation record, not a GST tax invoice.</p><table><tr><th>Purpose</th><th>Amount</th><th>Payment reference</th><th>Paid at</th></tr>"+rows+"</table></body></html>");win.document.close();win.focus();win.print();});panel.append(receipt);}
    }catch(err){panel.replaceChildren(el("p","tbw-muted","Booking details could not be loaded: "+(err.message||"Unknown error")));}
  }
  function renderBookingHistory(){
    const host=root.querySelector("#tbwBookingHistory");host.replaceChildren();
    const groups=[
      ["Upcoming",new Set(["requested","matching","assigned"])],
      ["Ongoing",new Set(["partner_en_route","in_progress","awaiting_customer_approval","disputed"])],
      ["Completed",new Set(["completed"])],
      ["Cancelled",new Set(["cancelled"])]
    ];
    for(const [label,statuses] of groups){
      const section=el("div","tbw-row"),heading=el("strong","",label),items=bookingHistoryState.rows.filter(b=>statuses.has(b.booking_status));section.append(heading);
      if(!items.length)section.append(el("p","tbw-muted","No "+label.toLowerCase()+" bookings."));
      for(const booking of items){
        const row=el("article","tbw-row");
        row.append(el("strong","",displayService(booking)),el("p","tbw-muted",String(booking.requested_date||"")+" · "+String(booking.requested_time||"")+" · Created "+new Date(booking.created_at).toLocaleDateString()),el("span","tbw-pill",String(booking.booking_status||"").replaceAll("_"," ")),el("p","tbw-muted","Payment: "+String(booking.payment_status||"pending").replaceAll("_"," ")));
        const details=el("button","tbw-secondary","View booking details");details.type="button";details.addEventListener("click",()=>loadBookingDetails(booking));row.append(details);section.append(row);
      }host.append(section);
    }
    if(!bookingHistoryState.rows.length)host.textContent="No bookings yet. Your booking history will appear here after your first booking.";
    root.querySelector("#tbwLoadOlderBookings").hidden=!bookingHistoryState.hasMore;
  }
  async function loadBookings(reset=true){
    if(bookingHistoryState.loading)return;bookingHistoryState.loading=true;const host=root.querySelector("#tbwBookingHistory");if(reset){bookingHistoryState.rows=[];bookingHistoryState.offset=0;bookingHistoryState.hasMore=true;host.textContent="Loading booking history…";}
    const more=root.querySelector("#tbwLoadOlderBookings");more.disabled=true;
    try{
      const user=await currentUser(),from=bookingHistoryState.offset,to=from+bookingHistoryState.pageSize-1;
      const {data,error}=await supabase.from("bookings").select("id,service_category_id,task_description,requested_date,requested_time,address_snapshot,scope_snapshot,service_form_data,estimated_subtotal,platform_fee,gst_amount,estimated_total,advance_percent,booking_status,payment_status,created_at,service_categories(name)").eq("customer_user_id",user.id).order("created_at",{ascending:false}).order("id",{ascending:false}).range(from,to);
      if(error)throw error;const rows=data||[];bookingHistoryState.rows=reset?rows:[...bookingHistoryState.rows,...rows];bookingHistoryState.offset+=rows.length;bookingHistoryState.hasMore=rows.length===bookingHistoryState.pageSize;renderBookingHistory();
    }catch(err){host.textContent="Booking history could not be loaded: "+(err.message||"Unknown error");}finally{bookingHistoryState.loading=false;more.disabled=false;}
  }
  root.querySelector("#tbwLoadOlderBookings").addEventListener("click",()=>loadBookings(false));
  root.querySelector("#tbwRefreshBookings").addEventListener("click",async e=>{e.currentTarget.disabled=true;try{await loadBookings(true);}finally{e.currentTarget.disabled=false;}});
  const supportHistoryState={offset:0,pageSize:25,hasMore:true,loading:false};
  async function loadSupport(reset=true){
    if(supportHistoryState.loading)return;supportHistoryState.loading=true;
    const form=root.querySelector("#tbwSupport"),history=root.querySelector("#tbwSupportHistory"),older=root.querySelector("#tbwLoadOlderSupport");
    if(reset){supportHistoryState.offset=0;supportHistoryState.hasMore=true;history.textContent="Loading support history…";}
    older.disabled=true;
    try{
      const [{data:flags,error:flagError},{data:user,error:userError}]=await Promise.all([
        supabase.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",["customer_app","customer_support"]),
        supabase.auth.getUser()
      ]);
      if(flagError)throw flagError;if(userError)throw userError;
      const flagMap=Object.fromEntries((flags||[]).map(x=>[x.feature_key,x.enabled]));
      const enabled=flagMap.customer_app!==false&&flagMap.customer_support!==false;
      form.hidden=!enabled;history.hidden=!enabled;older.hidden=!enabled;
      if(!enabled){status("tbwSupportStatus","Support requests are currently paused by Founder Admin.");return;}
      const from=supportHistoryState.offset,to=from+supportHistoryState.pageSize-1;
      const {data,error}=await supabase.from("support_tickets").select("id,subject,description,status,priority,created_at,updated_at").eq("requester_user_id",user.user.id).eq("requester_role","customer").order("created_at",{ascending:false}).order("id",{ascending:false}).range(from,to);
      if(error)throw error;
      const rows=data||[],ids=rows.map(x=>x.id);
      const messageRes=ids.length?await supabase.from("support_ticket_messages").select("id,ticket_id,sender_user_id,sender_role,message,created_at").in("ticket_id",ids).order("created_at",{ascending:true}):{data:[],error:null};
      if(messageRes.error)throw messageRes.error;
      if(reset)history.replaceChildren();
      if(!rows.length&&reset){history.append(el("p","tbw-muted","No support requests yet."));}
      const messages=messageRes.data||[];
      for(const ticket of rows){
        const card=el("article","tbw-row"),title=el("strong","",ticket.subject),meta=el("div","tbw-muted",new Date(ticket.created_at).toLocaleString()),desc=el("p","",ticket.description),pill=el("span","tbw-pill",ticket.status.replaceAll("_"," "));
        const thread=el("div","tbw-row");
        for(const msg of messages.filter(x=>x.ticket_id===ticket.id))thread.append(el("p","tbw-muted",(msg.sender_role==="admin"?"TaskBuddy Support":"You")+": "+msg.message+" · "+new Date(msg.created_at).toLocaleString()));
        const reply=el("form",""),textarea=el("textarea");textarea.name="message";textarea.maxLength=5000;textarea.required=true;textarea.placeholder="Reply to TaskBuddy Support";const send=el("button","");send.type="submit";send.textContent="Send reply";reply.append(textarea,send);
        reply.addEventListener("submit",async e=>{e.preventDefault();send.disabled=true;try{const message=textarea.value.trim();if(!message)throw new Error("Reply cannot be empty.");const {error}=await supabase.from("support_ticket_messages").insert({ticket_id:ticket.id,sender_user_id:user.user.id,sender_role:"customer",message});if(error)throw error;status("tbwSupportStatus","Reply sent to TaskBuddy Support.");await loadSupport(true);}catch(err){status("tbwSupportStatus",err.message||"Reply could not be sent.");send.disabled=false;}});
        card.append(title,meta,desc,pill,thread,reply);history.append(card);
      }
      supportHistoryState.offset+=rows.length;supportHistoryState.hasMore=rows.length===supportHistoryState.pageSize;older.hidden=!supportHistoryState.hasMore;
    }catch(err){if(reset)history.textContent="Support history could not be loaded: "+(err.message||"Unknown error");else status("tbwSupportStatus",err.message||"Older support history could not be loaded.");}
    finally{supportHistoryState.loading=false;older.disabled=false;}
  }
  root.querySelector("#tbwLoadOlderSupport").addEventListener("click",()=>loadSupport(false));
  root.querySelector("#tbwSupport").addEventListener("submit",async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;
    try{
      const user=await currentUser(),fd=new FormData(e.currentTarget);
      const payload={requester_user_id:user.id,requester_role:"customer",subject:String(fd.get("subject")).trim(),description:String(fd.get("description")).trim(),priority:"normal"};
      const {error}=await supabase.from("support_tickets").insert(payload);if(error)throw error;
      e.currentTarget.reset();status("tbwSupportStatus","Support ticket created. You can track its status below.");await loadSupport(true);
    }catch(err){status("tbwSupportStatus",err.message||"Support ticket could not be created.");}
    finally{button.disabled=false;}
  });
  async function loadPayments(){const user=await currentUser();const {data:gatewayFlag,error:gatewayFlagError}=await supabase.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","cashfree_payments").maybeSingle();if(gatewayFlagError)throw gatewayFlagError;const testButton=root.querySelector("#tbwTestPayment");if(testButton)testButton.hidden=gatewayFlag?.enabled!==true;if(gatewayFlag?.enabled!==true)status("tbwPaymentStatus","Cashfree gateway is paused by Founder Admin. Payment testing will appear here after activation.");const list=root.querySelector("#tbwPaymentList");list.textContent="Loading payment history…";const {data,error}=await supabase.from("taskbuddy_payment_orders").select("id,order_id,booking_id,amount,currency,purpose,status,cf_payment_id,payment_mode,payment_status_detail,created_at,paid_at").eq("customer_user_id",user.id).order("created_at",{ascending:false}).limit(50);if(error)throw error;list.replaceChildren();if(!data?.length){list.textContent="No payment records yet.";return;}for(const p of data){const row=el("div","tbw-row");row.append(el("strong","",money(p.amount)+" · "+p.purpose.replaceAll("_"," ")),el("p","", "Order: "+p.order_id+" · "+new Date(p.created_at).toLocaleString()),el("span","tbw-pill",p.status.toUpperCase()));if(p.status==="paid"){row.append(el("p","tbw-muted","Sandbox payment confirmed by Cashfree. Reference: "+(p.cf_payment_id||p.order_id)));}list.append(row);}}
  async function invokePayment(body){const {data,error}=await supabase.functions.invoke("taskbuddy-cashfree-payments",{body});if(error){let message=error.message||"Payment service unavailable.";try{const payload=await error.context?.json();if(payload?.error)message=payload.error;}catch{}throw new Error(message);}if(data?.success===false)throw new Error(data.error||"Payment request failed.");return data;}
  async function loadCashfreeSdk(){if(window.Cashfree)return;await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://sdk.cashfree.com/js/v3/cashfree.js";s.onload=resolve;s.onerror=()=>reject(new Error("Cashfree checkout SDK could not load."));document.head.append(s);});}
  async function verifyOrderStatus(orderId){const data=await invokePayment({action:"verify_order",order_id:orderId});const state=data?.payment_status||"PENDING";status("tbwPaymentStatus",state==="SUCCESS"?"Cashfree Sandbox payment verified successfully.":state==="FAILED"?"Cashfree reports a failed or mismatched test payment.":"Payment status: "+state+". Check again shortly.");await loadPayments();return data;}
  async function runCashfreeCheckout(paymentSessionId,orderId){await loadCashfreeSdk();const cashfree=window.Cashfree({mode:"sandbox"});const container=root.querySelector("#tbwCashfreeContainer");container.hidden=false;container.replaceChildren();activate("payments");status("tbwPaymentStatus","Complete the secure Cashfree Sandbox checkout below.");const result=await cashfree.checkout({paymentSessionId,redirectTarget:container,appearance:{width:"100%",height:"650px"}});if(result?.error)status("tbwPaymentStatus",result.error.message||"Cashfree checkout reported an error. Verifying final status…");else if(result?.redirect)status("tbwPaymentStatus","Cashfree opened its redirect fallback. Final status will be verified when you return.");else status("tbwPaymentStatus","Checkout completed. Verifying payment directly with Cashfree…");if(!result?.redirect)await verifyOrderStatus(orderId);return result;}
  window.taskbuddyCustomerPayment={checkout:runCashfreeCheckout};
  root.querySelector("#tbwTestPayment").addEventListener("click",async e=>{const b=e.currentTarget;b.disabled=true;status("tbwPaymentStatus","Creating secure ₹1 sandbox order…");try{await currentUser();const data=await invokePayment({action:"create_order",purpose:"gateway_test"});if(!data?.payment_session_id)throw new Error("Cashfree sandbox order could not be created. Check server-side Cashfree test credentials.");await runCashfreeCheckout(data.payment_session_id,data.order_id);}catch(err){status("tbwPaymentStatus",err.message||"Cashfree test payment failed.");}finally{b.disabled=false;}});
  async function verifyReturn(){const params=new URLSearchParams(location.search);const orderId=params.get("cashfree_order_id");if(!orderId)return;activate("payments");status("tbwPaymentStatus","Verifying payment directly with Cashfree…");try{await verifyOrderStatus(orderId);}catch(err){status("tbwPaymentStatus","Payment verification pending: "+err.message);}finally{const clean=new URL(location.href);clean.searchParams.delete("cashfree_order_id");history.replaceState({},document.title,clean.toString());}}
  root.querySelector("#tbwFeedback").addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const user=await currentUser();const fd=new FormData(e.currentTarget);const {error}=await supabase.from("app_feedback").insert({reporter_user_id:user.id,reporter_role:"customer",app_version:appVersion,feature_area:String(fd.get("feature_area")),feedback_type:String(fd.get("feedback_type")),details:String(fd.get("details")).trim()});if(error)throw error;e.currentTarget.reset();status("tbwFeedbackStatus","Thank you. Your feedback has been sent to TaskBuddy.");}catch(err){status("tbwFeedbackStatus",err.message);}finally{b.disabled=false;}});
  root.querySelector("#tbwSignOut").addEventListener("click",async e=>{e.currentTarget.disabled=true;const {error}=await supabase.auth.signOut();if(error){status("tbwAccountStatus",error.message);e.currentTarget.disabled=false;}else location.reload();});
  const channelRef={channel:null};
  async function startRealtime(){const user=await currentUser();if(channelRef.channel)supabase.removeChannel(channelRef.channel);const {data:flags,error:flagError}=await supabase.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","customer_live_updates").maybeSingle();if(flagError)throw flagError;if(flags?.enabled===false){status("tbwUpdates","Live booking updates are paused by Founder Admin. Use Refresh to check your bookings.");return;}channelRef.channel=supabase.channel("customer-workspace-"+user.id).on("postgres_changes",{event:"*",schema:"public",table:"taskbuddy_payment_orders",filter:"customer_user_id=eq."+user.id},()=>{loadPayments().catch(()=>{});status("tbwUpdates","A payment record changed. Your latest payment history has been refreshed.");}).on("postgres_changes",{event:"*",schema:"public",table:"taskbuddy_notifications",filter:"recipient_user_id=eq."+user.id},()=>{loadNotifications().catch(()=>{});status("tbwUpdates","A new in-app notification has arrived.");}).on("postgres_changes",{event:"*",schema:"public",table:"bookings",filter:"customer_user_id=eq."+user.id},payload=>{const b=payload.new||{};status("tbwUpdates","Booking status updated: "+(b.booking_status||"updated")+".");loadBookings(true).catch(()=>{});}).subscribe();}
  currentUser().then(async()=>{await loadProfile();await loadAddresses();await loadBookings(true);await loadPayments();await loadSupport();await loadLanguage();await loadNotificationPreferences();await loadNotifications();await loadDeletionRequests();await loadSecurityStatus();await startRealtime();await verifyReturn();}).catch(err=>{status("tbwProfileStatus",err.message);});
  return {destroy(){if(channelRef.channel)supabase.removeChannel(channelRef.channel);root.remove();style.remove();host.dataset.mounted="0";}};
}
