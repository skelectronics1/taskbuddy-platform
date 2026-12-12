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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: cors });

  try {
    const body = await req.json().catch(() => ({}));
    const appId = String(body?.app_id ?? "");
    const manifestName = APP_ASSETS[appId];
    if (!manifestName) return noUpdate("Unknown TaskBuddy app ID.");

    const releaseResponse = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    });
    if (releaseResponse.status === 404) return noUpdate();
    if (!releaseResponse.ok) return noUpdate("Update catalogue is temporarily unavailable.");

    const release = await releaseResponse.json();
    const asset = (release.assets ?? []).find((item: { name?: string }) => item.name === manifestName);
    if (!asset?.browser_download_url) return noUpdate();

    const manifestResponse = await fetch(asset.browser_download_url, { headers: { "Accept": "application/json" } });
    if (!manifestResponse.ok) return noUpdate("Update manifest is temporarily unavailable.");
    const manifest = await manifestResponse.json();

    const version = String(manifest?.version ?? "");
    const url = String(manifest?.url ?? "");
    const checksum = String(manifest?.checksum ?? "");
    const minNativeVersionCode = Number(manifest?.minNativeVersionCode ?? 1);
    const nativeVersionCode = Number(body?.version_code ?? 0);

    if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version)) return noUpdate("Invalid update version.");
    if (!url.startsWith("https://")) return noUpdate("Update URL must use HTTPS.");
    if (!/^[a-f0-9]{64}$/i.test(checksum)) return noUpdate("Update checksum is missing or invalid.");
    if (!Number.isFinite(nativeVersionCode) || nativeVersionCode < minNativeVersionCode) return noUpdate("This update requires a newer TaskBuddy app. Install the latest APK.");

    return new Response(JSON.stringify({ version, url, checksum }), { status: 200, headers: cors });
  } catch (_error) {
    return noUpdate("Update check failed safely; the installed app will continue to work.");
  }
});
