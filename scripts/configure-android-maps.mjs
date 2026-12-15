#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const app=process.argv[2];
if(!["customer","partner"].includes(app))throw new Error("Usage: node scripts/configure-android-maps.mjs customer|partner");

const root=path.resolve("apps",app,"android","app");
const gradlePath=path.join(root,"build.gradle");
const manifestPath=path.join(root,"src","main","AndroidManifest.xml");

// Open each generated file once and keep using that descriptor. This avoids a
// check-then-open race between exists/read/write on generated build inputs.
function updateOpenedFile(filePath, update) {
  let fd;
  try {
    fd=fs.openSync(filePath,"r+");
    const current=fs.readFileSync(fd,"utf8");
    const next=update(current);
    if(next!==current) {
      fs.ftruncateSync(fd,0);
      fs.writeSync(fd,next,0,"utf8");
    }
  } catch(error) {
    if(error?.code==="ENOENT")throw new Error("Generated Android project file is missing: "+filePath);
    throw error;
  } finally {
    if(fd!==undefined)fs.closeSync(fd);
  }
}

const placeholder='manifestPlaceholders = [TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY: System.getenv("TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY") ?: ""]';
updateOpenedFile(gradlePath,gradle=>{
  if(gradle.includes("TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY"))return gradle;
  const match=gradle.match(/defaultConfig\\s*\\{/);
  if(!match)throw new Error("defaultConfig block not found in "+gradlePath);
  const at=match.index+match[0].length;
  return gradle.slice(0,at)+"\\n        "+placeholder+gradle.slice(at);
});

updateOpenedFile(manifestPath,manifest=>{
  let next=manifest;
  if(!next.includes('android:name="com.google.android.geo.API_KEY"')){
    next=next.replace(/(<application\\b[^>]*>)/,'$1\\n        <meta-data android:name="com.google.android.geo.API_KEY" android:value="\\u0024{TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY}" />');
  }
  for(const permission of ["android.permission.ACCESS_COARSE_LOCATION","android.permission.ACCESS_FINE_LOCATION"]){
    if(!next.includes('android:name="'+permission+'"'))next=next.replace("</manifest>",'    <uses-permission android:name="'+permission+'" />\\n</manifest>');
  }
  return next;
});

console.log("[PASS] Android Google Maps manifest configured for "+app+"; API key sourced from environment.");
if(!process.env.TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY)console.warn("[WARN] TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY is not set; in-app maps will show an unavailable fallback until the GitHub Actions secret is configured.");
