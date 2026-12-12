import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const root=process.cwd();
const adminSource=resolve(root,"apps/admin-web");
const customerSource=resolve(root,"apps/customer");
const partnerSource=resolve(root,"apps/partner");
const output=resolve(root,"dist");
const adminOutput=resolve(output,"admin");
const customerOutput=resolve(output,"customer");
const partnerOutput=resolve(output,"partner");
await rm(output,{recursive:true,force:true});
await mkdir(adminOutput,{recursive:true});
await mkdir(customerOutput,{recursive:true});
await mkdir(partnerOutput,{recursive:true});
await cp(adminSource,adminOutput,{recursive:true});
for(const file of ["index.html","saarthi-widget.js","taskbuddy-icon.svg","manifest.webmanifest"]) await cp(resolve(customerSource,file),resolve(customerOutput,file));
for(const file of ["index.html","saarthi-widget.js","taskbuddy-icon.svg","manifest.webmanifest"]) await cp(resolve(partnerSource,file),resolve(partnerOutput,file));
await writeFile(resolve(output,"index.html"),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=/customer/"><title>TaskBuddy</title></head><body><p>Opening TaskBuddy Customer…</p></body></html>`,"utf8");
await writeFile(resolve(output,"404.html"),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found · TaskBuddy</title></head><body style="font-family:system-ui,sans-serif;padding:2rem;color:#102b46"><h1>Page not found</h1><p>The requested TaskBuddy page does not exist.</p><p><a href="/customer/">Open Customer app</a> · <a href="/admin/">Admin sign-in</a></p></body></html>`,"utf8");
await writeFile(resolve(output,"_headers"),`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=63072000; includeSubDomains
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(self), geolocation=()
  Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data: https://cdn.jsdelivr.net; connect-src 'self' https://pmfsdxdtaeoahibvcqnx.supabase.co wss://pmfsdxdtaeoahibvcqnx.supabase.co; upgrade-insecure-requests
`,"utf8");
console.log("Built separate Customer, Partner onboarding and private Admin website assets.");
