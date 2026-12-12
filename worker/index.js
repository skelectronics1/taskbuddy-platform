export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Public root and OAuth fallback always return to Customer, never Admin.
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const destination = url.searchParams.get("tb_partner_native_oauth") === "1" ? "/partner/" : "/customer/";
      return Response.redirect(new URL(destination + url.search + url.hash, url), 302);
    }
    const assetResponse = await env.STATIC_ASSETS.fetch(request);
    const headers = new Headers(assetResponse.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "DENY");
    headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
    headers.set("Cross-Origin-Opener-Policy", "same-origin");
    headers.set("Cross-Origin-Resource-Policy", "same-origin");
    headers.set("Content-Security-Policy", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data: https://cdn.jsdelivr.net; connect-src 'self' https://pmfsdxdtaeoahibvcqnx.supabase.co wss://pmfsdxdtaeoahibvcqnx.supabase.co; upgrade-insecure-requests");
    return new Response(assetResponse.body, { status: assetResponse.status, statusText: assetResponse.statusText, headers });
  }
};
