import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const cats=new Set(["customer","partner","booking","payment","refund","kyc","safety","technical","operations"]);
const levels=new Set(["critical","high","medium","low"]);
const headers={"Content-Type":"application/json","Cache-Control":"no-store"};
function out(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers});}
function equal(a:string,b:string){const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);if(x.length!==y.length)return false;let d=0;for(let i=0;i<x.length;i++)d|=x[i]^y[i];return d===0;}
Deno.serve(async req=>{
 if(req.method!=="POST")return out({error:"Method not allowed"},405);
 const expected=Deno.env.get("TASKBUDDY_INTERNAL_EVENT_SECRET")??"";
 const supplied=req.headers.get("x-taskbuddy-event-secret")??"";
 if(expected.length<32||!equal(expected,supplied))return out({error:"Unauthorized"},401);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),admin=Deno.env.get("TASKBUDDY_ADMIN_USER_ID");
 if(!url||!key||!admin)return out({error:"Server configuration incomplete"},503);
 try{
  const b=await req.json(),category=String(b.category??""),severity=String(b.severity??"");
  const title=typeof b.title==="string"?b.title.trim():"",summary=typeof b.summary==="string"?b.summary.trim():"";
  if(!cats.has(category)||!levels.has(severity))return out({error:"Invalid category or severity"},400);
  if(!title||title.length>140||!summary||summary.length>1800)return out({error:"Invalid title or summary"},400);
  const evidence=b.evidence&&typeof b.evidence==="object"&&!Array.isArray(b.evidence)?b.evidence:{};
  if(JSON.stringify(evidence).length>6000)return out({error:"Evidence too large"},413);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.from("saarthi_alerts").insert({admin_user_id:admin,category,severity,title,summary,evidence}).select("id,category,severity,title,summary,status,created_at").single();
  if(error){console.error("Alert insert failed",error.message);return out({error:"Could not record alert"},500);}
  return out({alert:data,delivery:"in_app_recorded",push:"not_configured"});
 }catch(e){console.error("Alert ingest failed",e instanceof Error?e.message:"unknown");return out({error:"Invalid alert request"},400);}
});
