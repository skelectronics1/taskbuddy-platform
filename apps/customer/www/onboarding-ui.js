import { requestTaskBuddyStartupPermissions } from "../../packages/platform-permissions/startup-permissions.js";
const LANGUAGES = [
  ["en","English"],["hi","हिन्दी"],["bn","বাংলা"],["te","తెలుగు"],["mr","मराठी"],["ta","தமிழ்"],["ur","اردو"],["gu","ગુજરાતી"],["kn","ಕನ್ನಡ"],["ml","മലയാളം"],["pa","ਪੰਜਾਬੀ"],["or","ଓଡ଼ିଆ"],["as","অসমীয়া"],["ks","कॉशुर"],["ne","नेपाली"],["sd","سنڌي"],["sa","संस्कृतम्"],["kok","कोंकणी"],["doi","डोगरी"],["mni","মৈতৈলোন্"],["brx","बड़ो"],["mai","मैथिली"],["sat","ᱥᱟᱱᱛᱟᱲᱤ"],["ar","العربية"],["fa","فارسی"],["ps","پښتو"],["fr","Français"],["es","Español"],["pt","Português"],["de","Deutsch"],["it","Italiano"],["nl","Nederlands"],["ru","Русский"],["uk","Українська"],["zh","中文"],["ja","日本語"],["ko","한국어"],["id","Bahasa Indonesia"],["ms","Bahasa Melayu"],["th","ไทย"],["vi","Tiếng Việt"],["tr","Türkçe"],["sw","Kiswahili"],["am","አማርኛ"],["he","עברית"],["el","Ελληνικά"],["pl","Polski"],["sv","Svenska"],["no","Norsk"],["da","Dansk"],["fi","Suomi"]
];
const $ = id => document.getElementById(id);
function addStyles(){
 if($("tb-onboarding-styles")) return;
 const s=document.createElement("style");s.id="tb-onboarding-styles";s.textContent=`
 .tb-gold-overlay{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:20px;background:rgba(1,10,22,.82);backdrop-filter:blur(12px)}
 .tb-gold-card{width:min(100%,430px);text-align:center;padding:30px 24px;border-radius:26px;background:radial-gradient(circle at 50% 0%,#fff1be 0%,#d8ad50 18%,#72501c 42%,#122c48 100%);border:1px solid #ffe6a2;box-shadow:0 30px 90px #000b,0 0 45px #e8bd6855,inset 0 2px 2px #fff8;color:#fff;transform:perspective(900px) rotateX(3deg);animation:tbGoldIn .55s cubic-bezier(.2,.85,.2,1) both}
 .tb-gold-card .tb-crown{font-size:38px;filter:drop-shadow(0 5px 8px #3b240c);margin-bottom:8px}
 .tb-gold-card h2{font-size:28px;line-height:1.15;margin:7px 0;color:#fff4d3;text-shadow:0 3px 0 #80561d,0 8px 20px #1a0e00}
 .tb-gold-card p{font-size:14px;color:#fff2d0;line-height:1.5}
 .tb-gold-card button{width:100%;margin-top:16px;padding:12px;border:1px solid #fff0b8 !important;border-radius:13px;background:linear-gradient(110deg,#fff0b2,#d49b36) !important;color:#39250c !important;font-weight:850}
 .tb-language-overlay{position:fixed;inset:0;z-index:99998;display:grid;place-items:center;padding:18px;background:rgba(2,12,25,.94);backdrop-filter:blur(14px)}
 .tb-language-card{width:min(100%,460px);max-height:min(88vh,720px);overflow:auto;padding:24px;border:1px solid #d7b45e;border-radius:23px;background:linear-gradient(145deg,#173d5d,#071a2c);box-shadow:0 25px 80px #0009}
 .tb-language-card h2{margin:0 0 8px;color:#fff}.tb-language-card p{color:#c3d5e5;font-size:13px;line-height:1.5}
 .tb-language-card select{width:100%;height:48px;padding:0 12px;border-radius:12px;background:#071a2c;color:#fff;border:1px solid #7893aa;font:inherit}
 .tb-language-card button{width:100%;margin-top:14px;min-height:46px;border:1px solid #ffe5a0 !important;border-radius:12px;background:linear-gradient(110deg,#f6dc91,#c18a2c) !important;color:#2d200c !important;font-weight:800}
 .tb-permission-overlay{position:fixed;inset:0;z-index:99997;display:grid;place-items:center;padding:18px;background:#020c19df;backdrop-filter:blur(10px)}
 .tb-permission-card{width:min(100%,440px);padding:23px;border:1px solid #5d829f;border-radius:22px;background:#102b46;box-shadow:0 25px 80px #0009}
 .tb-permission-card h2{color:#fff;margin:0 0 8px}.tb-permission-card p,.tb-permission-card li{font-size:13px;line-height:1.55;color:#c5d6e5}.tb-permission-card ul{padding-left:20px}
 @keyframes tbGoldIn{from{opacity:0;transform:perspective(900px) translateY(22px) rotateX(16deg) scale(.94)}to{opacity:1;transform:perspective(900px) translateY(0) rotateX(3deg) scale(1)}}
 @media(prefers-reduced-motion:reduce){.tb-gold-card{animation:none}}
 `;document.head.appendChild(s);
}
function showPopup(title, message, buttonText="Continue"){
 addStyles();const overlay=document.createElement("div");overlay.className="tb-gold-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
 overlay.innerHTML='<div class="tb-gold-card"><div class="tb-crown" aria-hidden="true">✦</div><div style="font-size:11px;letter-spacing:3px;font-weight:900;color:#fff0bf">TASKBUDDY</div><h2></h2><p></p><button type="button"></button></div>';
 overlay.querySelector("h2").textContent=title;overlay.querySelector("p").textContent=message;overlay.querySelector("button").textContent=buttonText;
 overlay.querySelector("button").addEventListener("click",()=>overlay.remove());document.body.appendChild(overlay);
}
function languagePicker(supabase,force=false){
 if(!force&&localStorage.getItem("tb-language-selected")==="yes") return;
 addStyles();const overlay=document.createElement("div");overlay.className="tb-language-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
 const card=document.createElement("div");card.className="tb-language-card";
 const h=document.createElement("h2");h.textContent="Choose your language";
 const p=document.createElement("p");p.textContent="Select the language you prefer. You can change it later in Settings.";
 const select=document.createElement("select");select.id="tb-language-choice";
 LANGUAGES.forEach(([code,name])=>{const o=document.createElement("option");o.value=code;o.textContent=name+" — "+code.toUpperCase();select.appendChild(o)});
 const suggested=(navigator.language||"en").split("-")[0];if(LANGUAGES.some(x=>x[0]===suggested))select.value=suggested;else select.value="en";
 const b=document.createElement("button");b.textContent="Continue";
 b.addEventListener("click",async()=>{const chosen=LANGUAGES.find(x=>x[0]===select.value)||LANGUAGES[0];localStorage.setItem("tb-language-selected","yes");localStorage.setItem("tb-language",chosen[0]);localStorage.setItem("tb-language-name",chosen[1]);document.documentElement.lang=chosen[0];document.documentElement.dir=["ar","fa","ur","ps","he","sd"].includes(chosen[0])?"rtl":"ltr";overlay.remove();const {data:{user}}=await supabase.auth.getUser();if(user)await savePreference(supabase,user.id,chosen[0],chosen[1]);window.dispatchEvent(new CustomEvent("taskbuddy:language-selected",{detail:{code:chosen[0],name:chosen[1]}}));});
 card.append(h,p,select,b);overlay.appendChild(card);document.body.appendChild(overlay);
}
async function savePreference(supabase,userId,code,name){
 try{await supabase.from("taskbuddy_user_preferences").upsert({user_id:userId,preferred_language:code,language_name:name,updated_at:new Date().toISOString()},{onConflict:"user_id"});}catch(_){}
}
async function permissionIntro(role){
 const native=!!window.Capacitor?.isNativePlatform?.();
 if(role==="customer"){
  if(!native)return;
  try{
   const {Geolocation}=await import("https://cdn.jsdelivr.net/npm/@capacitor/geolocation@9.0.0/+esm");
   const current=await Geolocation.checkPermissions();
   if(current.location==="granted"||current.coarseLocation==="granted"){
    const status=document.getElementById("customerLocationPermission");
    if(status)status.textContent="Location permission is enabled. Tap Use current location to choose your service location.";
    return;
   }
  }catch(error){console.warn("[TaskBuddy Permissions] Could not read Customer location permission:",error);}
 }else if(localStorage.getItem("tb-permission-intro-seen-v2")==="yes")return;
 addStyles();const overlay=document.createElement("div");overlay.className="tb-permission-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
 const card=document.createElement("div");card.className="tb-permission-card";
 const h=document.createElement("h2");h.textContent="Set up app permissions";
 const pText=role==="admin"?"TaskBuddy uses notifications for important account and operational updates. Microphone access remains optional and is requested only when you use SAARTHI voice.":"TaskBuddy uses location for service-address selection and job navigation, and notifications for booking updates. It never starts background location tracking. Sharing a live booking location still requires separate consent.";
 const p=document.createElement("p");p.textContent=pText;
 const ul=document.createElement("ul");
 (role==="admin"?[["Notifications","Booking, account and security updates."]]:[["Location","Choose your service address and navigate to an assigned job."],["Notifications","Receive booking and account updates."]]).forEach(([a,b])=>{const li=document.createElement("li");li.textContent=a+": "+b;ul.appendChild(li)});
 const note=document.createElement("p");note.setAttribute("role","status");note.setAttribute("aria-live","polite");note.textContent="Android will ask for each permission separately. You can choose Not now; enable access later in Android Settings.";
 const btn=document.createElement("button");btn.textContent="Continue and allow";
 btn.addEventListener("click",async()=>{
  btn.disabled=true;btn.textContent="Requesting permissions…";
  try{
   const outcome=await requestTaskBuddyStartupPermissions(role);
   note.textContent="Location: "+outcome.location+". Notifications: "+outcome.notifications+". No background tracking is started.";
   if(role==="customer"){
    const status=document.getElementById("customerLocationPermission");
    if(status)status.textContent=outcome.location==="granted"?"Location permission enabled. Tap Use current location when you need it.":"Location permission not granted. Enable it in Android Settings or enter your address manually.";
   }
   if(role!=="customer")localStorage.setItem("tb-permission-intro-seen-v2","yes");
   btn.textContent="Continue";btn.disabled=false;btn.onclick=()=>overlay.remove();
  }catch(error){
   note.textContent="Permission request could not be completed. Enable access in Android Settings or continue without it.";
   console.warn("[TaskBuddy Permissions]",error);btn.textContent="Close";btn.disabled=false;btn.onclick=()=>overlay.remove();
  }
 });
 const skip=document.createElement("button");skip.type="button";skip.className="secondary";skip.textContent="Not now";skip.addEventListener("click",()=>overlay.remove());
 card.append(h,p,ul,note,btn,skip);overlay.appendChild(card);document.body.appendChild(overlay);
}
export function showTaskBuddyWelcome(name,role,mode="login"){
 const clean=(name||"").trim()||"there";
 const heading=mode==="signup"?"Welcome to TaskBuddy!":"Welcome Back!";
 const roleLabel=({customer:"Customer",partner:"Partner",admin:"Admin"})[role]||"TaskBuddy";
 showPopup(heading,clean+" — your "+roleLabel+" account is ready.");
}
export function showTaskBuddyStatus(title,message){showPopup(title,message,"Got it");}
export function initTaskBuddyOnboarding({supabase,role}){
 if(!supabase||!role)return;
 if(role==="customer"){
  languagePicker(supabase);
  if(localStorage.getItem("tb-language-selected")==="yes")void permissionIntro(role);
  else window.addEventListener("taskbuddy:language-selected",()=>void permissionIntro(role),{once:true});
  const brand=document.querySelector(".brand");
  if(brand&&!$("tb-language-switch")){const b=document.createElement("button");b.id="tb-language-switch";b.type="button";b.textContent="Language";b.style.cssText="width:auto;min-height:34px;margin:0 0 0 auto;padding:6px 10px;font-size:11px;border-radius:10px;background:linear-gradient(110deg,#f6dc91,#c18a2c) !important;color:#2d200c !important;border:1px solid #ffe5a0 !important;font-weight:800";b.addEventListener("click",()=>languagePicker(supabase,true));brand.appendChild(b);}
 }
 if(role==="partner"||role==="admin")permissionIntro(role);
 supabase.auth.onAuthStateChange((event,session)=>{
  if(!["SIGNED_IN","USER_UPDATED"].includes(event)||!session?.user)return;
  const user=session.user,meta=user.user_metadata||{};
  if(!user.email_confirmed_at||user.email_change)return;
  let displayName=[meta.first_name,meta.last_name].filter(Boolean).join(" ")||meta.display_name||meta.full_name||meta.name||"";
  if(role!=="admin"&&!displayName)return;
  const roleLabel=role==="admin"?"Admin":role==="partner"?"Partner":"Customer";
  setTimeout(async()=>{
   if(role==="admin"&&!displayName){
    try{
     const membership=await supabase.from("taskbuddy_admin_memberships").select("display_name").eq("user_id",user.id).maybeSingle();
     displayName=membership.data?.display_name||user.app_metadata?.taskbuddy_login_id||"";
    }catch(_){displayName=user.app_metadata?.taskbuddy_login_id||"";}
   }
   const name=displayName||user.app_metadata?.taskbuddy_login_id||user.email?.split("@")[0]||"there";
   if(role==="partner"){
    try{
     const gate=await supabase.from("taskbuddy_feature_controls").select("enabled").eq("feature_key","partner_face_verification").maybeSingle();
     if(gate.error||gate.data?.enabled===true)return;
    }catch(_){return;}
   }
   let pref=null;
   try{const result=await supabase.from("taskbuddy_user_preferences").select("preferred_language,language_name,customer_welcome_seen_at,partner_welcome_seen_at,admin_welcome_seen_at").eq("user_id",user.id).maybeSingle();pref=result.data||null;}catch(_){}
   const welcomeField=role==="admin"?"admin_welcome_seen_at":role==="partner"?"partner_welcome_seen_at":"customer_welcome_seen_at";
   const firstLogin=!pref?.[welcomeField];
   showTaskBuddyWelcome(name,roleLabel.toLowerCase(),firstLogin?"signup":"login");
   const code=role==="customer"?(localStorage.getItem("tb-language")||pref?.preferred_language||"en"):(pref?.preferred_language||"en");
   const label=role==="customer"?(localStorage.getItem("tb-language-name")||pref?.language_name||"English"):(pref?.language_name||"English");
   try{await supabase.from("taskbuddy_user_preferences").upsert({user_id:user.id,preferred_language:code,language_name:label,[welcomeField]:pref?.[welcomeField]||new Date().toISOString(),updated_at:new Date().toISOString()},{onConflict:"user_id"});}catch(_){}
  },0);
 });
}
