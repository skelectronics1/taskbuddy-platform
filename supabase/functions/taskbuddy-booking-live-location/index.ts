import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL=Deno.env.get("SUPABASE_URL")??"";
const ANON=Deno.env.get("SUPABASE_ANON_KEY")??Deno.env.get("SUPABASE_PUBLISHABLE_KEY")??"";
const SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
const active=(s:string)=>["assigned","partner_en_route","in_progress","awaiting_customer_approval"].includes(s);

Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="POST")return json({success:false,error:"Method not allowed."},405);
 if(!URL||!ANON||!SERVICE)return json({success:false,error:"Location service is not configured."},503);
 const auth=req.headers.get("Authorization")??"";
 if(!auth.startsWith("Bearer "))return json({success:false,error:"Sign in is required."},401);
 const userClient=createClient(URL,ANON,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
 const admin=createClient(URL,SERVICE,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const {data:{user},error:authError}=await userClient.auth.getUser();
  if(authError||!user)return json({success:false,error:"Session is invalid."},401);
  const roles=Array.isArray(user.app_metadata?.taskbuddy_roles)?user.app_metadata.taskbuddy_roles:[user.app_metadata?.taskbuddy_role].filter(Boolean);
  const role=String(user.app_metadata?.taskbuddy_role??"");
  if(!["customer","partner"].includes(role)||!roles.includes(role))return json({success:false,error:"Use the Customer or Partner app account."},403);
  const {data:mapFlags,error:mapFlagsError}=await admin.from("taskbuddy_feature_controls")
   .select("feature_key,enabled").in("feature_key",["maps_provider","live_location_tracking"]);
  if(mapFlagsError)return json({success:false,error:"Map feature permissions could not be verified."},503);
  const enabledFlags=Object.fromEntries((mapFlags||[]).map((x:any)=>[x.feature_key,x.enabled]));
  if(enabledFlags.maps_provider!==true||enabledFlags.live_location_tracking!==true)
   return json({success:false,error:"Live location sharing is currently disabled by TaskBuddy."},403);
  const body=await req.json().catch(()=>({}));
  const bookingId=String(body.booking_id??"");
  const action=String(body.action??"");
  if(!/^[0-9a-f-]{36}$/i.test(bookingId))return json({success:false,error:"A valid booking ID is required."},400);
  const {data:b,error:be}=await admin.from("bookings").select("id,customer_user_id,partner_user_id,booking_status").eq("id",bookingId).maybeSingle();
  if(be||!b)return json({success:false,error:"Booking not found."},404);
  const isCustomer=b.customer_user_id===user.id&&role==="customer";
  const isPartner=b.partner_user_id===user.id&&role==="partner";
  if(!isCustomer&&!isPartner)return json({success:false,error:"Only the booking Customer and currently assigned Partner can access location."},403);
  if(!active(b.booking_status)){
   if(action==="status"){
    const {data:inactiveSession,error:inactiveSessionError}=await admin.from("booking_location_sessions")
     .select("ended_at").eq("booking_id",bookingId).maybeSingle();
    if(inactiveSessionError)throw inactiveSessionError;
    if(inactiveSession&&!inactiveSession.ended_at){
     const endReason=b.booking_status==="completed"?"completed":b.booking_status==="cancelled"?"cancelled":"booking_inactive";
     const now=new Date().toISOString();
     const {error:endError}=await admin.from("booking_location_sessions")
      .update({ended_at:now,end_reason:endReason,updated_at:now}).eq("booking_id",bookingId).is("ended_at",null);
     if(endError)throw endError;
    }
    const {error:deleteError}=await admin.from("booking_live_locations").delete().eq("booking_id",bookingId);
    if(deleteError)throw deleteError;
    return json({success:true,tracking_active:false,ended:true,consent:{customer:false,partner:false}});
   }
   return json({success:false,error:"Location sharing is available only during an active booking."},409);
  }

  if(action==="consent"){
   const now=new Date().toISOString();
   const field=isCustomer?"customer_consented_at":"partner_consented_at";
   const {data:existing,error:existingError}=await admin.from("booking_location_sessions").select("*").eq("booking_id",bookingId).maybeSingle();
   if(existingError)throw existingError;
   if(existing?.ended_at&&existing.end_reason!=="participant_stopped")return json({success:false,error:"Location sharing has already ended for this booking."},409);
   const values:any=existing?.ended_at?{
    booking_id:bookingId,customer_consented_at:null,partner_consented_at:null,started_at:null,
    ended_at:null,end_reason:null,updated_at:now
   }:{booking_id:bookingId,updated_at:now};
   values[field]=now;
   const other=existing&&!existing.ended_at?(isCustomer?existing.partner_consented_at:existing.customer_consented_at):null;
   if(other)values.started_at=existing?.started_at??now;
   const {data:s,error}=await admin.from("booking_location_sessions").upsert(values,{onConflict:"booking_id"}).select("*").single();
   if(error)throw error;
   return json({success:true,tracking_active:!!(s.customer_consented_at&&s.partner_consented_at&&s.started_at&&!s.ended_at),own_consent:!!s[field],consent:{customer:!!s.customer_consented_at,partner:!!s.partner_consented_at}});
  }
  if(action==="withdraw"){
   const {data:pending,error:pendingError}=await admin.from("booking_location_sessions").select("started_at,ended_at").eq("booking_id",bookingId).maybeSingle();
   if(pendingError)throw pendingError;
   if(!pending||pending.ended_at)return json({success:true,withdrawn:true,tracking_active:false});
   if(pending.started_at)return json({success:false,error:"Live sharing is active. Use Stop live sharing to end this booking's session."},409);
   const {error}=await admin.from("booking_location_sessions").update({
    customer_consented_at:null,partner_consented_at:null,started_at:null,updated_at:new Date().toISOString()
   }).eq("booking_id",bookingId).is("ended_at",null).is("started_at",null);
   if(error)throw error;
   return json({success:true,withdrawn:true,tracking_active:false,consent:{customer:false,partner:false}});
  }
  const {data:s,error:se}=await admin.from("booking_location_sessions").select("*").eq("booking_id",bookingId).maybeSingle();
  if(se)throw se;
  if(action==="status")return json({success:true,tracking_active:!!(s?.customer_consented_at&&s?.partner_consented_at&&s?.started_at&&!s?.ended_at),ended:!!s?.ended_at,own_consent:isCustomer?!!s?.customer_consented_at:!!s?.partner_consented_at,consent:{customer:!!s?.customer_consented_at,partner:!!s?.partner_consented_at}});
  if(action==="stop"){
   if(s&&!s.ended_at){
    const now=new Date().toISOString();
    const {error}=await admin.from("booking_location_sessions").update({ended_at:now,end_reason:"participant_stopped",updated_at:now}).eq("booking_id",bookingId).is("ended_at",null);
    if(error)throw error;
   }
   await admin.from("booking_live_locations").delete().eq("booking_id",bookingId);
   return json({success:true,tracking_active:false});
  }
  if(!s||s.ended_at)return json({success:false,error:"Location sharing is not active."},409);
  if(!s.customer_consented_at||!s.partner_consented_at||!s.started_at)return json({success:false,error:"Both Customer and Partner must consent before tracking starts."},409);
  if(action==="update"){
   const latitude=Number(body.latitude),longitude=Number(body.longitude),accuracy=body.accuracy_m==null?null:Number(body.accuracy_m);
   if(!Number.isFinite(latitude)||latitude < -90||latitude>90||!Number.isFinite(longitude)||longitude < -180||longitude>180|| (accuracy!==null&&(!Number.isFinite(accuracy)||accuracy<0||accuracy>10000)))return json({success:false,error:"Valid GPS coordinates are required."},400);
   const cutoff=new Date(Date.now()-5000).toISOString();
   const {data:prior,error:priorError}=await admin.from("booking_live_locations").select("recorded_at").eq("booking_id",bookingId).eq("user_id",user.id).maybeSingle();
   if(priorError)throw priorError;
   if(prior?.recorded_at&&new Date(prior.recorded_at).getTime()>Date.now()-5000)return json({success:false,error:"Location update is too frequent. Wait a few seconds."},429);
   const {error}=await admin.from("booking_live_locations").upsert({booking_id:bookingId,user_id:user.id,participant_role:role,latitude,longitude,accuracy_m:accuracy,recorded_at:new Date().toISOString()},{onConflict:"booking_id,user_id"});
   if(error)throw error;
   return json({success:true,recorded:true});
  }
  if(action==="read"){
   const staleBefore=new Date(Date.now()-5*60*1000).toISOString();
   await admin.from("booking_live_locations").delete().eq("booking_id",bookingId).lt("recorded_at",staleBefore);
   const {data:rows,error}=await admin.from("booking_live_locations").select("participant_role,latitude,longitude,accuracy_m,recorded_at").eq("booking_id",bookingId).gte("recorded_at",staleBefore);
   if(error)throw error;
   return json({success:true,tracking_active:true,locations:rows??[]});
  }
  return json({success:false,error:"Unsupported location action."},400);
 }catch(e){console.error("[taskbuddy-booking-live-location]",e);return json({success:false,error:e instanceof Error?e.message:"Location operation failed."},500);}
});
