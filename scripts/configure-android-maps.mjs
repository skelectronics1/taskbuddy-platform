#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
const app=process.argv[2];
if(!["customer","partner"].includes(app))throw new Error("Usage: node scripts/configure-android-maps.mjs customer|partner");
const root=path.resolve("apps",app,"android","app");
const gradlePath=path.join(root,"build.gradle");
const manifestPath=path.join(root,"src","main","AndroidManifest.xml");
if(!fs.existsSync(gradlePath)||!fs.existsSync(manifestPath))throw new Error("Generated Android project is missing for "+app);
let gradle=fs.readFileSync(gradlePath,"utf8");
const placeholder='manifestPlaceholders = [TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY: System.getenv("TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY") ?: ""]';
if(!gradle.includes("TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY")){
 const match=gradle.match(/defaultConfig\s*\{/);
 if(!match)throw new Error("defaultConfig block not found in "+gradlePath);
 const at=match.index+match[0].length;
 gradle=gradle.slice(0,at)+"\n        "+placeholder+gradle.slice(at);
 fs.writeFileSync(gradlePath,gradle);
}
let manifest=fs.readFileSync(manifestPath,"utf8");
if(!manifest.includes('android:name="com.google.android.geo.API_KEY"')){
 manifest=manifest.replace(/(<application\b[^>]*>)/,'$1\n        <meta-data android:name="com.google.android.geo.API_KEY" android:value="\u0024{TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY}" />');
}
for(const permission of ["android.permission.ACCESS_COARSE_LOCATION","android.permission.ACCESS_FINE_LOCATION"]){
 if(!manifest.includes('android:name="'+permission+'"'))manifest=manifest.replace("</manifest>",'    <uses-permission android:name="'+permission+'" />\n</manifest>');
}
fs.writeFileSync(manifestPath,manifest);
console.log("[PASS] Android Google Maps manifest configured for "+app+"; API key sourced from environment.");
if(!process.env.TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY)console.warn("[WARN] TASKBUDDY_GOOGLE_MAPS_ANDROID_API_KEY is not set; in-app maps will show an unavailable fallback until the GitHub Actions secret is configured.");
