import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const CASHFREE_CLIENT_ID = Deno.env.get("CASHFREE_CLIENT_ID") || "";
const CASHFREE_CLIENT_SECRET = Deno.env.get("CASHFREE_CLIENT_SECRET") || "";
const CASHFREE_BASE = "https://sandbox.cashfree.com/pg";
const CASHFREE_API_VERSION = "2025-01-01";
const APP_URL = "https://taskbuddy-platform.pages.dev";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const serviceHeaders = () => ({
  "apikey": SUPABASE_SERVICE_ROLE_KEY,
  "Authorization": "Bearer " + SUPABASE_SERVICE_ROLE_KEY,
  "Content-Type": "application/json"
});
async function rest(path: string, init: RequestInit = {}) {
  const response = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
    ...init,
    headers: { ...serviceHeaders(), ...(init.headers || {}) }
  });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error(data?.message || data?.hint || data?.error || "Database operation failed.");
  return data;
}
async function authenticate(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) throw new Error("Sign in to your Customer account.");
  const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
    headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": auth }
  });
  if (!response.ok) throw new Error("Customer session is invalid or expired.");
  const user = await response.json();
  const roles = Array.isArray(user.app_metadata?.taskbuddy_roles)
    ? user.app_metadata.taskbuddy_roles
    : [user.app_metadata?.taskbuddy_role];
  if (!roles.includes("customer") || user.user_metadata?.taskbuddy_app !== "customer") {
    throw new Error("Only an authenticated TaskBuddy Customer can use this payment service.");
  }
  return user;
}
async function cashfree(path: string, init: RequestInit = {}) {
  if (!CASHFREE_CLIENT_ID || !CASHFREE_CLIENT_SECRET) throw new Error("Cashfree Sandbox credentials are not configured on the Supabase server.");
  const response = await fetch(CASHFREE_BASE + path, {
    ...init,
    headers: {
      "x-client-id": CASHFREE_CLIENT_ID,
      "x-client-secret": CASHFREE_CLIENT_SECRET,
      "x-api-version": CASHFREE_API_VERSION,
      "Accept": "application/json",
      "Content-Type": "application/json",
      ...(init.headers || {})
    }
  });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error(data?.message || data?.type || "Cashfree Sandbox request failed.");
  return data;
}
function safeOrderId() {
  return "tb_" + crypto.randomUUID().replaceAll("-", "").slice(0, 28);
}
async function createOrder(req: Request, body: any) {
  const user = await authenticate(req);
  const paymentSwitch = await rest("taskbuddy_feature_controls?feature_key=eq.cashfree_payments&select=enabled");
  if (!paymentSwitch?.[0]?.enabled) throw new Error("CASHFREE_DISABLED: Cashfree payments are disabled by Founder Admin.");
  if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("Supabase server configuration is incomplete.");
  const phone = String(user.phone || "").replace(/\D/g, "").slice(-10);
  if (phone.length !== 10) throw new Error("A verified 10-digit mobile number is required for Cashfree checkout.");
  let amount = 1;
  let purpose = "gateway_test";
  let bookingId: string | null = null;
  let metadata: Record<string, unknown> = { environment: "sandbox", test_only: true };

  if (body.purpose === "booking") {
    bookingId = String(body.booking_id || "");
    if (!/^[0-9a-f-]{36}$/i.test(bookingId)) throw new Error("A valid booking ID is required.");
    const rows = await rest("bookings?select=id,customer_user_id,service_category_id,estimated_total,advance_percent,quote_approved_at,booking_status,payment_status&id=eq." + bookingId + "&customer_user_id=eq." + user.id + "&limit=1");
    const booking = rows?.[0];
    if (!booking) throw new Error("Booking not found for this Customer account.");
    if (booking.booking_status === "cancelled") throw new Error("Cancelled bookings cannot be paid.");
    const total = Number(booking.estimated_total || 0);
    if (!Number.isFinite(total) || total <= 0) throw new Error("Final price is not confirmed yet. TaskBuddy will request payment after Admin confirms the quote.");
    if (!booking.quote_approved_at) throw new Error("Customer must review and approve the final quote before payment.");
    const cats = await rest("service_categories?select=slug&id=eq." + booking.service_category_id + "&limit=1");
    const slug = String(cats?.[0]?.slug || "");
    const advancePercent = /gift/.test(slug) ? 100 : Number(booking.advance_percent || 50);
    const paidRows = await rest("taskbuddy_payment_orders?select=amount&booking_id=eq." + bookingId + "&status=eq.paid");
    const walletPaidRows = await rest("customer_wallet_transactions?select=amount&booking_id=eq." + bookingId + "&transaction_type=eq.service_debit&direction=eq.debit");
    const alreadyPaid = (paidRows || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0)
      + (walletPaidRows || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
    const advanceDue = Math.max(0, total * advancePercent / 100 - alreadyPaid);
    const balanceDue = Math.max(0, total - alreadyPaid);
    amount = Number((advanceDue > 0 ? advanceDue : balanceDue).toFixed(2));
    if (amount <= 0) throw new Error("This booking is already fully paid.");
    purpose = advanceDue > 0 ? (advancePercent === 100 ? "booking_full" : "booking_advance") : "booking_balance";
    bookingId = booking.id;
    metadata = { environment: "sandbox", test_only: true, advance_percent: advancePercent, booking_number: booking.booking_number };
  } else if (body.purpose !== "gateway_test") {
    throw new Error("Unsupported payment purpose.");
  }

  const cutoff = encodeURIComponent(new Date(Date.now() - 15 * 60 * 1000).toISOString());
  const bookingFilter = bookingId ? "&booking_id=eq." + bookingId : "&booking_id=is.null";
  const pendingRows = await rest("taskbuddy_payment_orders?select=order_id,payment_session_id,amount&customer_user_id=eq." + user.id + "&purpose=eq." + purpose + "&status=eq.pending&created_at=gt." + cutoff + bookingFilter + "&order=created_at.desc&limit=1");
  if (pendingRows?.[0]?.payment_session_id) {
    return { success: true, order_id: pendingRows[0].order_id, payment_session_id: pendingRows[0].payment_session_id, amount: pendingRows[0].amount, currency: "INR", environment: "sandbox", purpose, reused: true };
  }
  const orderId = safeOrderId();
  const returnUrl = APP_URL + "/?cashfree_order_id=" + orderId;
  const notifyUrl = SUPABASE_URL + "/functions/v1/taskbuddy-cashfree-payments?hook=1";
  const payload = {
    order_id: orderId,
    order_amount: amount,
    order_currency: "INR",
    customer_details: {
      customer_id: user.id,
      customer_phone: phone,
      ...(user.email ? { customer_email: user.email } : {})
    },
    order_meta: { return_url: returnUrl, notify_url: notifyUrl },
    order_note: purpose === "gateway_test" ? "TaskBuddy Cashfree Sandbox Gateway Test" : "TaskBuddy booking payment",
    order_expiry_time: new Date(Date.now() + 20 * 60 * 1000).toISOString()
  };
  const created = await cashfree("/orders", { method: "POST", body: JSON.stringify(payload) });
  await rest("taskbuddy_payment_orders", {
    method: "POST",
    headers: { "Prefer": "return=representation" },
    body: JSON.stringify({
      order_id: orderId,
      booking_id: bookingId,
      customer_user_id: user.id,
      amount,
      currency: "INR",
      purpose,
      status: "pending",
      payment_session_id: created.payment_session_id,
      cf_order_id: created.cf_order_id || null,
      metadata
    })
  });
  return { success: true, order_id: orderId, payment_session_id: created.payment_session_id, amount, currency: "INR", environment: "sandbox", purpose };
}
async function reconcileOrder(orderId: string, expectedUserId?: string) {
  const rows = await rest("taskbuddy_payment_orders?select=*&order_id=eq." + encodeURIComponent(orderId) + "&limit=1");
  const payment = rows?.[0];
  if (!payment) throw new Error("TaskBuddy payment order was not found.");
  if (expectedUserId && payment.customer_user_id !== expectedUserId) throw new Error("This payment order does not belong to your account.");
  const payments = await cashfree("/orders/" + encodeURIComponent(orderId) + "/payments", { method: "GET" });
  const items = Array.isArray(payments) ? payments : [];
  const successCandidate = items.find((p: any) => p.payment_status === "SUCCESS");
  const success = successCandidate && Math.abs(Number(successCandidate.payment_amount) - Number(payment.amount)) < 0.01 ? successCandidate : null;
  const amountMismatch = Boolean(successCandidate && !success);
  const pending = items.find((p: any) => p.payment_status === "PENDING");
  const failed = items.find((p: any) => p.payment_status === "FAILED");
  const status = payment.status === "paid" ? "paid" : success ? "paid" : amountMismatch ? "failed" : pending ? "pending" : failed ? "failed" : "pending";
  await rest("taskbuddy_payment_orders?order_id=eq." + encodeURIComponent(orderId), {
    method: "PATCH",
    headers: { "Prefer": "return=minimal" },
    body: JSON.stringify({
      status,
      cf_payment_id: success?.cf_payment_id || pending?.cf_payment_id || failed?.cf_payment_id || payment.cf_payment_id || null,
      payment_mode: success?.payment_group || payment.payment_mode || null,
      payment_status_detail: amountMismatch ? "Cashfree payment amount mismatch; Admin review required" : success?.payment_message || success?.payment_status || pending?.payment_status || failed?.payment_message || "Awaiting final Cashfree status",
      paid_at: success ? (payment.paid_at || new Date().toISOString()) : (payment.paid_at || null),
      updated_at: new Date().toISOString()
    })
  });
  if (status === "paid" && payment.booking_id) {
    const allPaid = await rest("taskbuddy_payment_orders?select=amount&booking_id=eq." + payment.booking_id + "&status=eq.paid");
    const walletPaidRows = await rest("customer_wallet_transactions?select=amount&booking_id=eq." + payment.booking_id + "&transaction_type=eq.service_debit&direction=eq.debit");
    const totalPaid = (allPaid || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0)
      + (walletPaidRows || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
    const bookingRows = await rest("bookings?select=estimated_total,advance_percent,service_category_id&id=eq." + payment.booking_id + "&limit=1");
    const booking = bookingRows?.[0];
    if (booking) {
      const cats = await rest("service_categories?select=slug&id=eq." + booking.service_category_id + "&limit=1");
      const advancePercent = /gift/.test(String(cats?.[0]?.slug || "")) ? 100 : Number(booking.advance_percent || 50);
      const total = Number(booking.estimated_total || 0);
      const paymentStatus = totalPaid >= total ? "paid" : totalPaid >= total * advancePercent / 100 ? "advance_paid" : "partially_paid";
      await rest("bookings?id=eq." + payment.booking_id, {
        method: "PATCH",
        headers: { "Prefer": "return=minimal" },
        body: JSON.stringify({ payment_status: paymentStatus, updated_at: new Date().toISOString() })
      });
    }
  }
  return { success: true, payment_status: success ? "SUCCESS" : amountMismatch || failed ? "FAILED" : pending ? "PENDING" : payment.status === "paid" ? "SUCCESS" : "PENDING", order_id: orderId, amount: payment.amount };
}
function base64(bytes: ArrayBuffer) {
  let binary = "";
  for (const b of new Uint8Array(bytes)) binary += String.fromCharCode(b);
  return btoa(binary);
}
async function verifyWebhook(raw: string, signature: string, timestamp: string) {
  if (!CASHFREE_CLIENT_SECRET || !signature || !timestamp) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(CASHFREE_CLIENT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(timestamp + raw));
  const expected = base64(digest);
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}
async function webhook(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-webhook-signature") || "";
  const timestamp = req.headers.get("x-webhook-timestamp") || "";
  if (!(await verifyWebhook(raw, signature, timestamp))) return new Response("Invalid signature", { status: 401 });
  const event = JSON.parse(raw);
  const orderId = String(event?.data?.order?.order_id || "");
  if (!orderId) return new Response("Missing order id", { status: 400 });
  await reconcileOrder(orderId);
  return new Response("OK", { status: 200 });
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);
  if (req.method === "POST" && url.searchParams.get("hook") === "1") {
    try { return await webhook(req); } catch (error) { return new Response(String((error as Error)?.message || "Webhook processing failed"), { status: 500 }); }
  }
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  try {
    const body = await req.json();
    if (body.action === "create_order") return json(await createOrder(req, body));
    if (body.action === "verify_order") {
      const user = await authenticate(req);
      const orderId = String(body.order_id || "");
      if (!/^tb_[a-f0-9]{28}$/i.test(orderId)) return json({ success: false, error: "Invalid payment order ID." }, 400);
      return json(await reconcileOrder(orderId, user.id));
    }
    return json({ success: false, error: "Unsupported action." }, 400);
  } catch (error) {
    const message = String((error as Error)?.message || "Payment request failed.");
    const missing = message.includes("credentials are not configured");
    return json({ success: false, error: message }, missing ? 503 : 400);
  }
});