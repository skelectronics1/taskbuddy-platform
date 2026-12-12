interface Env {
  /** Set to "customer" or "partner" in each Cloudflare Pages project.
   * If omitted, the standard TaskBuddy Pages hostname is detected.
   */
  TASKBUDDY_SITE_KEY?: string;
}

const SUPABASE_URL = "https://pmfsdxdtaeoahibvcqnx.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_J_99tH-XeedRtichVq0FqQ_hTsi8OgG";

function siteForRequest(request: Request, env: Env): "customer" | "partner" | null {
  if (env.TASKBUDDY_SITE_KEY === "customer" || env.TASKBUDDY_SITE_KEY === "partner") {
    return env.TASKBUDDY_SITE_KEY;
  }

  const host = new URL(request.url).hostname.toLowerCase();
  if (host === "taskbuddy-customer.pages.dev" || host.endsWith(".taskbuddy-customer.pages.dev")) {
    return "customer";
  }
  if (host === "taskbuddy-partner.pages.dev" || host.endsWith(".taskbuddy-partner.pages.dev")) {
    return "partner";
  }
  return null;
}

function maintenancePage(site: "customer" | "partner", message: string, unavailable = false): Response {
  const title = site === "customer" ? "Customer Website" : "Partner Website";
  const safeMessage = message.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c] || c);
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title} · TaskBuddy</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07172b;color:#eff7ff;font:16px system-ui,sans-serif;padding:24px;box-sizing:border-box}.card{max-width:520px;text-align:center;padding:32px;border:1px solid #31536e;border-radius:22px;background:#102b46;box-shadow:0 20px 70px #0006}h1{font-size:26px}p{color:#b6cce0;line-height:1.6}.brand{color:#e7bd68;font-weight:800;letter-spacing:.08em}</style></head><body><main class="card"><div class="brand">TASKBUDDY</div><h1>${unavailable ? "Temporarily unavailable" : "Website is under maintenance"}</h1><p>${safeMessage}</p><p>Please try again later.</p></main></body></html>`, {
    status: unavailable ? 503 : 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

export const onRequest = async (context: {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}): Promise<Response> => {
  const site = siteForRequest(context.request, context.env);
  if (!site) return context.next();

  const featureKey = site === "customer" ? "customer_website" : "partner_website";
  const endpoint = new URL("/rest/v1/taskbuddy_feature_controls", SUPABASE_URL);
  endpoint.searchParams.set("select", "enabled,description");
  endpoint.searchParams.set("feature_key", `eq.${featureKey}`);
  endpoint.searchParams.set("limit", "1");

  let rows: Array<{ enabled: boolean; description?: string }> | null = null;
  try {
    const response = await fetch(endpoint.toString(), {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        accept: "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`availability lookup returned ${response.status}`);
    rows = await response.json() as Array<{ enabled: boolean; description?: string }>;
  } catch {
    // Fail closed: an outage must not silently bypass a Founder website shutdown.
    return maintenancePage(site, "We cannot verify website availability right now. Your account and app data remain safe.", true);
  }

  if (!rows || rows.length !== 1) {
    return maintenancePage(site, "Website availability is not configured. Please contact TaskBuddy support.", true);
  }
  if (!rows[0].enabled) {
    return maintenancePage(site, rows[0].description || "This website has been temporarily switched off by TaskBuddy Admin.");
  }

  return context.next();
};
