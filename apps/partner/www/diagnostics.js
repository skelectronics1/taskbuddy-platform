/* TaskBuddy client diagnostics. Never records request/response bodies, query strings or auth headers. */
export function initTaskBuddyDiagnostics({ supabase, appId, appVersion = "unknown" }) {
  if (!supabase || !["customer", "partner", "admin"].includes(appId) || window.__taskBuddyDiagnosticsReady) return;
  window.__taskBuddyDiagnosticsReady = true;
  const recent = new Map();
  const redact = (value, max = 1800) => String(value ?? "")
    .replace(/(https?:\/\/[^\s?#]+)\?[^\s)#]*/g, "$1")
    .replace(/\b\d{6}\b/g, "[REDACTED_CODE]")
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "[REDACTED_TOKEN]")
    .replace(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "[REDACTED_JWT]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]")
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g, "[REDACTED_PHONE]")
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, "[REDACTED_IDENTIFIER]")
    .slice(0, max);
  const requestId = () => globalThis.crypto?.randomUUID?.() || "tb-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  const getScreen = () => document.querySelector("#admin-nav [data-module].active")?.dataset.module
    || document.querySelector("[data-screen].active")?.dataset.screen
    || document.querySelector(".eyebrow")?.textContent?.trim()
    || document.title || "unknown";
  const getFeature = () => document.querySelector("[data-feature].active")?.dataset.feature
    || document.querySelector("[data-feature][aria-current='page']")?.dataset.feature
    || document.querySelector("#admin-nav [data-module].active")?.dataset.module
    || document.querySelector("[data-module].active")?.dataset.module
    || getScreen();
  const send = async (error, context = {}) => {
    const message = redact(error?.message || error || "Unknown client error", 1200);
    const fingerprint = appId + "|" + message + "|" + redact(context.source || "client", 30);
    const now = Date.now();
    if (recent.has(fingerprint) && now - recent.get(fingerprint) < 15000) return;
    recent.set(fingerprint, now);
    if (recent.size > 80) recent.delete(recent.keys().next().value);
    const payload = {
      request_id: requestId(),
      app_id: appId,
      app_version: redact(appVersion, 40) || "unknown",
      environment: location.hostname.includes("pages.dev") || location.hostname.endsWith(".taskbuddy.in") ? "production" : "unknown",
      severity: context.severity || "error",
      error_code: context.errorCode || (context.httpStatus >= 500 ? "TB-HTTP-SERVER" : "TB-CLIENT-UNHANDLED"),
      error_message: message,
      error_stack: redact(error?.stack || "", 7000),
      screen: redact(getScreen(), 120),
      feature: redact(context.feature || getFeature(), 120),
      route: location.pathname,
      source: redact(context.source || "client", 40),
      http_status: Number.isInteger(context.httpStatus) ? context.httpStatus : null,
      metadata: { operation: redact(context.operation || "", 100), supabase_code: redact(error?.code || "", 40) }
    };
    try {
      const { error: invokeError } = await supabase.functions.invoke("taskbuddy-error-ingest", { body: payload });
      if (invokeError) console.warn("[TaskBuddy diagnostics] Event not stored:", invokeError.message);
    } catch (reportError) {
      console.warn("[TaskBuddy diagnostics] Event not stored:", reportError?.message || "network unavailable");
    }
  };
  window.TaskBuddyDiagnostics = {
    capture(error, context) { void send(error, context); },
    newRequestId: requestId
  };
  window.addEventListener("error", event => {
    void send(event.error || event.message, { source: "window.error", feature: getFeature() });
  });
  window.addEventListener("unhandledrejection", event => {
    void send(event.reason, { source: "unhandledrejection", feature: getScreen() });
  });
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
    let response;
    try {
      response = await originalFetch(...args);
    } catch (networkError) {
      if (!url.includes("/taskbuddy-error-ingest")) {
        const path = (() => { try { return new URL(url, location.href).pathname; } catch { return "unknown"; } })();
        void send(networkError, {
          source: "fetch-network",
          errorCode: "TB-NETWORK-FAILED",
          severity: "warning",
          operation: redact(path, 100),
          feature: getFeature()
        });
      }
      throw networkError;
    }
    if ((response.status >= 500 || response.status === 403 || response.status === 404) && !url.includes("/taskbuddy-error-ingest")) {
      const path = (() => { try { return new URL(url, location.href).pathname; } catch { return "unknown"; } })();
      let serverError = null;
      try { serverError = await response.clone().json(); } catch { /* never record raw response bodies */ }
      const serverMessage = serverError?.error || serverError?.message || serverError?.msg || ("HTTP request failed with status " + response.status);
      const error = new Error(redact(serverMessage, 1200));
      error.code = serverError?.code || serverError?.error_code || "";
      void send(error, {
        source: "fetch",
        errorCode: serverError?.error_code || (response.status >= 500 ? "TB-HTTP-SERVER" : response.status === 403 ? "TB-PERM-HTTP" : "TB-NET-NOT-FOUND"),
        severity: response.status >= 500 ? "error" : "warning",
        httpStatus: response.status,
        operation: redact(path, 100),
        feature: getScreen()
      });
    }
    return response;
  };
  window.addEventListener("online", () => { /* network state is intentionally not logged as an error */ });
}
