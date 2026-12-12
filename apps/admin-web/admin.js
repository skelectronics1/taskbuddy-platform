import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm";
import { mountSaarthi } from "./saarthi-widget.js";
const supabase=createClient("https://pmfsdxdtaeoahibvcqnx.supabase.co","sb_publishable_J_99tH-XeedRtichVq0FqQ_hTsi8OgG",{auth:{flowType:"pkce",detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
const statusEl=document.getElementById("admin-status"),loginBtn=document.getElementById("admin-login"),logoutBtn=document.getElementById("admin-logout"),resetBtn=document.getElementById("admin-reset"),emailEl=document.getElementById("admin-email"),passwordEl=document.getElementById("admin-password"),newPasswordEl=document.getElementById("admin-new-password"),loginFields=document.getElementById("admin-login-fields"),recoveryFields=document.getElementById("admin-recovery-fields");
let widget=null,handling=false,recoveryMode=false;
const say=m=>statusEl.textContent=m;
function showRecovery(show){recoveryMode=show;loginFields.hidden=show;recoveryFields.hidden=!show;loginBtn.hidden=show;resetBtn.hidden=show;logoutBtn.hidden=!show;}
async function verifyAdmin(session){
 const user=session?.user;
 if(!user){if(widget){widget.destroy();widget=null;}loginBtn.hidden=false;logoutBtn.hidden=true;showRecovery(false);say("Founder Admin ID aur password se sign in karein.");return;}
 loginBtn.hidden=true;resetBtn.hidden=true;logoutBtn.hidden=false;
 if(user.app_metadata?.taskbuddy_role!=="admin"){
  say("Founder account ki permission verify ho rahi hai…");
  const {data,error}=await supabase.functions.invoke("bootstrap-founder-admin",{body:{}});
  if(error||!data?.success){say(data?.error||error?.message||"Is account ko Admin permission nahi hai.");await supabase.auth.signOut();return;}
  const {error:refreshError}=await supabase.auth.refreshSession();
  if(refreshError){say("Permission set ho gayi. Sign out karke dobara sign in karein.");return;}
 }
 const {data:{user:verified},error}=await supabase.auth.getUser();
 if(error||verified?.app_metadata?.taskbuddy_role!=="admin"){say("Founder/Admin permission verify nahi hui. Dobara sign in karein.");return;}
 if(!widget)widget=mountSaarthi({supabase,expectedRole:"admin"});
 recoveryMode=false;loginFields.hidden=true;recoveryFields.hidden=true;loginBtn.hidden=true;resetBtn.hidden=true;logoutBtn.hidden=false;
 say("Founder/Admin session verified. SAARTHI is available. Other Admin modules will appear as secure backends are connected.");
}
loginBtn.addEventListener("click",async()=>{
 const email=emailEl.value.trim(),password=passwordEl.value;
 if(!email||!password){say("Founder Email ID aur password dono bharein.");return;}
 say("Secure sign-in ho raha hai…");
 const {error}=await supabase.auth.signInWithPassword({email,password});
 if(error)say("Login failed: "+error.message);
});
resetBtn.addEventListener("click",async()=>{
 const email=emailEl.value.trim();
 if(!email){say("Password reset link ke liye Founder Email ID bharein.");return;}
 say("Password reset email bheja ja raha hai…");
 const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.href});
 say(error?"Reset request failed: "+error.message:"Agar is email ka account hai, password reset link email par bhej diya gaya hai. Link isi Admin page par kholein.");
});
document.getElementById("admin-save-password").addEventListener("click",async()=>{
 const password=newPasswordEl.value;
 if(password.length<12){say("Naya password kam se kam 12 characters ka rakhein.");return;}
 const {error}=await supabase.auth.updateUser({password});
 if(error){say("Password update failed: "+error.message);return;}
 newPasswordEl.value="";say("Password update ho gaya. Admin permission verify ho rahi hai…");
 const {data:{session}}=await supabase.auth.getSession();await verifyAdmin(session);
});
logoutBtn.addEventListener("click",async()=>{await supabase.auth.signOut();if(widget){widget.destroy();widget=null;}say("Aap sign out ho gaye.");});
supabase.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){showRecovery(true);say("Naya Founder password set karein.");return;}queueMicrotask(()=>verifyAdmin(session));});
const {data:{session}}=await supabase.auth.getSession();await verifyAdmin(session);
