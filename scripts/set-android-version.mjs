import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const app = process.argv[2];
const appKeys = { customer: "customer", partner: "partner", founder: "founderAdmin" };
if (!appKeys[app]) throw new Error("Usage: node scripts/set-android-version.mjs customer|partner|founder");

const register = JSON.parse(await readFile("apps/app-versions.json", "utf8"));
const metadata = register.apps[appKeys[app]];
const packageJson = JSON.parse(await readFile(path.join("apps", app, "package.json"), "utf8"));
if (!metadata?.version || !Number.isInteger(metadata.versionCode)) throw new Error("App version metadata is missing or invalid.");
if (packageJson.version !== metadata.version) throw new Error(`Version mismatch: package.json=${packageJson.version}, register=${metadata.version}`);

const gradlePath = path.join("apps", app, "android", "app", "build.gradle");
let gradle = await readFile(gradlePath, "utf8");
if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+["'][^"']+["']/.test(gradle)) {
  throw new Error("Generated Android build.gradle does not contain the expected versionCode/versionName fields.");
}
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${metadata.versionCode}`);
gradle = gradle.replace(/versionName\s+["'][^"']+["']/, `versionName "${metadata.version}"`);
await writeFile(gradlePath, gradle);
console.log(`${app}: versionName=${metadata.version}, versionCode=${metadata.versionCode}`);
