import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const URL=Deno.env.get("SUPABASE_URL")??"";
const ANON=Deno.env.get("SUPABASE_ANON_KEY")??Deno.env.get("SUPABASE_PUBLISHABLE_KEY")??"";
const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
const digest=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,"0")).join("");
const equal=(a:string,b:string)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;};
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="POST")return json({success:false,error:"Method not allowed."},405);
 if(!URL||!ANON||!SERVICE)return json({success:false,error:"Completion service is not configured."},503);
 const authorization=req.headers.get("Authorization")??"";
 if(!authorization.startsWith("Bearer "))return json({success:false,error:"Sign in is required."},401);
 const userClient=createClient(URL,ANON,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const admin=createClient(URL,SERVICE,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const {data:auth,error:authError}=await userClient.auth.getUser();
  const user=auth.user;if(authError||!user)return json({success:false,error:"Session is invalid."},401);
  const roles=Array.isArray(user.app_metadata?.taskbuddy_roles)?user.app_metadata.taskbuddy_roles:[user.app_metadata?.taskbuddy_role].filter(Boolean);
  if(!roles.includes("customer")&&!roles.includes("partner"))return json({success:false,error:"This account is not authorized for TaskBuddy completion verification."},403);
  let role: "customer" | "partner" | null = null;
  const body=await req.json().catch(()=>({}));
  const bookingId=String(body.booking_id??"");
  if(!/^[0-9a-f-]{36}$/i.test(bookingId))return json({success:false,error:"A valid booking ID is required."},400);
  const {data:booking,error:bookingError}=await admin.from("bookings").select("id,customer_user_id,partner_user_id,booking_status").eq("id",bookingId).maybeSingle();
  if(bookingError||!booking)return json({success:false,error:"Booking not found."},404);
  if(booking.booking_status!=="awaiting_customer_approval"||!booking.partner_user_id)return json({success:false,error:"Booking is not awaiting Customer completion approval."},409);
  if(booking.customer_user_id===user.id && roles.includes("customer")) role="customer";
  else if(booking.partner_user_id===user.id && roles.includes("partner")) role="partner";
  else return json({success:false,error:"This account is not a participant in this booking."},403);
  const requiredFlags=role==="partner"?["booking_completion_otp","partner_app","partner_completion_verification"]:["booking_completion_otp","customer_app"];
  const {data:flags,error:flagsError}=await admin.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",requiredFlags);
  if(flagsError)throw flagsError;
  const enabledFlags=Object.fromEntries((flags??[]).map((x:any)=>[x.feature_key,x.enabled]));
  if(requiredFlags.some(key=>enabledFlags[key]!==true))return json({success:false,error:"Customer completion verification is currently disabled by Founder Admin."},503);
  if(role==="customer"){
   if(booking.customer_user_id!==user.id)return json({success:false,error:"This booking does not belong to your Customer account."},403);
   const {data:recent,error:recentError}=await admin.from("booking_completion_challenges").select("id,created_at",{count:"exact"}).eq("customer_user_id",user.id).gt("created_at",new Date(Date.now()-60*60*1000).toISOString()).order("created_at",{ascending:false}).limit(6);
   if(recentError)throw recentError;
   if((recent?.length??0)>=5)return json({success:false,error:"Completion OTP limit reached. Try again after one hour."},429);
   if(recent?.[0]&&Date.now()-new Date(recent[0].created_at).getTime()<30_000)return json({success:false,error:"Please wait 30 seconds before requesting another completion code."},429);
   const {error:expireError}=await admin.from("booking_completion_challenges").update({consumed_at:new Date().toISOString()}).eq("booking_id",bookingId).is("consumed_at",null);
   if(expireError)throw expireError;
   const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0");
   const {error:insertError}=await admin.from("booking_completion_challenges").insert({booking_id:bookingId,customer_user_id:user.id,partner_user_id:booking.partner_user_id,code_hash:await digest(bookingId+":"+code),expires_at:new Date(Date.now()+10*60*1000).toISOString()});
   if(insertError)throw insertError;
   const {error:eventError}=await admin.from("booking_events").insert({booking_id:bookingId,actor_user_id:user.id,actor_role:"customer",event_type:"completion_otp_generated",details:{expires_in_seconds:600}});
   if(eventError)throw eventError;
   return json({success:true,code,expires_in_seconds:600,message:"Share this one-time code with your Partner only after you have checked the completed work."});
  }
  if(booking.partner_user_id!==user.id)return json({success:false,error:"Only the assigned Partner can verify completion."},403);
  const code=String(body.code??"").trim();
  if(!/^\d{6}$/.test(code))return json({success:false,error:"Enter the 6-digit Customer completion code."},400);
  const {data:challenge,error:challengeError}=await admin.from("booking_completion_challenges").select("id,code_hash,attempts,expires_at,customer_user_id,partner_user_id").eq("booking_id",bookingId).eq("partner_user_id",user.id).is("consumed_at",null).gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(challengeError)throw challengeError;
  if(!challenge)return json({success:false,error:"No active completion code. Ask the Customer to generate a new code."},404);
  if(challenge.attempts>=5)return json({success:false,error:"Too many incorrect attempts. Ask the Customer to generate a new code."},429);
  if(!equal(challenge.code_hash,await digest(bookingId+":"+code))){
   const next=challenge.attempts+1;
   const {error:updateError}=await admin.from("booking_completion_challenges").update({attempts:next,...(next>=5?{consumed_at:new Date().toISOString()}:{})}).eq("id",challenge.id).eq("attempts",challenge.attempts);
   if(updateError)throw updateError;
   return json({success:false,error:"Completion code is incorrect. "+Math.max(0,5-next)+" attempts remaining."},400);
  }
  const {data:updated,error:updateBookingError}=await admin.from("bookings").update({booking_status:"completed",updated_at:new Date().toISOString()}).eq("id",bookingId).eq("partner_user_id",user.id).eq("booking_status","awaiting_customer_approval").select("id").maybeSingle();
  if(updateBookingError)throw updateBookingError;
  if(!updated)return json({success:false,error:"Booking status changed. Refresh the booking before retrying."},409);
  await admin.from("booking_completion_challenges").update({consumed_at:new Date().toISOString()}).eq("id",challenge.id);
  await admin.from("booking_events").insert({booking_id:bookingId,actor_user_id:user.id,actor_role:"partner",event_type:"completion_otp_verified",details:{verification:"success"}});
  return json({success:true,message:"Customer completion code verified. Booking marked completed."});
 }catch(error){console.error("[taskbuddy-booking-completion]",error);return json({success:false,error:error instanceof Error?error.message:"Completion verification failed."},500);}
});
