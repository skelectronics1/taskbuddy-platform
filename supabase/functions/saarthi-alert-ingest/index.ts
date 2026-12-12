import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const cats=new Set(["customer","partner","booking","payment","refund","kyc","safety","technical","operations"]);
const levels=new Set(["critical","high","medium","low"]);
const headers={"Content-Type":"application/json","Cache-Control":"no-store"};
function out(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers});}
function equal(a:string,b:string){const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);if(x.length!==y.length)return false;let d=0;for(let i=0;i<x.length;i++)d|=x[i]^y[i];return d===0;}
async function consumeRateLimit(db: ReturnType<typeof createClient>, scope: string, key: string, limit: number, windowSeconds: number) {
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key));
 const keyHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 const {data,error}=await db.rpc("consume_taskbuddy_rate_limit",{p_scope:scope,p_key_hash:keyHash,p_limit:limit,p_window_seconds:windowSeconds});
 if(error){console.error("Rate-limit check failed",error.message);throw new Error("Rate-limit protection is temporarily unavailable");}
 return data===true;
}
Deno.serve(async req=>{
 if(req.method!=="POST")return out({error:"Method not allowed"},405);
 const expected=Deno.env.get("TASKBUDDY_INTERNAL_EVENT_SECRET")??"";
 const supplied=req.headers.get("x-taskbuddy-event-secret")??"";
 if(expected.length<32||!equal(expected,supplied))return out({error:"Unauthorized"},401);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),admin=Deno.env.get("TASKBUDDY_ADMIN_USER_ID");
 if(!url||!key||!admin)return out({error:"Server configuration incomplete"},503);
 try{
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  if(!await consumeRateLimit(db,"saarthi-alert-ingest-global","global",60,60))return out({error:"Request limit reached. Try again later."},429);
  const declared=Number(req.headers.get("content-length")??"0");
  if(Number.isFinite(declared)&&declared>16384)return out({error:"Request too large (maximum 16 KB)."},413);
  const raw=await req.text();
  if(new TextEncoder().encode(raw).byteLength>16384)return out({error:"Request too large (maximum 16 KB)."},413);
  let b:any;try{b=JSON.parse(raw);}catch{return out({error:"Invalid JSON request"},400);}
  const category=String(b.category??""),severity=String(b.severity??"");
  const title=typeof b.title==="string"?b.title.trim():"",summary=typeof b.summary==="string"?b.summary.trim():"";
  if(!cats.has(category)||!levels.has(severity))return out({error:"Invalid category or severity"},400);
  if(!title||title.length>140||!summary||summary.length>1800)return out({error:"Invalid title or summary"},400);
  const evidence=b.evidence&&typeof b.evidence==="object"&&!Array.isArray(b.evidence)?b.evidence:{};
  if(JSON.stringify(evidence).length>6000)return out({error:"Evidence too large"},413);
  const {data,error}=await db.from("saarthi_alerts").insert({admin_user_id:admin,category,severity,title,summary,evidence}).select("id,category,severity,title,summary,status,created_at").single();
  if(error){console.error("Alert insert failed",error.message);return out({error:"Could not record alert"},500);}
  return out({alert:data,delivery:"in_app_recorded",push:"not_configured"});
 }catch(e){console.error("Alert ingest failed",e instanceof Error?e.message:"unknown");return out({error:"Invalid alert request"},400);}
});
