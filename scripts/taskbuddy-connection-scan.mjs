#!/usr/bin/env node
/** Read-only static Supabase connection/configuration scanner. */
import fs from "node:fs";
import path from "node:path";
const root=process.cwd();let errors=0,warnings=0;
const pass=m=>console.log("[PASS] "+m),fail=m=>{errors++;console.error("[FAIL] "+m);},warn=m=>{warnings++;console.warn("[WARN] "+m);};
const read=p=>fs.existsSync(path.join(root,p))?fs.readFileSync(path.join(root,p),"utf8"):null;
const cfg=read("supabase/config.toml"),versions=read("apps/app-versions.json");
if(!cfg)fail("SUPABASE_CONFIG_MISSING: supabase/config.toml not found");
if(!versions)fail("APP_VERSION_REGISTER_MISSING: apps/app-versions.json not found");
if(cfg&&versions){let v;try{v=JSON.parse(versions);}catch{fail("APP_VERSION_REGISTER_INVALID_JSON");}
 const ref=v?.backend?.projectRef;
 if(ref&&cfg.includes('project_id = "'+ref+'"'))pass("Project reference matches app version register: "+ref);
 else fail("SUPABASE_PROJECT_REF_MISMATCH: config.toml and app version register differ");}
const fnRoot=path.join(root,"supabase/functions");
if(fs.existsSync(fnRoot)){
 const dirs=fs.readdirSync(fnRoot,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name).sort();
 for(const name of dirs)if(!fs.existsSync(path.join(fnRoot,name,"index.ts")))fail("EDGE_FUNCTION_ENTRYPOINT_MISSING: "+name+"/index.ts");
 if(dirs.every(name=>fs.existsSync(path.join(fnRoot,name,"index.ts"))))pass("All "+dirs.length+" local Edge Function folders contain index.ts");
 const sections=new Set([...((cfg||"").matchAll(/^\[functions\.([^\]]+)\]\s*$/gm))].map(m=>m[1]));
 for(const name of dirs)if(!sections.has(name))warn("EDGE_FUNCTION_CONFIG_UNDECLARED: "+name+" has no explicit JWT config section; verify intended behavior.");
 for(const name of sections)if(!dirs.includes(name))warn("EDGE_FUNCTION_CONFIG_ORPHAN: config.toml declares "+name+" but local source folder is missing.");
}
for(const [name,dir] of [["CUSTOMER","apps/customer"],["PARTNER","apps/partner"],["FOUNDER_ADMIN","apps/founder"]]){
 if(fs.existsSync(path.join(root,dir)))pass(name+" source root exists");else fail(name+"_SOURCE_ROOT_MISSING");
}
let endpointRefs=0;
for(const base of ["apps","supabase/functions"]){
 if(!fs.existsSync(path.join(root,base)))continue;
 function walk(d){for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){const p=path.posix.join(d,e.name);if(e.isDirectory()){if(!["node_modules",".git","www","android","dist","build"].includes(e.name))walk(p);}else if(/\.(?:js|mjs|cjs|ts|tsx|html)$/.test(e.name)){const s=read(p)||"";for(const m of s.matchAll(/https?:\/\/[^\s"'\x60]+supabase\.co[^\s"'\x60]*/g)){endpointRefs++;if(!m[0].includes("pmfsdxdtaeoahibvcqnx"))warn("SUPABASE_ENDPOINT_PROJECT_MISMATCH_CANDIDATE: "+p+" contains another hard-coded Supabase project URL");}}}}
 walk(base);
}
pass("Inspected source endpoint references ("+endpointRefs+" candidate references)");
console.log("Live DNS/TLS/API reachability, deployed function versions, secrets and Realtime require authenticated live checks; static scan does not claim those are healthy.");
if(errors){console.error("\nTaskBuddy Connection Scan: "+errors+" error(s), "+warnings+" warning(s).");process.exitCode=1;}
else console.log("\nTaskBuddy Connection Scan: PASS ("+warnings+" warning(s)).");
