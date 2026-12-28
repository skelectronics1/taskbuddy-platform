import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const url = Deno.env.get("SUPABASE_URL") ?? "";
const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const origins = new Set(["https://taskbuddy-partner.pages.dev","https://taskbuddy-founder-private.pages.dev","capacitor://localhost","http://localhost"]);
const reply = (body: unknown, status: number, origin: string | null) => {
  const h = new Headers({"content-type":"application/json","cache-control":"no-store","vary":"Origin"});
  if (origin && origins.has(origin)) h.set("access-control-allow-origin",origin);
  return new Response(JSON.stringify(body),{status,headers:h});
};
Deno.serve(async (req: Request) => {
  const origin=req.headers.get("Origin");
  if(req.method==="OPTIONS"){
    const h=new Headers({"access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"authorization, apikey, content-type, x-client-info","access-control-max-age":"86400","vary":"Origin"});
    if(origin && origins.has(origin)) h.set("access-control-allow-origin",origin);
    return new Response(null,{status:204,headers:h});
  }
  if(req.method!=="POST") return reply({error:"Method not allowed"},405,origin);
  if(origin && !origins.has(origin)) return reply({error:"Origin not allowed"},403,null);
  if(!url||!anon||!service) return reply({error:"Controller is not configured"},503,origin);
  const bearer=req.headers.get("Authorization")??"";
  const token=bearer.replace(/^Bearer\\s+/i,"");
  if(!token) return reply({error:"Sign in required"},401,origin);
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:authData,error:authError}=await auth.auth.getUser(token);
  const user=authData?.user;
  if(authError||!user) return reply({error:"Invalid session"},401,origin);
  const meta=user.app_metadata??{};
  const roles=Array.isArray(meta.taskbuddy_roles)?meta.taskbuddy_roles:[meta.taskbuddy_role];
  if(!roles.includes("admin")) return reply({error:"Admin role required"},403,origin);
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  try {
    const permission=await db.rpc("taskbuddy_admin_has_permission",{required_permission:"kyc.read"});
    if(permission.error||permission.data!==true) return reply({error:"KYC read permission required"},403,origin);
    const body=await req.json();
    const enrollmentId=String(body.enrollment_id??"");
    const kind=String(body.report_kind??"partner_kyc");
    if(!enrollmentId || !["partner_kyc","partner_skills"].includes(kind)) return reply({error:"Valid enrollment_id and report_kind are required"},400,origin);
    const {data:enrollment,error:eErr}=await db.from("partner_kyc_enrollments").select("id,partner_user_id,enrollment_version,workflow_stage,status,legal_name,gender,date_of_birth,residential_address,verification_provider,provider_reference,face_liveness_status,face_match_status,face_attempts,submitted_at,reviewed_at,approved_at,updated_at").eq("id",enrollmentId).maybeSingle();
    if(eErr) throw eErr;
    if(!enrollment) return reply({error:"Enrollment not found"},404,origin);
    const [{data:documents,error:dErr},{data:events,error:pErr},{data:duplicates,error:xErr},{data:skills,error:sErr},{data:grants,error:gErr},{data:modules,error:mErr}] = await Promise.all([
      db.from("partner_kyc_review_cases").select("id,document_type,document_side,review_status,ocr_validation_status,qr_validation_status,source_provider,source_verification_status,masked_identifier,field_confidence,extracted_fields,face_comparison_status,face_comparison_confidence,retention_status,created_at,updated_at").eq("enrollment_id",enrollmentId).order("created_at"),
      db.from("partner_kyc_provider_events").select("id,provider_key,document_type,event_type,status,response_digest,metadata,occurred_at").eq("enrollment_id",enrollmentId).order("occurred_at"),
      db.from("partner_kyc_duplicate_checks").select("id,document_type,result,match_scope,evidence_digest,checked_at,review_decision,reviewed_at").eq("enrollment_id",enrollmentId).order("checked_at"),
      db.from("partner_skill_documents").select("id,skill_name,document_type,status,capture_method,source_provider,extracted_fields,qr_validation_status,source_verification_status,retention_status,created_at,updated_at").eq("partner_user_id",enrollment.partner_user_id).order("created_at"),
      db.from("partner_approved_skill_grants").select("id,service_category_id,approved_skill_name,grant_status,granted_by,grant_reason,granted_at,valid_until,updated_at").eq("partner_user_id",enrollment.partner_user_id).order("granted_at"),
      db.from("saarthi_kyc_module_controls").select("module_key,display_name,enabled,provider_key,updated_at").order("module_key")
    ]);
    if(dErr||pErr||xErr||sErr||gErr||mErr) throw dErr??pErr??xErr??sErr??gErr??mErr;
    const selectedSkills=kind==="partner_skills"?skills??[]:[];
    const unresolved:string[]=[];
    if(kind==="partner_kyc"){
      if(!documents?.length) unresolved.push("identity_documents_missing");
      for(const d of documents??[]){
        if(d.ocr_validation_status==="not_checked") unresolved.push("ocr_not_checked:"+d.document_type+":"+d.document_side);
        if(["not_checked","unavailable","invalid","mismatch"].includes(d.qr_validation_status)) unresolved.push("qr_not_verified:"+d.document_type+":"+d.document_side);
        if(["not_checked","unavailable","mismatch"].includes(d.source_verification_status)) unresolved.push("source_not_verified:"+d.document_type+":"+d.document_side);
        if(d.review_status!=="verified") unresolved.push("document_review_pending:"+d.document_type+":"+d.document_side);
      }
      if(!["passed","manual_review","manual_verified"].includes(enrollment.face_liveness_status)) unresolved.push("face_liveness_pending_or_failed");
      if(!["matched","manual_review"].includes(enrollment.face_match_status)) unresolved.push("face_match_pending_or_mismatch");
    } else {
      if(!selectedSkills.length) unresolved.push("skill_documents_missing");
      for(const d of selectedSkills){
        if(d.status!=="approved" && d.status!=="verified") unresolved.push("skill_admin_review_pending:"+d.id);
        if(d.qr_validation_status==="not_checked") unresolved.push("skill_qr_not_checked:"+d.id);
        if(d.source_verification_status==="not_checked") unresolved.push("skill_source_not_checked:"+d.id);
      }
    }
    const duplicateBlocked=(duplicates??[]).some((d:any)=>d.result==="exact_duplicate" && d.review_decision!=="false_positive" && d.review_decision!=="allow_with_reason");
    if(duplicateBlocked) unresolved.push("duplicate_screening_requires_admin_review");
    const providerUnavailable=(events??[]).some((e:any)=>e.status==="failed" || e.status==="expired");
    if(providerUnavailable) unresolved.push("provider_event_failed_or_expired");
    const status=duplicateBlocked||unresolved.some(x=>x.includes("mismatch")||x.includes("duplicate")||x.includes("failed"))?"manual_review":providerUnavailable?"provider_unavailable":unresolved.length?"incomplete":"ready_for_admin";
    const facts={enrollment:{id:enrollment.id,partner_user_id:enrollment.partner_user_id,version:enrollment.enrollment_version,stage:enrollment.workflow_stage,status:enrollment.status,legal_name:enrollment.legal_name,gender:enrollment.gender,date_of_birth:enrollment.date_of_birth,residential_address:enrollment.residential_address,face_liveness_status:enrollment.face_liveness_status,face_match_status:enrollment.face_match_status,face_attempts:enrollment.face_attempts},documents:kind==="partner_kyc"?documents:[],skills:selectedSkills,admin_granted_skills:grants,provider_events:events,duplicate_checks:duplicates,modules,verification_claims:"Only recorded provider/admin statuses are facts. not_checked and manual_review are not verified."};
    const {data:prior}=await db.from("saarthi_kyc_reports").select("report_version").eq("enrollment_id",enrollmentId).eq("report_kind",kind).order("report_version",{ascending:false}).limit(1).maybeSingle();
    const version=Number(prior?.report_version??0)+1;
    const summary=unresolved.length? "Review required. The report contains unresolved verification items; no automated approval is permitted.": "Required recorded checks are complete. Authorized Admin must still make the final decision.";
    const {data:report,error:rErr}=await db.from("saarthi_kyc_reports").insert({partner_user_id:enrollment.partner_user_id,enrollment_id:enrollmentId,report_kind:kind,report_version:version,report_status:status,facts,saarthis_summary:summary,unresolved_items:unresolved}).select("id,report_kind,report_version,report_status,generated_at,unresolved_items,saarthis_summary").single();
    if(rErr) throw rErr;
    await db.from("saarthi_kyc_control_audit").insert({actor_user_id:user.id,module_key:"controller",action:"report_generated",before_state:{},after_state:{report_id:report.id,report_kind:kind,report_status:status,report_version:version},reason:"Authorized Admin generated consolidated verification report."});
    return reply({success:true,report,facts},200,origin);
  } catch(error) {
    console.error("saarthi-kyc-controller",String((error as Error)?.message??error));
    return reply({error:"Unable to generate the consolidated KYC report"},500,origin);
  }
});
