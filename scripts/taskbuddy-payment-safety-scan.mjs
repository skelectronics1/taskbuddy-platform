#!/usr/bin/env node
/** Read-only TaskBuddy payment safety static scanner; no gateway calls or data writes. */
import fs from "node:fs";
import path from "node:path";
const root=process.cwd();let errors=0,warnings=0;
const pass=m=>console.log("[PASS] "+m),fail=m=>{errors++;console.error("[FAIL] "+m);},warn=m=>{warnings++;console.warn("[WARN] "+m);};
const read=p=>fs.existsSync(path.join(root,p))?fs.readFileSync(path.join(root,p),"utf8"):null;
const file="supabase/functions/taskbuddy-cashfree-payments/index.ts";
const fn=read(file);
if(!fn){fail("PAYMENT_FUNCTION_MISSING: "+file);}
else{
 const checks=[
 ["PAYMENT_CUSTOMER_AUTH","authenticate(req)","Customer session authentication"],
 ["PAYMENT_ROLE_BINDING",'roles.includes("customer")',"Customer role binding"],
 ["PAYMENT_FEATURE_KILL_SWITCH","feature_key=eq.cashfree_payments","Founder-controlled payment switch"],
 ["PAYMENT_BOOKING_OWNERSHIP","customer_user_id=eq.","Booking ownership check"],
 ["PAYMENT_QUOTE_APPROVAL","quote_approved_at","Approved quote gate"],
 ["PAYMENT_BALANCE_AFTER_COMPLETION",'booking.booking_status !== "completed"',"Balance payment completion gate"],
 ["PAYMENT_WEBHOOK_SIGNATURE","verifyWebhook(raw, signature, timestamp)","Webhook signature verification"],
 ["PAYMENT_AMOUNT_RECONCILIATION","payment_amount","Provider amount reconciliation"],
 ["PAYMENT_ORDER_ID_RANDOM","crypto.randomUUID()","Unpredictable order identifier"],
 ["PAYMENT_SERVER_SECRET","CASHFREE_CLIENT_SECRET","Server-side provider secret"],
 ["PAYMENT_PROVIDER_SANDBOX","https://sandbox.cashfree.com/pg","Sandbox endpoint"]
 ];
 for(const [id,needle,label] of checks)fn.includes(needle)?pass(id+": "+label):fail(id+": missing expected control ("+label+")");
 if(/CASHFREE_CLIENT_SECRET\s*=\s*["'][^"']+["']/.test(fn))fail("PAYMENT_SECRET_LITERAL: hard-coded provider secret");
 if(/SUPABASE_SERVICE_ROLE_KEY\s*=\s*["'][^"']+["']/.test(fn))fail("PAYMENT_SERVICE_KEY_LITERAL: hard-coded service-role key");
 if(!/crypto\.subtle\.sign/.test(fn))fail("PAYMENT_HMAC_CRYPTO: webhook HMAC primitive missing");
 if(!/Math\.abs\(Number\(successCandidate\.payment_amount\)/.test(fn))warn("PAYMENT_AMOUNT_CHECK_REVIEW: explicit amount comparison pattern changed; manual review required");
}
const cfg=read("supabase/config.toml")||"";
if(fn&&!cfg.includes("[functions.taskbuddy-cashfree-payments]"))warn("PAYMENT_FUNCTION_CONFIG_MISSING: no explicit config.toml section; reconcile deployed JWT setting and webhook design");
for(const dir of ["apps/customer","apps/partner","apps/founder"]){
 if(!fs.existsSync(path.join(root,dir)))continue;
 function walk(d){for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){const p=path.posix.join(d,e.name);if(e.isDirectory()){if(!["node_modules","www","android","dist","build"].includes(e.name))walk(p);}else if(/\.(?:js|ts|tsx|html)$/.test(e.name)){const s=read(p)||"";if(/CASHFREE_CLIENT_SECRET|SUPABASE_SERVICE_ROLE_KEY/.test(s))fail("PAYMENT_SECRET_IN_CLIENT: privileged secret reference in "+p);}}}
 walk(dir);
}
if(errors){console.error("\nTaskBuddy Payment Safety Scan: "+errors+" error(s), "+warnings+" warning(s).");process.exitCode=1;}
else console.log("\nTaskBuddy Payment Safety Scan: PASS ("+warnings+" warning(s)); live payment E2E still required.");
