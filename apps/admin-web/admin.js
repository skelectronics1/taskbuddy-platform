import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm";
import { mountSaarthi } from "./saarthi-widget.js";
const supabase = createClient("https://pmfsdxdtaeoahibvcqnx.supabase.co","sb_publishable_J_99tH-XeedRtichVq0FqQ_hTsi8OgG",{
  auth:{flowType:"pkce",detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}
});
const statusEl=document.getElementById("admin-status");
const loginBtn=document.getElementById("admin-login");
const logoutBtn=document.getElementById("admin-logout");
let widget=null;
let handling=false;
const say=(message)=>{statusEl.textContent=message;};
async function handleSession(session){
  if(handling)return;
  handling=true;
  try{
    const user=session?.user;
    if(!user){
      if(widget){widget.destroy();widget=null;}
      loginBtn.hidden=false;logoutBtn.hidden=true;
      say("Sign in with the Founder Google account to continue.");
      return;
    }
    loginBtn.hidden=true;logoutBtn.hidden=false;
    if(user.app_metadata?.taskbuddy_role!=="admin"){
      say("Verifying the Founder account securely…");
      const {data,error}=await supabase.functions.invoke("bootstrap-founder-admin",{body:{}});
      if(error||!data?.success){
        say(data?.error||error?.message||"This account is not authorized for Founder/Admin access.");
        await supabase.auth.signOut();
        return;
      }
      const {error:refreshError}=await supabase.auth.refreshSession();
      if(refreshError){say("Access is prepared. Sign out and sign in again to refresh your secure session.");return;}
    }
    const {data:{user:verifiedUser},error:userError}=await supabase.auth.getUser();
    if(userError||verifiedUser?.app_metadata?.taskbuddy_role!=="admin"){
      say("Founder/Admin role is not present in the refreshed session. Please sign out and sign in again.");
      return;
    }
    if(!widget)widget=mountSaarthi({supabase,expectedRole:"admin"});
    say("Founder/Admin session verified. SAARTHI is available below. Admin business modules will appear as their secure backends are connected.");
  }catch(error){
    say(error instanceof Error?error.message:"Secure sign-in could not be completed.");
  }finally{handling=false;}
}
loginBtn.addEventListener("click",async()=>{
  say("Opening Google sign-in…");
  const {error}=await supabase.auth.signInWithOAuth({
    provider:"google",
    options:{redirectTo:new URL("/admin/",window.location.origin).href}
  });
  if(error)say("Google sign-in failed: "+error.message);
});
logoutBtn.addEventListener("click",async()=>{
  await supabase.auth.signOut();
  if(widget){widget.destroy();widget=null;}
  say("You have signed out.");
});
supabase.auth.onAuthStateChange((_event,session)=>{
  queueMicrotask(()=>handleSession(session));
});
const {data:{session}}=await supabase.auth.getSession();
await handleSession(session);
