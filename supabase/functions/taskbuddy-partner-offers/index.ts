import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const URL=Deno.env.get("SUPABASE_URL")??"";
const ANON=Deno.env.get("SUPABASE_ANON_KEY")??Deno.env.get("SUPABASE_PUBLISHABLE_KEY")??"";
const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const allowedOrigins=new Set(["https://taskbuddy-partner.pages.dev","https://taskbuddy-platform.pages.dev","https://taskbuddy-customer.pages.dev","capacitor://localhost","http://localhost","https://localhost"]);
const corsHeaders=(origin:string|null)=>({"Access-Control-Allow-Origin":origin&&allowedOrigins.has(origin)?origin:"null","Vary":"Origin","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"});
const json=(body:unknown,status=200,origin:string|null=null)=>new Response(JSON.stringify(body),{status,headers:corsHeaders(origin)});
const normalizeSkill=(value:unknown)=>String(value??"").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g," ");
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("origin");\n if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders(origin)});
 if(req.method!=="POST")return json({success:false,error:"Method not allowed."},405,origin);
 if(!URL||!ANON||!SERVICE)return json({success:false,error:"Partner offer service is not configured."},503,origin);
 const auth=req.headers.get("Authorization")??"";
 if(!auth.startsWith("Bearer "))return json({success:false,error:"Partner sign-in is required."},401,origin);
 const userClient=createClient(URL,ANON,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
 const admin=createClient(URL,SERVICE,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const {data:authData,error:authError}=await userClient.auth.getUser();
  const user=authData.user;
  if(authError||!user)return json({success:false,error:"Partner session is invalid."},401,origin);
  const roles=Array.isArray(user.app_metadata?.taskbuddy_roles)?user.app_metadata.taskbuddy_roles:[user.app_metadata?.taskbuddy_role].filter(Boolean);
  const selectedApp=user.user_metadata?.taskbuddy_app??user.app_metadata?.taskbuddy_role;
  if(!roles.includes("partner")||selectedApp!=="partner")return json({success:false,error:"This account is not authorized in the Partner app."},403,origin);
  const {data:flags,error:flagError}=await admin.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",["partner_app","partner_live_offers","partner_matching","partner_job_acceptance","partner_skills","partner_skill_documents"]);
  if(flagError)throw flagError;
  const enabled=Object.fromEntries((flags??[]).map((x:any)=>[x.feature_key,x.enabled]));
  if(["partner_app","partner_live_offers","partner_matching","partner_job_acceptance"].some(k=>enabled[k]!==true))return json({success:true,offers:[],message:"Founder Admin has paused Partner job offers."});
  const {data:profile,error:profileError}=await admin.from("partner_profiles").select("onboarding_status,availability_status").eq("user_id",user.id).maybeSingle();
  if(profileError)throw profileError;
  if(profile?.onboarding_status!=="verified"||profile?.availability_status!=="available")return json({success:true,offers:[],message:"Partner offers are available only while your verified profile is online."},200,origin);
  const {data:offers,error:offersError}=await admin.from("booking_partner_offers").select("id,booking_id,offered_at,expires_at").eq("partner_user_id",user.id).eq("offer_status","pending").gt("expires_at",new Date().toISOString()).order("offered_at",{ascending:false}).limit(20);
  if(offersError)throw offersError;
  if(!offers?.length)return json({success:true,offers:[],message:"No matching live requests right now."},200,origin);
  const ids=offers.map((x:any)=>x.booking_id);
  const {data:bookings,error:bookingsError}=await admin.from("bookings").select("id,service_category_id,service_area_id,task_description,required_skill_name,requested_date,requested_time,estimated_total,booking_status,partner_user_id").in("id",ids);
  if(bookingsError)throw bookingsError;
  const rows=bookings??[];
  const categoryIds=[...new Set(rows.map((x:any)=>x.service_category_id))],areaIds=[...new Set(rows.map((x:any)=>x.service_area_id))];
  const [cats,areas]=await Promise.all([
   admin.from("service_categories").select("id,name").in("id",categoryIds),
   admin.from("service_areas").select("id,name,city").in("id",areaIds)
  ]);
  if(cats.error)throw cats.error;if(areas.error)throw areas.error;
  const cm=new Map((cats.data??[]).map((x:any)=>[x.id,x.name]));
  const am=new Map((areas.data??[]).map((x:any)=>[x.id,x.name+", "+x.city]));
  const {data:approvedSkillRows,error:approvedSkillError}=await admin.from("partner_skill_documents").select("skill_name").eq("partner_user_id",user.id).eq("status","approved");
  if(approvedSkillError)throw approvedSkillError;
  const approvedSkills=new Set((approvedSkillRows??[]).map((x:any)=>normalizeSkill(x.skill_name)));
  const safeOffers=offers.map((o:any)=>{
   const b=rows.find((x:any)=>x.id===o.booking_id);
   if(!b||b.partner_user_id||!["requested","matching"].includes(b.booking_status))return null;
   if(b.required_skill_name&&(enabled.partner_skills!==true||enabled.partner_skill_documents!==true||!approvedSkills.has(normalizeSkill(b.required_skill_name))))return null;
   return {offer_id:o.id,service_name:cm.get(b.service_category_id)??"Task",service_area:am.get(b.service_area_id)??"Service area",task_description:b.task_description,required_skill_name:b.required_skill_name??null,requested_date:b.requested_date,requested_time:b.requested_time,estimated_total:b.estimated_total,offered_at:o.offered_at,expires_at:o.expires_at};
  }).filter(Boolean);
  return json({success:true,offers:safeOffers,message:safeOffers.length?"Matching requests ready.":"No active matching requests."},200,origin);
 }catch(error){console.error("[taskbuddy-partner-offers]",error);return json({success:false,error:error instanceof Error?error.message:"Could not load Partner offers."},500,origin);}
});
