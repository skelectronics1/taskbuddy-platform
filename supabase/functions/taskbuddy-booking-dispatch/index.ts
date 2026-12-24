import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const normalizeSkill = (value: unknown) => String(value ?? "").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: cors });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  if (!URL || !ANON || !SERVICE) return json({ success: false, error: "Booking dispatch backend is not configured." }, 503);
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ success: false, error: "Customer sign-in is required." }, 401);
  const userClient = createClient(URL, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const { data: authData, error: authError } = await userClient.auth.getUser();
    const user = authData.user;
    if (authError || !user) return json({ success: false, error: "Customer session is invalid." }, 401);
    const roles = Array.isArray(user.app_metadata?.taskbuddy_roles) ? user.app_metadata.taskbuddy_roles : [user.app_metadata?.taskbuddy_role].filter(Boolean);
    const isCustomer=roles.includes("customer"),isAdmin=roles.includes("admin");
    if(!isCustomer&&!isAdmin)return json({success:false,error:"Only an authorized Customer or Founder Admin can dispatch a booking."},403);
    const body=await req.json().catch(()=>({}));
    const bookingId=String(body.booking_id??"");
    if(!/^[0-9a-f-]{36}$/i.test(bookingId))return json({success:false,error:"A valid booking ID is required."},400);
    const {data:booking,error:bookingError}=await admin.from("bookings").select("id,customer_user_id,service_category_id,service_area_id,booking_status,partner_user_id,required_skill_name").eq("id",bookingId).maybeSingle();
    if(bookingError||!booking)return json({success:false,error:"Booking was not found."},404);
    if(!isAdmin&&booking.customer_user_id!==user.id)return json({success:false,error:"This booking does not belong to the signed-in Customer."},403);
    if(booking.partner_user_id||!["requested","matching"].includes(booking.booking_status))return json({success:false,error:"This booking is not available for Partner matching."},409);
    const {data:switches,error:switchError}=await admin.from("taskbuddy_feature_controls").select("feature_key,enabled").in("feature_key",["customer_app","partner_app","booking_requests","partner_matching","automatic_partner_dispatch","partner_live_offers","partner_job_acceptance","partner_skills","partner_skill_documents"]);
    if(switchError)throw switchError;
    const enabled=Object.fromEntries((switches??[]).map((x:any)=>[x.feature_key,x.enabled]));
    if(!enabled.customer_app||!enabled.partner_app||!enabled.booking_requests||!enabled.partner_matching||!enabled.partner_live_offers||!enabled.partner_job_acceptance)return json({success:true,matched_count:0,message:"Booking or Partner matching is paused by Founder Admin."});
    if(!isAdmin&&enabled.automatic_partner_dispatch!==true)return json({success:true,matched_count:0,message:"Booking saved. Automatic dispatch is paused; Founder/Admin will dispatch it."});
    const [globalControls,areaControl,serviceControl]=await Promise.all([
      admin.from("booking_control_settings").select("global_enabled").eq("id",1).maybeSingle(),
      admin.from("booking_area_controls").select("enabled").eq("area_id",booking.service_area_id).maybeSingle(),
      admin.from("booking_area_service_controls").select("enabled").eq("area_id",booking.service_area_id).eq("service_category_id",booking.service_category_id).maybeSingle()
    ]);
    for(const result of [globalControls,areaControl,serviceControl])if(result.error)throw result.error;
    if(!globalControls.data?.global_enabled||!areaControl.data?.enabled||!serviceControl.data?.enabled)return json({success:true,matched_count:0,message:"Founder Admin booking, area or service control is OFF. No Partner offers were sent."});
    const [category, area, categoryPartners, areaPartners] = await Promise.all([
      admin.from("service_categories").select("id,slug,activation_status").eq("id", booking.service_category_id).maybeSingle(),
      admin.from("service_areas").select("id,activation_status").eq("id", booking.service_area_id).maybeSingle(),
      admin.from("partner_service_categories").select("partner_user_id").eq("service_category_id", booking.service_category_id),
      admin.from("partner_service_areas").select("partner_user_id").eq("service_area_id", booking.service_area_id),
    ]);
    for (const result of [category, area, categoryPartners, areaPartners]) if (result.error) throw result.error;
    if (category.data?.activation_status !== "active" || area.data?.activation_status !== "active") return json({ success: true, matched_count: 0, message: "Booking saved. Service coverage is not active for matching." });
    const areaIds = new Set((areaPartners.data ?? []).map((x: any) => x.partner_user_id));
    let candidateIds = [...new Set((categoryPartners.data ?? []).map((x: any) => x.partner_user_id).filter((id: string) => areaIds.has(id)))];
    if (!candidateIds.length) return json({ success: true, matched_count: 0, message: "Booking saved. No Partner has selected this service and area yet." });
    const requiredSkill = normalizeSkill(booking.required_skill_name);
    if (requiredSkill && (enabled.partner_skills !== true || enabled.partner_skill_documents !== true)) {
      return json({ success: true, matched_count: 0, message: "Specialist skill matching is paused by Founder Admin." });
    }
    if (requiredSkill) {
      const { data: approvedSkills, error: skillError } = await admin.from("partner_skill_documents")
        .select("partner_user_id,skill_name").in("partner_user_id", candidateIds).eq("status", "approved");
      if (skillError) throw skillError;
      const approvedPartnerIds = new Set((approvedSkills ?? [])
        .filter((row: any) => normalizeSkill(row.skill_name) === requiredSkill)
        .map((row: any) => row.partner_user_id));
      candidateIds = candidateIds.filter((id: string) => approvedPartnerIds.has(id));
      if (!candidateIds.length) return json({ success: true, matched_count: 0, message: "Booking saved. No Partner has an Admin-approved document for the requested specialist skill." });
    }

    let query = admin.from("partner_profiles").select("user_id,vehicle_type,pet_care_opt_in").in("user_id", candidateIds).eq("onboarding_status", "verified").eq("availability_status", "available");
    if (category.data.slug === "pet-care") query = query.eq("pet_care_opt_in", true);
    if (category.data.slug === "pickup-drop") query = query.in("vehicle_type", ["cycle", "two_wheeler"]);
    if (category.data.slug === "driving") {
      const {data:licensed,error:licenseError}=await admin.from("partner_identity_verifications").select("partner_user_id").in("partner_user_id",candidateIds).eq("identity_type","driving_license").eq("status","verified");
      if(licenseError)throw licenseError;
      query=query.in("user_id",[...new Set((licensed??[]).map((x:any)=>x.partner_user_id))]);
    }
    const { data: eligible, error: eligibleError } = await query;
    if (eligibleError) throw eligibleError;
    if (!eligible?.length) return json({ success: true, matched_count: 0, message: "Booking saved. No verified, available Partner currently matches this request." });
    if(category.data.slug==="pickup-drop"){
      const twoWheelers=eligible.filter((p:any)=>p.vehicle_type==="two_wheeler").map((p:any)=>p.user_id);
      if(twoWheelers.length){
        const {data:rcVerified,error:rcError}=await admin.from("partner_identity_verifications").select("partner_user_id").in("partner_user_id",twoWheelers).eq("identity_type","vehicle_rc").eq("status","verified");
        if(rcError)throw rcError;
        const rcSet=new Set((rcVerified??[]).map((x:any)=>x.partner_user_id));
        for(let i=eligible.length-1;i>=0;i--)if(eligible[i].vehicle_type==="two_wheeler"&&!rcSet.has(eligible[i].user_id))eligible.splice(i,1);
      }
    }
    if(!eligible.length)return json({success:true,matched_count:0,message:"No Partner passed the vehicle/document eligibility checks."});

    const { data: trainingPasses, error: trainingError } = await admin.from("partner_training_completions")
      .select("partner_user_id")
      .in("partner_user_id", eligible.map((p: any) => p.user_id))
      .eq("is_current", true)
      .eq("status", "passed")
      .not("completed_at", "is", null)
      .not("quiz_passed_at", "is", null)
      .not("certificate_issued_at", "is", null)
      .is("revoked_at", null);
    if (trainingError) throw trainingError;
    const trainedIds = new Set((trainingPasses ?? []).map((row: any) => row.partner_user_id));
    const trainedEligible = eligible.filter((p: any) => trainedIds.has(p.user_id));
    if (!trainedEligible.length) return json({ success: true, matched_count: 0, message: "No eligible Partner has completed the current mandatory training, quiz and certificate." });

    const offers = trainedEligible.map((p: any) => ({ booking_id: booking.id, partner_user_id: p.user_id }));
    const { error: offerError } = await admin.from("booking_partner_offers").upsert(offers, { onConflict: "booking_id,partner_user_id", ignoreDuplicates: true });
    if (offerError) throw offerError;
    const { error: statusError } = await admin.from("bookings").update({ booking_status: "matching", updated_at: new Date().toISOString() }).eq("id", booking.id).is("partner_user_id", null);
    if (statusError) throw statusError;
    return json({ success: true, matched_count: trainedEligible.length, message: "Booking sent to matching trained, verified Partners." });
  } catch (error) {
    console.error("[taskbuddy-booking-dispatch]", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Partner matching failed." }, 500);
  }
});
