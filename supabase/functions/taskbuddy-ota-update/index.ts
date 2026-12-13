import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const REPO = "skelectronics1/taskbuddy-platform";
const APP_ASSETS: Record<string, string> = {
  "com.taskbuddy.customer": "customer-ota-manifest.json",
  "com.taskbuddy.partner": "partner-ota-manifest.json",
  "com.taskbuddy.admin": "founder-ota-manifest.json",
};
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const noUpdate = (message = "No compatible update is currently published.") =>
  new Response(JSON.stringify({ message }), { status: 200, headers: cors });

function validSemver(value: string): boolean {
  return /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(value);
}
function compareSemver(a: string, b: string): number {
  const parse = (v: string) => {
    const [core, pre = ""] = v.split("-", 2);
    return { nums: core.split(".").map(Number), pre };
  };
  const left = parse(a), right = parse(b);
  for (let i = 0; i < 3; i++) {
    if (left.nums[i] !== right.nums[i]) return left.nums[i] > right.nums[i] ? 1 : -1;
  }
  if (!left.pre && right.pre) return 1;
  if (left.pre && !right.pre) return -1;
  if (left.pre === right.pre) return 0;
  return left.pre.localeCompare(right.pre, undefined, { numeric: true });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: cors });

  try {
    const body = await req.json().catch(() => ({}));
    const appId = String(body?.app_id ?? "");
    const manifestName = APP_ASSETS[appId];
    if (!manifestName) return noUpdate("Unknown TaskBuddy app ID.");

    // Do not use GitHub's generic /releases/latest endpoint: Android APK releases
    // can become latest and hide the separate OTA release.
    const releasesResponse = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100`, {
      headers: { "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    });
    if (!releasesResponse.ok) return noUpdate("Update catalogue is temporarily unavailable.");
    const releases = await releasesResponse.json();
    const release = (Array.isArray(releases) ? releases : [])
      .filter((item: { draft?: boolean; prerelease?: boolean; tag_name?: string; assets?: Array<{ name?: string }> }) =>
        !item.draft && !item.prerelease && /^ota-\d+$/.test(String(item.tag_name ?? "")) &&
        (item.assets ?? []).some((asset) => asset.name === manifestName))
      .sort((a: { published_at?: string; created_at?: string }, b: { published_at?: string; created_at?: string }) =>
        String(b.published_at ?? b.created_at ?? "").localeCompare(String(a.published_at ?? a.created_at ?? "")));
    const latestOta = release[0];
    if (!latestOta) return noUpdate();

    const asset = latestOta.assets.find((item: { name?: string }) => item.name === manifestName);
    if (!asset?.browser_download_url) return noUpdate();
    const manifestResponse = await fetch(asset.browser_download_url, { headers: { "Accept": "application/json" } });
    if (!manifestResponse.ok) return noUpdate("Update manifest is temporarily unavailable.");
    const manifest = await manifestResponse.json();

    const version = String(manifest?.version ?? "");
    const url = String(manifest?.url ?? "");
    const checksum = String(manifest?.checksum ?? "");
    const minNativeVersionCode = Number(manifest?.minNativeVersionCode ?? 1);
    const nativeVersionCode = Number(body?.version_code ?? 0);
    const currentVersion = String(body?.version_name ?? "builtin");
    const expectedAppId = appId;
    const expectedZip = appId === "com.taskbuddy.admin" ? "founder-ota.zip" : appId.replace("com.taskbuddy.", "") + "-ota.zip";
    const expectedUrl = `https://github.com/${REPO}/releases/download/${latestOta.tag_name}/${expectedZip}`;

    if (manifest?.appId !== expectedAppId) return noUpdate("Update app identity does not match.");
    if (!validSemver(version)) return noUpdate("Invalid update version.");
    if (url !== expectedUrl) return noUpdate("Update URL is not an approved TaskBuddy release asset.");
    if (!/^[a-f0-9]{64}$/i.test(checksum)) return noUpdate("Update checksum is missing or invalid.");
    if (!Number.isFinite(nativeVersionCode) || nativeVersionCode < minNativeVersionCode) return noUpdate("This update requires a newer TaskBuddy app. Install the latest APK.");

    // During native-version stabilization, never replace the embedded APK bundle
    // when the updater reports "builtin". This prevents a stale OTA release from
    // becoming the first active bundle after a fresh APK install.
    if (currentVersion === "builtin") {
      return noUpdate("OTA updates are paused for embedded native bundles. The installed APK is authoritative.");
    }
    if (!validSemver(currentVersion)) return noUpdate("Installed bundle version could not be verified.");
    if (compareSemver(version, currentVersion) <= 0) {
      return noUpdate("The installed app already has this version or a newer update.");
    }

    return new Response(JSON.stringify({ version, url, checksum }), { status: 200, headers: cors });
  } catch (_error) {
    return noUpdate("Update check failed safely; the installed app will continue to work.");
  }
});
