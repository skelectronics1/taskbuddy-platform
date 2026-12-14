import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const types=new Set(["aadhaar_address","pan","driving_licence","bank_account","marksheet","skill_certificate","other"]);
const keys=["name","date_of_birth","document_expiry","license_class","vehicle_class","issuer_name"];
const norm=(v:unknown)=>String(v??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
function out(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});}
function equal(a:string,b:string){const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);if(x.length!==y.length)return false;let d=0;for(let i=0;i<x.length;i++)d|=x[i]^y[i];return d===0;}
async function consumeRateLimit(db: any, scope: string, key: string, limit: number, windowSeconds: number) {
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key));
 const keyHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 const {data,error}=await db.rpc("consume_taskbuddy_rate_limit",{p_scope:scope,p_key_hash:keyHash,p_limit:limit,p_window_seconds:windowSeconds});
 if(error){console.error("Rate-limit check failed",error.message);throw new Error("Rate-limit protection is temporarily unavailable");}
 return data===true;
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:{"Access-Control-Allow-Headers":"content-type,x-taskbuddy-kyc-secret","Access-Control-Allow-Methods":"POST,OPTIONS"}});
 if(req.method!=="POST")return out({error:"Method not allowed"},405);
 const expected=Deno.env.get("TASKBUDDY_KYC_INGEST_SECRET")??"",supplied=req.headers.get("x-taskbuddy-kyc-secret")??"";
 if(expected.length<32||!equal(expected,supplied))return out({error:"Unauthorized"},401);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return out({error:"Server configuration incomplete"},503);
 try{
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  if(!await consumeRateLimit(db,"partner-kyc-review-global","global",20,60))return out({error:"Request limit reached. Try again later."},429);
  const declared=Number(req.headers.get("content-length")??"0");
  if(Number.isFinite(declared)&&declared>98304)return out({error:"Request too large (maximum 96 KB)."},413);
  const raw=await req.text();
  if(new TextEncoder().encode(raw).byteLength>98304)return out({error:"Request too large (maximum 96 KB)."},413);
  let b:any;try{b=JSON.parse(raw);}catch{return out({error:"Invalid JSON request"},400);}
  const partner=String(b.partner_user_id??""),docs=Array.isArray(b.documents)?b.documents:[];
  if(!/^[0-9a-f-]{36}$/i.test(partner)||docs.length<1||docs.length>8)return out({error:"Invalid partner or documents"},400);
  const clean: Array<{type:string;fields:Record<string,string>;issuer:{checked:boolean;verified:boolean;method:string;checked_at?:string|null}}> = docs.map((d:any)=>{
   const type=String(d?.document_type??"");if(!types.has(type))throw new Error("Unsupported document type");
   const fields:Record<string,string>={};
   for(const k of keys){const v=d?.extracted_fields?.[k];if(typeof v==="string"&&v.trim()&&v.length<=120)fields[k]=v.trim();}
   const raw=d?.issuer_verification;
   const issuer=raw&&typeof raw==="object"?{checked:raw.checked===true,verified:raw.verified===true,method:["digilocker","issuer_api","digital_signature"].includes(raw.method)?raw.method:"not_checked",checked_at:typeof raw.checked_at==="string"?raw.checked_at.slice(0,40):null}:{checked:false,verified:false,method:"not_checked"};
   return {type,fields,issuer};
  });
  const names=clean.map((d)=>norm(d.fields.name)).filter(Boolean),dobs=clean.map((d)=>d.fields.date_of_birth).filter(Boolean);
  const nameMismatch=new Set(names).size>1,dobMismatch=new Set(dobs).size>1,now=Date.now();
  const results=[];
  for(const d of clean){
   const flags:string[]=[];
   if(nameMismatch&&d.fields.name)flags.push("cross_document_name_mismatch");
   if(dobMismatch&&d.fields.date_of_birth)flags.push("cross_document_dob_mismatch");
   if(d.fields.document_expiry){const expiry=Date.parse(d.fields.document_expiry);if(Number.isNaN(expiry))flags.push("expiry_date_unreadable");else if(expiry<now)flags.push("document_expired");}
   if(!d.issuer.verified)flags.push("issuer_authenticity_not_confirmed");
   const status=flags.length>0?"manual_review":"ai_reviewed";
   const {data,error}=await db.from("partner_kyc_review_cases").insert({partner_user_id:partner,document_type:d.type,review_status:status,extracted_fields:d.fields,mismatch_flags:flags,tamper_flags:[],issuer_verification:d.issuer}).select("id,document_type,review_status,mismatch_flags,issuer_verification,created_at").single();
   if(error)throw new Error("Could not save KYC review case");results.push(data);
  }
  return out({cases:results,summary:{documents_received:results.length,manual_review_required:results.some((r:any)=>r.review_status==="manual_review"),final_decision:"human_admin_review_required",authenticity_note:"QR or OCR alone does not prove authenticity."}});
 }catch(e){console.error("KYC review failed",e instanceof Error?e.message:"unknown");return out({error:e instanceof Error?e.message:"Invalid KYC request"},400);}
});
