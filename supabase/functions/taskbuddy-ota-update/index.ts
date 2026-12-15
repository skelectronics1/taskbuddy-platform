import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const REPO = "skelectronics1/taskbuddy-platform";
const APP_ASSETS: Record<string, string> = {
  "com.taskbuddy.customer": "customer-ota-manifest.json",
  "com.taskbuddy.partner": "partner-ota-manifest.json",
  "com.taskbuddy.admin": "founder-ota-manifest.json",
  "com.taskbuddy.customer.staging": "customer-staging-ota-manifest.json",
  "com.taskbuddy.partner.staging": "partner-staging-ota-manifest.json",
  "com.taskbuddy.admin.staging": "founder-staging-ota-manifest.json",
};
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const noUpdate = (message = "No compatible update is currently published.") =>
  new Response(JSON.stringify({ error: "no_new_version_available", message }), { status: 200, headers: cors });
const json = (data: unknown) => new Response(JSON.stringify(data), { status: 200, headers: cors });

function validSemver(value: string): boolean {
  return /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(value);
}
function compareSemver(a: string, b: string): number {
  const parse = (v: string) => { const [core, pre = ""] = v.split("-", 2); return { nums: core.split(".").map(Number), pre }; };
  const left = parse(a), right = parse(b);
  for (let i = 0; i < 3; i++) if (left.nums[i] !== right.nums[i]) return left.nums[i] > right.nums[i] ? 1 : -1;
  if (!left.pre && right.pre) return 1;
  if (left.pre && !right.pre) return -1;
  if (left.pre === right.pre) return 0;
  return left.pre.localeCompare(right.pre, undefined, { numeric: true });
}
const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
function readServiceKey(): string {
  const direct = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (direct) return direct;
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.default === "string") return parsed.default;
    } catch (error) {
      console.error("[TaskBuddy OTA] Could not parse server secret key bundle.", error);
    }
  }
  return "";
}
const serviceKey = readServiceKey();
const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const CAPGO_ACTIONS = new Set([
  "app_ready","delete","reset","set","get","set_fail","update_fail","download_fail",
  "windows_path_fail","canonical_path_fail","directory_path_fail","unzip_fail","low_mem_fail",
  "download_0","download_10","download_20","download_30","download_40","download_50","download_60","download_70","download_80","download_90","download_complete","decrypt_fail",
  "app_moved_to_foreground","app_moved_to_background","uninstall","needPlanUpgrade","missingBundle","noNew",
  "disablePlatformIos","disablePlatformAndroid","disableAutoUpdateToMajor","cannotUpdateViaPrivateChannel",
  "disableAutoUpdateToMinor","disableAutoUpdateToPatch","channelMisconfigured","disableAutoUpdateMetadata",
  "disableAutoUpdateUnderNative","disableDevBuild","disableEmulator","disablePlatformElectron","disableProdBuild",
  "disableDevice","customIdBlocked","cannotGetBundle","checksum_fail","checksum_required","NoChannelOrOverride",
  "setChannel","getChannel","rateLimited","disableAutoUpdate","keyMismatch","ping","InvalidIp",
  "blocked_by_server_url","download_manifest_start","download_manifest_complete","download_zip_start",
  "download_zip_complete","download_manifest_file_fail","download_manifest_checksum_fail",
  "download_manifest_brotli_fail","backend_refusal","app_crash","app_crash_native","app_anr",
  "app_killed_low_memory","app_killed_excessive_resource_usage","app_initialization_failure","app_memory_warning",
  "webview_javascript_error","webview_unhandled_rejection","webview_resource_error","webview_security_policy_violation",
  "webview_unclean_restart","webview_render_process_gone","webview_content_process_terminated",
  "os_version_changed","native_app_version_changed"
]);
async function db(path: string, init: RequestInit = {}) {
  if (!supabaseUrl || !serviceKey) throw new Error("OTA database service is not configured.");
  return fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "return=minimal", ...(init.headers ?? {}) },
  });
}
async function getRelease(appId: string, version: string) {
  const response = await db(`taskbuddy_ota_releases?app_id=eq.${encodeURIComponent(appId)}&version=eq.${encodeURIComponent(version)}&status=eq.approved&select=id,rollout_percent,min_native_version_code&limit=1`);
  if (!response.ok) throw new Error("Could not read OTA approval state.");
  const rows = await response.json();
  return rows?.[0] ?? null;
}
function cohort(deviceId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < deviceId.length; i++) { hash ^= deviceId.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0) % 100;
}
async function latestManifest(appId: string) {
  const manifestName = APP_ASSETS[appId];
  const releasesResponse = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100`, {
    headers: { "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
  });
  if (!releasesResponse.ok) return null;
  const releases = await releasesResponse.json();
  const release = (Array.isArray(releases) ? releases : [])
    .filter((item: { draft?: boolean; prerelease?: boolean; tag_name?: string; assets?: Array<{ name?: string }> }) =>
      !item.draft && !item.prerelease && /^ota-\d+$/.test(String(item.tag_name ?? "")) &&
      (item.assets ?? []).some((asset) => asset.name === manifestName))
    .sort((a: { published_at?: string; created_at?: string }, b: { published_at?: string; created_at?: string }) =>
      String(b.published_at ?? b.created_at ?? "").localeCompare(String(a.published_at ?? a.created_at ?? "")))[0];
  if (!release) return null;
  const asset = release.assets.find((item: { name?: string }) => item.name === manifestName);
  if (!asset?.browser_download_url) return null;
  const response = await fetch(asset.browser_download_url, { headers: { "Accept": "application/json" } });
  if (!response.ok) return null;
  return { release, manifest: await response.json() };
}
async function requireSuperAdmin(req: Request) {
  const token = req.headers.get("Authorization") ?? "";
  if (!token.startsWith("Bearer ") || !anonKey) return false;
  const response = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: token } });
  if (!response.ok) return false;
  const user = await response.json();
  return user?.app_metadata?.taskbuddy_role === "admin";
}
async function recordEvent(event: Record<string, unknown>) {
  const appId = String(event.app_id ?? "");
  const deviceValue = event.device_id;
  const deviceId = typeof deviceValue === "string" ? deviceValue : String((deviceValue as { deviceId?: unknown } | null)?.deviceId ?? "");
  const action = String(event.action ?? "");
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!APP_ASSETS[appId] || !uuidPattern.test(deviceId) || !CAPGO_ACTIONS.has(action)) {
    console.warn("[TaskBuddy OTA] Rejected malformed updater telemetry.", { app_id: appId, action, has_device_id: Boolean(deviceId) });
    return false;
  }
  const safe = {
    app_id: appId,
    device_id: deviceId,
    action,
    version_name: String(event.version_name ?? "").slice(0,80) || null,
    version_build: String(event.version_build ?? "").slice(0,80) || null,
    platform: String(event.platform ?? "").slice(0,24) || null,
    plugin_version: String(event.plugin_version ?? "").slice(0,40) || null,
    percent: Number.isFinite(Number(event.percent)) ? Math.max(0,Math.min(100,Number(event.percent))) : null,
    metadata: {
      is_emulator: Boolean(event.is_emulator),
      is_prod: Boolean(event.is_prod),
      version_os: String(event.version_os ?? "").slice(0,40) || null,
    },
  };
  const response = await db("taskbuddy_ota_device_events", { method: "POST", body: JSON.stringify(safe) });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("[TaskBuddy OTA] Device event insert failed.", { app_id: appId, action, status: response.status, detail: detail.slice(0,500) });
    throw new Error("Could not store OTA device event.");
  }
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    // Capgo statsUrl posts lifecycle events to this same endpoint.
    if (body?.device_id && body?.action) {
      const stored = await recordEvent(body);
      return stored ? json({ status: "ok" }) : new Response(JSON.stringify({ error: "invalid_telemetry_event" }), { status: 400, headers: cors });
    }
    // The private Admin UI uses this action to discover published, but not yet approved, bundles.
    if (body?.action === "catalog") {
      if (!await requireSuperAdmin(req)) return json({ error: "Founder Admin authorization required." });
      const candidates = await Promise.all(Object.keys(APP_ASSETS).map(async appId => {
        const found = await latestManifest(appId);
        if (!found) return { app_id: appId, available: false };
        const m = found.manifest;
        return { app_id: appId, available: true, version: String(m.version ?? ""), release_tag: String(found.release.tag_name ?? ""),
          manifest_name: APP_ASSETS[appId], checksum: String(m.checksum ?? ""), min_native_version_code: Number(m.minNativeVersionCode ?? 1) };
      }));
      return json({ candidates });
    }

    const appId = String(body?.app_id ?? "");
    if (!APP_ASSETS[appId]) return noUpdate("Unknown TaskBuddy app ID.");
    const deviceId = String(body?.device_id ?? "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(deviceId)) return noUpdate("Device identity is unavailable; update check safely skipped.");
    const nativeVersionCode = Number(body?.version_code ?? 0);
    const currentVersion = String(body?.version_name ?? "builtin");
    if (currentVersion === "builtin") return noUpdate("OTA updates are paused for embedded native bundles. The installed APK is authoritative.");
    if (!validSemver(currentVersion)) return noUpdate("Installed bundle version could not be verified.");

    const found = await latestManifest(appId);
    if (!found) return noUpdate("No compatible update is currently published.");
    const manifest = found.manifest;
    const version = String(manifest?.version ?? ""), url = String(manifest?.url ?? ""), checksum = String(manifest?.checksum ?? "");
    const expectedZip = appId === "com.taskbuddy.admin" ? "founder-ota.zip" : appId.replace("com.taskbuddy.", "") + "-ota.zip";
    const expectedUrl = `https://github.com/${REPO}/releases/download/${found.release.tag_name}/${expectedZip}`;
    if (manifest?.appId !== appId || !validSemver(version) || url !== expectedUrl || !/^[a-f0-9]{64}$/i.test(checksum)) return noUpdate("Update manifest failed validation.");
    if (!Number.isFinite(nativeVersionCode) || nativeVersionCode < Number(manifest?.minNativeVersionCode ?? 1)) return noUpdate("This update requires a newer TaskBuddy app. Install the latest APK.");
    if (compareSemver(version, currentVersion) <= 0) return noUpdate("The installed app already has this version or a newer update.");

    // Fail closed: no release is served until a Super Admin explicitly approves it.
    const approved = await getRelease(appId, version);
    if (!approved || Number(approved.min_native_version_code) > nativeVersionCode) return noUpdate("This update is awaiting Founder approval.");
    const percent = Math.max(0, Math.min(100, Number(approved.rollout_percent ?? 0)));
    if (percent <= 0 || cohort(deviceId) >= percent) return noUpdate("This device is not in the currently approved rollout cohort.");
    return json({ version, url, checksum });
  } catch (error) {
    console.error("[TaskBuddy OTA] Request failed safely.", {
      message: error instanceof Error ? error.message : String(error),
    });
    return noUpdate("Update check failed safely; the installed app will continue to work.");
  }
});
