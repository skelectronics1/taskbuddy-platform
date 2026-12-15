import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const MODE = "test";
const KEY_ID = Deno.env.get("RAZORPAY_TEST_KEY_ID") ?? "";
const KEY_SECRET = Deno.env.get("RAZORPAY_TEST_KEY_SECRET") ?? "";
const WEBHOOK_SECRET = Deno.env.get("RAZORPAY_TEST_WEBHOOK_SECRET") ?? "";
const API = "https://api.razorpay.com/v1";
const APP_URL = "https://taskbuddy-customer.pages.dev";
const allowedOrigins = new Set([
  "https://taskbuddy-customer.pages.dev",
  "https://taskbuddy-partner.pages.dev",
  "https://taskbuddy-platform.pages.dev",
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
]);
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "null",
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
});
const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: cors(origin) });
const serviceHeaders = () => ({
  apikey: SERVICE,
  Authorization: "Bearer " + SERVICE,
  "Content-Type": "application/json",
});
async function rest(path: string, init: RequestInit = {}) {
  if (!URL || !SERVICE) throw new Error("TaskBuddy payment database service is not configured.");
  const response = await fetch(URL + "/rest/v1/" + path, {
    ...init,
    headers: { ...serviceHeaders(), ...(init.headers || {}) },
  });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error(data?.message || data?.hint || data?.error || "TaskBuddy payment database request failed.");
  return data;
}
async function customer(req: Request) {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ") || !ANON) throw new Error("Sign in to your TaskBuddy Customer account.");
  const response = await fetch(URL + "/auth/v1/user", {
    headers: { apikey: ANON, Authorization: auth },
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
function basicAuth() {
  if (!KEY_ID || !KEY_SECRET) throw new Error("Razorpay TEST API credentials are not configured in Supabase Edge Function Secrets.");
  return "Basic " + btoa(KEY_ID + ":" + KEY_SECRET);
}
async function razorpay(path: string, init: RequestInit = {}) {
  const response = await fetch(API + path, {
    ...init,
    headers: {
      Authorization: basicAuth(),
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) {
    const description = data?.error?.description || data?.error?.reason || "Razorpay API request failed.";
    throw new Error(description);
  }
  return data;
}
function localOrderId() { return "tb_" + crypto.randomUUID().replaceAll("-", "").slice(0, 28); }
async function paymentSwitch() {
  const rows = await rest("taskbuddy_feature_controls?feature_key=eq.razorpay_payments&select=enabled&limit=1");
  if (rows?.[0]?.enabled !== true) throw new Error("RAZORPAY_DISABLED: Razorpay payments are currently disabled by Founder Admin.");
  if (MODE !== "test") throw new Error("RAZORPAY_MODE_INVALID: This Staging gateway is restricted to Test Mode.");
}
async function walletTopupSwitch() {
  const rows = await rest("taskbuddy_feature_controls?feature_key=eq.customer_wallet_topups&select=enabled&limit=1");
  if (rows?.[0]?.enabled !== true) throw new Error("WALLET_TOPUP_DISABLED: Customer Wallet top-ups are currently disabled by Founder Admin.");
}
async function createOrder(req: Request, body: any) {
  const user = await customer(req);
  await paymentSwitch();
  const bookingId = String(body.booking_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) throw new Error("A valid TaskBuddy booking is required.");
  const phone = String(user.phone ?? "").replace(/\D/g, "").slice(-10);
  if (phone.length !== 10) throw new Error("A verified 10-digit mobile number is required.");
  const rows = await rest("bookings?select=id,booking_number,customer_user_id,service_category_id,estimated_total,advance_percent,quote_approved_at,booking_status,payment_status&id=eq." + bookingId + "&customer_user_id=eq." + user.id + "&limit=1");
  const booking = rows?.[0];
  if (!booking) throw new Error("Booking not found for this Customer account.");
  if (booking.booking_status === "cancelled") throw new Error("Cancelled bookings cannot be paid.");
  const total = Number(booking.estimated_total || 0);
  if (!Number.isFinite(total) || total <= 0 || !booking.quote_approved_at) {
    throw new Error("The final TaskBuddy quote must be confirmed and approved before payment.");
  }
  const categories = await rest("service_categories?select=slug&id=eq." + booking.service_category_id + "&limit=1");
  const slug = String(categories?.[0]?.slug || "");
  const advancePercent = /gift/.test(slug) ? 100 : Number(booking.advance_percent || 50);
  const paidRows = await rest("taskbuddy_payment_orders?select=amount&booking_id=eq." + bookingId + "&status=eq.paid");
  const alreadyPaid = (paidRows || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
  const advanceDue = Math.max(0, total * advancePercent / 100 - alreadyPaid);
  const balanceDue = Math.max(0, total - alreadyPaid);
  const amount = Number((advanceDue > 0 ? advanceDue : balanceDue).toFixed(2));
  if (amount <= 0) throw new Error("This booking is already fully paid.");
  const purpose = advanceDue > 0 ? (advancePercent === 100 ? "booking_full" : "booking_advance") : "booking_balance";
  const existing = await rest("taskbuddy_payment_orders?select=order_id,gateway_order_id,amount&gateway=eq.razorpay&customer_user_id=eq." + user.id + "&booking_id=eq." + bookingId + "&purpose=eq." + purpose + "&status=eq.pending&order=created_at.desc&limit=1");
  if (existing?.[0]?.gateway_order_id && Math.abs(Number(existing[0].amount) - amount) < 0.01) {
    return {
      success: true, key_id: KEY_ID, order_id: existing[0].order_id,
      razorpay_order_id: existing[0].gateway_order_id,
      amount: Math.round(amount * 100), currency: "INR", purpose, reused: true,
    };
  }
  const localId = localOrderId();
  const created = await razorpay("/orders", {
    method: "POST",
    body: JSON.stringify({
      amount: Math.round(amount * 100),
      currency: "INR",
      receipt: localId,
      notes: {
        taskbuddy_order_id: localId,
        taskbuddy_booking_id: bookingId,
        taskbuddy_customer_id: user.id,
        taskbuddy_purpose: purpose,
        taskbuddy_booking_number: String(booking.booking_number),
      },
    }),
  });
  if (!created?.id || created.amount !== Math.round(amount * 100) || created.currency !== "INR") {
    throw new Error("Razorpay returned an invalid order response; no checkout was opened.");
  }
  await rest("taskbuddy_payment_orders", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      order_id: localId,
      gateway: "razorpay",
      gateway_order_id: created.id,
      booking_id: bookingId,
      customer_user_id: user.id,
      amount,
      currency: "INR",
      purpose,
      status: "pending",
      metadata: {
        environment: "live",
        advance_percent: advancePercent,
        booking_number: booking.booking_number,
        provider: "razorpay",
      },
    }),
  });
  return {
    success: true, key_id: KEY_ID, order_id: localId,
    razorpay_order_id: created.id, amount: created.amount,
    currency: created.currency, purpose,
  };
}
async function partner(req: Request) {
 const auth=req.headers.get("Authorization")||"";
 if(!auth.startsWith("Bearer ")||!ANON)throw new Error("Sign in to your TaskBuddy Partner account.");
 const response=await fetch(URL+"/auth/v1/user",{headers:{apikey:ANON,Authorization:auth}});
 if(!response.ok)throw new Error("Partner session is invalid or expired.");
 const user=await response.json();
 const roles=Array.isArray(user.app_metadata?.taskbuddy_roles)?user.app_metadata.taskbuddy_roles:[user.app_metadata?.taskbuddy_role];
 if(!roles.includes("partner")||user.user_metadata?.taskbuddy_app!=="partner")throw new Error("Only an authenticated TaskBuddy Partner can use this service.");
 return user;
}
async function partnerCashRefillSwitch(){
 const rows=await rest("taskbuddy_feature_controls?feature_key=eq.partner_cash_refills&select=enabled&limit=1");
 if(rows?.[0]?.enabled!==true)throw new Error("CASH_REFILL_DISABLED: Partner Cash Limit refills are currently disabled by Founder Admin.");
}
async function createPartnerCashRefill(req: Request, body: any) {
 const user=await partner(req);await paymentSwitch();await partnerCashRefillSwitch();
 const amount=Number(body.amount_rupees),amountPaise=Math.round(amount*100);
 if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(amountPaise)||Math.abs(amount*100-amountPaise)>0.0001)throw new Error("Enter a valid refill amount in rupees.");
 const limits=await rest("taskbuddy_partner_cash_limits?select=collected_cash_outstanding_paise&partner_user_id=eq."+user.id+"&limit=1");
 const outstanding=Number(limits?.[0]?.collected_cash_outstanding_paise||0);
 if(outstanding<=0||amountPaise>outstanding)throw new Error("Refill amount cannot exceed your outstanding TaskBuddy dues of ₹"+(outstanding/100).toFixed(2)+".");
 const key=String(body.idempotency_key||crypto.randomUUID());if(key.length<12||key.length>120)throw new Error("Invalid refill request reference.");
 const existing=await rest("taskbuddy_partner_cash_refills?select=id,amount_paise,gateway_order_id&partner_user_id=eq."+user.id+"&refill_method=eq.razorpay&status=eq.submitted&metadata->>client_idempotency_key=eq."+encodeURIComponent(key)+"&limit=1");
 if(existing?.[0]?.gateway_order_id&&Number(existing[0].amount_paise)===amountPaise)return {success:true,key_id:KEY_ID,refill_id:existing[0].id,razorpay_order_id:existing[0].gateway_order_id,amount:amountPaise,currency:"INR",reused:true,mode:MODE};
 const created=await rest("taskbuddy_partner_cash_refills",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({partner_user_id:user.id,amount_paise:amountPaise,refill_method:"razorpay",status:"submitted",idempotency_key:"partner-refill:"+key,metadata:{provider:"razorpay",environment:MODE,client_idempotency_key:key}})});
 const refill=created?.[0];if(!refill?.id)throw new Error("TaskBuddy could not create the refill record.");
 try{
  const order=await razorpay("/orders",{method:"POST",body:JSON.stringify({amount:amountPaise,currency:"INR",receipt:String(refill.id).replaceAll("-","").slice(0,40),notes:{taskbuddy_refill_id:refill.id,taskbuddy_partner_id:user.id,taskbuddy_purpose:"partner_cash_refill",taskbuddy_environment:MODE}})});
  if(!order?.id||order.amount!==amountPaise||order.currency!=="INR")throw new Error("Razorpay returned an invalid refill order.");
  await rest("taskbuddy_partner_cash_refills?id=eq."+refill.id,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({gateway:"razorpay",gateway_order_id:order.id})});
  return {success:true,key_id:KEY_ID,refill_id:refill.id,razorpay_order_id:order.id,amount:order.amount,currency:"INR",mode:MODE};
 }catch(error){await rest("taskbuddy_partner_cash_refills?id=eq."+refill.id,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:"rejected",rejection_reason:"Razorpay order creation failed"})});throw error;}
}
async function applyCapturedPartnerCashRefill(refillId:string,paymentId:string,expectedPartnerId?:string){
 const rows=await rest("taskbuddy_partner_cash_refills?select=*&id=eq."+encodeURIComponent(refillId)+"&refill_method=eq.razorpay&limit=1");
 const refill=rows?.[0];if(!refill)throw new Error("TaskBuddy Partner Cash refill was not found.");
 if(expectedPartnerId&&refill.partner_user_id!==expectedPartnerId)throw new Error("This Cash refill does not belong to your Partner account.");
 if(refill.status==="verified"&&refill.gateway_payment_id===paymentId)return {success:true,payment_status:"captured",refill_id:refill.id,amount:refill.amount_paise};
 if(!refill.gateway_order_id||!["submitted","under_review"].includes(refill.status))throw new Error("This Cash refill is not awaiting payment.");
 const payment=await razorpay("/payments/"+encodeURIComponent(paymentId),{method:"GET"});
 if(payment.order_id!==refill.gateway_order_id||Number(payment.amount)!==Number(refill.amount_paise)||payment.currency!=="INR")throw new Error("Razorpay payment does not match the Partner Cash refill.");
 let verified=payment;if(payment.status==="authorized")verified=await razorpay("/payments/"+encodeURIComponent(paymentId)+"/capture",{method:"POST",body:JSON.stringify({amount:payment.amount,currency:"INR"})});
 if(verified.status!=="captured")return {success:false,payment_status:verified.status||"pending",refill_id:refill.id};
 await rest("taskbuddy_partner_cash_refills?id=eq."+refill.id+"&status=neq.verified",{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:"verified",gateway:"razorpay",gateway_payment_id:paymentId,gateway_payment_method:verified.method||"razorpay",verified_at:new Date().toISOString(),metadata:{...(refill.metadata||{}),verified_environment:MODE}})});
 return {success:true,payment_status:"captured",refill_id:refill.id,amount:refill.amount_paise};
}
async function verifyPartnerCashRefill(req:Request,body:any){
 const user=await partner(req),refillId=String(body.refill_id||""),orderId=String(body.razorpay_order_id||""),paymentId=String(body.razorpay_payment_id||""),signature=String(body.razorpay_signature||"");
 if(!/^[0-9a-f-]{36}$/i.test(refillId)||!orderId.startsWith("order_")||!paymentId.startsWith("pay_")||!signature)throw new Error("Razorpay Cash refill response is incomplete.");
 const rows=await rest("taskbuddy_partner_cash_refills?select=gateway_order_id&partner_user_id=eq."+user.id+"&id=eq."+refillId+"&limit=1");
 if(!rows?.[0]||rows[0].gateway_order_id!==orderId)throw new Error("Razorpay order does not match your Cash refill.");
 const expected=await hmacHex(KEY_SECRET,orderId+"|"+paymentId);
 if(!constantTimeEqual(expected,signature.toLowerCase()))throw new Error("Razorpay Cash refill signature verification failed.");
 return await applyCapturedPartnerCashRefill(refillId,paymentId,user.id);
}
async function bookingActor(req:Request){
 try{return {user:await customer(req),role:"customer"};}
 catch{return {user:await partner(req),role:"partner"};}
}
async function createBookingQr(req:Request,body:any){
 const actor=await bookingActor(req);await paymentSwitch();
 const qrFlags=await rest("taskbuddy_feature_controls?feature_key=eq.razorpay_qr_payments&select=enabled&limit=1");
 if(qrFlags?.[0]?.enabled!==true)throw new Error("QR_PAYMENTS_DISABLED: Booking QR payments are currently paused by Founder Admin.");
 const bookingId=String(body.booking_id||"");
 if(!/^[0-9a-f-]{36}$/i.test(bookingId))throw new Error("A valid TaskBuddy booking is required.");
 const rows=await rest("bookings?select=id,booking_number,customer_user_id,partner_user_id,booking_status,payment_status,estimated_total,advance_percent,quote_approved_at&id=eq."+bookingId+"&limit=1");
 const booking=rows?.[0];if(!booking)throw new Error("TaskBuddy booking not found.");
 if(actor.role==="customer"&&booking.customer_user_id!==actor.user.id)throw new Error("This booking does not belong to your Customer account.");
 if(actor.role==="partner"&&booking.partner_user_id!==actor.user.id)throw new Error("This booking is not assigned to your Partner account.");
 if(booking.booking_status!=="completed")throw new Error("Final balance QR is available only after the booking is completed.");
 if(!booking.quote_approved_at)throw new Error("The final booking quote has not been approved.");
 const total=Math.round(Number(booking.estimated_total||0)*100);
 const [payments,walletDebits]=await Promise.all([
  rest("taskbuddy_payment_orders?select=amount&booking_id=eq."+bookingId+"&status=eq.paid"),
  rest("taskbuddy_customer_wallet_ledger?select=amount_paise&booking_id=eq."+bookingId+"&customer_user_id=eq."+booking.customer_user_id+"&entry_type=eq.booking_debit&direction=eq.debit&status=eq.posted")
 ]);
 const paidGateway=(payments||[]).reduce((n:any,x:any)=>n+Math.round(Number(x.amount||0)*100),0);
 const paidWallet=(walletDebits||[]).reduce((n:any,x:any)=>n+Number(x.amount_paise||0),0);
 const due=Math.max(0,total-paidGateway-paidWallet);
 if(due<=0)throw new Error("This booking has no remaining balance to collect.");
 const active=await rest("taskbuddy_payment_qr_sessions?select=id,gateway_qr_code_id,amount_paise,image_url,expires_at&booking_id=eq."+bookingId+"&status=eq.active&limit=1");
 if(active?.[0]?.gateway_qr_code_id&&new Date(active[0].expires_at).getTime()>Date.now()&&Number(active[0].amount_paise)===due){
  return {success:true,session_id:active[0].id,qr_code_id:active[0].gateway_qr_code_id,image_url:active[0].image_url,amount:due,currency:"INR",expires_at:active[0].expires_at,reused:true};
 }
 for(const old of (active||[])){
  try{await razorpay("/payments/qr_codes/"+encodeURIComponent(old.gateway_qr_code_id)+"/close",{method:"POST",body:"{}"});}catch{}
  await rest("taskbuddy_payment_qr_sessions?id=eq."+old.id+"&status=eq.active",{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:"closed"})});
 }
 const expiry=new Date(Date.now()+5*60*1000).toISOString();
 const local=await rest("taskbuddy_payment_qr_sessions",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({
  booking_id:bookingId,customer_user_id:booking.customer_user_id,partner_user_id:booking.partner_user_id,
  created_by:actor.user.id,creator_role:actor.role,gateway:"razorpay",amount_paise:due,currency:"INR",
  status:"creating",expires_at:expiry,idempotency_key:"booking-qr:"+crypto.randomUUID(),
  metadata:{purpose:"booking_balance",environment:MODE,expiry_seconds:300}
 })});
 const session=local?.[0];if(!session?.id)throw new Error("TaskBuddy could not create the QR session.");
 const closeBy=Math.floor(new Date(session.created_at||Date.now()).getTime()/1000)+300;
 const expiresAt=new Date(closeBy*1000).toISOString();
 try{
  const qr=await razorpay("/payments/qr_codes",{method:"POST",body:JSON.stringify({
   type:"upi",name:"TaskBuddy Booking #"+booking.booking_number,usage:"single_use",
   fixed_amount:true,payment_amount:due,description:"TaskBuddy booking balance #"+booking.booking_number,
   close_by:closeBy,
   notes:{taskbuddy_qr_session_id:session.id,taskbuddy_booking_id:bookingId,taskbuddy_customer_id:booking.customer_user_id,taskbuddy_environment:MODE}
  })});
  if(!qr?.id||!qr?.image_url)throw new Error("Razorpay QR API did not return a usable one-time QR.");
  await rest("taskbuddy_payment_qr_sessions?id=eq."+session.id,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({gateway_qr_code_id:qr.id,image_url:qr.image_url,status:"active",expires_at:expiresAt})});
  return {success:true,session_id:session.id,qr_code_id:qr.id,image_url:qr.image_url,amount:due,currency:"INR",expires_at:expiresAt,reused:false};
 }catch(error){
  await rest("taskbuddy_payment_qr_sessions?id=eq."+session.id,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:"failed"})});
  throw error;
 }
}
async function applyCreditedBookingQr(qrCodeId:string,paymentId:string){
 const sessions=await rest("taskbuddy_payment_qr_sessions?select=id,amount_paise,status&gateway=eq.razorpay&gateway_qr_code_id=eq."+encodeURIComponent(qrCodeId)+"&limit=1");
 const session=sessions?.[0];if(!session)throw new Error("Razorpay QR payment has no matching TaskBuddy QR session.");
 const payment=await razorpay("/payments/"+encodeURIComponent(paymentId),{method:"GET"});
 if(payment.status!=="captured"||Number(payment.amount)!==Number(session.amount_paise)||payment.currency!=="INR")throw new Error("Razorpay QR payment amount or capture status does not match TaskBuddy.");
 return await rest("/rpc/taskbuddy_apply_razorpay_qr_payment",{method:"POST",body:JSON.stringify({p_session_id:session.id,p_gateway_payment_id:paymentId,p_payment_method:payment.method||"upi"})});
}
async function createWalletTopup(req: Request, body: any) {
  const user = await customer(req);
  await paymentSwitch();
  await walletTopupSwitch();
  const amount = Number(body.amount_rupees);
  const amountPaise = Math.round(amount * 100);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(amountPaise) ||
      Math.abs(amount * 100 - amountPaise) > 0.0001) {
    throw new Error("Enter a valid wallet top-up amount in rupees, up to two decimal places.");
  }
  const existing = await rest("taskbuddy_payment_orders?select=order_id,gateway_order_id,amount&gateway=eq.razorpay&customer_user_id=eq." + user.id + "&purpose=eq.wallet_topup&status=eq.pending&order=created_at.desc&limit=1");
  if (existing?.[0]?.gateway_order_id && Math.abs(Number(existing[0].amount) - amount) < 0.001) {
    return { success: true, key_id: KEY_ID, order_id: existing[0].order_id,
      razorpay_order_id: existing[0].gateway_order_id, amount: amountPaise,
      currency: "INR", purpose: "wallet_topup", reused: true, mode: MODE };
  }
  const localId = localOrderId();
  const created = await razorpay("/orders", {
    method: "POST",
    body: JSON.stringify({
      amount: amountPaise, currency: "INR", receipt: localId,
      notes: { taskbuddy_order_id: localId, taskbuddy_customer_id: user.id,
        taskbuddy_purpose: "wallet_topup", taskbuddy_environment: MODE },
    }),
  });
  if (!created?.id || created.amount !== amountPaise || created.currency !== "INR") {
    throw new Error("Razorpay returned an invalid wallet top-up order; checkout was not opened.");
  }
  await rest("taskbuddy_payment_orders", {
    method: "POST", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      order_id: localId, gateway: "razorpay", gateway_order_id: created.id,
      booking_id: null, customer_user_id: user.id, amount, currency: "INR",
      purpose: "wallet_topup", status: "pending",
      metadata: { environment: MODE, provider: "razorpay", wallet_topup: true },
    }),
  });
  return { success: true, key_id: KEY_ID, order_id: localId,
    razorpay_order_id: created.id, amount: created.amount,
    currency: created.currency, purpose: "wallet_topup", mode: MODE };
}

async function hmacHex(secret: string, value: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}
async function applyCapturedPayment(localId: string, paymentId: string, expectedUserId?: string) {
  const rows = await rest("taskbuddy_payment_orders?select=*&order_id=eq." + encodeURIComponent(localId) + "&gateway=eq.razorpay&limit=1");
  const local = rows?.[0];
  if (!local) throw new Error("TaskBuddy Razorpay order was not found.");
  if (expectedUserId && local.customer_user_id !== expectedUserId) throw new Error("This payment order does not belong to your account.");
  if (!local.gateway_order_id) throw new Error("Razorpay order reference is missing.");
  const payment = await razorpay("/payments/" + encodeURIComponent(paymentId), { method: "GET" });
  if (payment.order_id !== local.gateway_order_id ||
      Number(payment.amount) !== Math.round(Number(local.amount) * 100) ||
      payment.currency !== "INR") {
    throw new Error("Razorpay payment details do not match the TaskBuddy order. Payment was not confirmed.");
  }
  let verified = payment;
  if (payment.status === "authorized") {
    verified = await razorpay("/payments/" + encodeURIComponent(paymentId) + "/capture", {
      method: "POST",
      body: JSON.stringify({ amount: payment.amount, currency: "INR" }),
    });
  }
  if (verified.status !== "captured") {
    return { success: false, payment_status: verified.status || "pending", order_id: localId };
  }
  if (local.status !== "paid") {
    await rest("taskbuddy_payment_orders?order_id=eq." + encodeURIComponent(localId) + "&gateway=eq.razorpay&status=neq.paid", {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        status: "paid",
        gateway_payment_id: paymentId,
        gateway_payment_method: verified.method || null,
        payment_status_detail: "Razorpay payment captured and server-verified",
        paid_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    });
  }
  if (local.booking_id) {
    const allPaid = await rest("taskbuddy_payment_orders?select=amount&booking_id=eq." + local.booking_id + "&status=eq.paid");
    const totalPaid = (allPaid || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
    const bookingRows = await rest("bookings?select=estimated_total,advance_percent,service_category_id&id=eq." + local.booking_id + "&limit=1");
    const booking = bookingRows?.[0];
    if (booking) {
      const cats = await rest("service_categories?select=slug&id=eq." + booking.service_category_id + "&limit=1");
      const percent = /gift/.test(String(cats?.[0]?.slug || "")) ? 100 : Number(booking.advance_percent || 50);
      const total = Number(booking.estimated_total || 0);
      const paymentStatus = totalPaid >= total ? "paid" : totalPaid >= total * percent / 100 ? "advance_paid" : "partially_paid";
      await rest("bookings?id=eq." + local.booking_id, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ payment_status: paymentStatus, updated_at: new Date().toISOString() }),
      });
    }
  }
  return { success: true, payment_status: "captured", order_id: localId, amount: local.amount, currency: "INR" };
}
async function verifyOrder(req: Request, body: any) {
  const user = await customer(req);
  const localId = String(body.order_id ?? "");
  const razorpayOrderId = String(body.razorpay_order_id ?? "");
  const paymentId = String(body.razorpay_payment_id ?? "");
  const signature = String(body.razorpay_signature ?? "");
  if (!/^tb_[a-f0-9]{28}$/i.test(localId) || !razorpayOrderId.startsWith("order_") || !paymentId.startsWith("pay_") || !signature) {
    throw new Error("Razorpay checkout response is incomplete.");
  }
  const rows = await rest("taskbuddy_payment_orders?select=gateway_order_id&order_id=eq." + encodeURIComponent(localId) + "&gateway=eq.razorpay&customer_user_id=eq." + user.id + "&limit=1");
  if (!rows?.[0] || rows[0].gateway_order_id !== razorpayOrderId) throw new Error("Razorpay order does not match your TaskBuddy booking.");
  const expected = await hmacHex(KEY_SECRET, razorpayOrderId + "|" + paymentId);
  if (!constantTimeEqual(expected, signature.toLowerCase())) throw new Error("Razorpay payment signature verification failed.");
  return await applyCapturedPayment(localId, paymentId, user.id);
}
async function webhook(req: Request) {
  if (!WEBHOOK_SECRET) return new Response("Razorpay webhook secret is not configured.", { status: 503 });
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const expected = await hmacHex(WEBHOOK_SECRET, raw);
  if (!constantTimeEqual(expected, signature.toLowerCase())) return new Response("Invalid Razorpay webhook signature.", { status: 401 });
  const event = JSON.parse(raw);
  const eventId = req.headers.get("x-razorpay-event-id") || await hmacHex(WEBHOOK_SECRET, raw);
  const eventType = String(event?.event || "unknown");
  const digest = await hmacHex(WEBHOOK_SECRET, raw);
  const prior = await rest("taskbuddy_payment_webhook_events?select=processing_status&gateway=eq.razorpay&event_id=eq." + encodeURIComponent(eventId) + "&limit=1");
  if (prior?.[0]?.processing_status === "processed") return new Response("OK", { status: 200 });
  await rest("taskbuddy_payment_webhook_events", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({
      gateway: "razorpay",
      event_id: eventId,
      event_type: eventType,
      payload_sha256: digest,
      processing_status: "received",
    }),
  });
  const payment = event?.payload?.payment?.entity;
  const order = event?.payload?.order?.entity;
  const razorpayOrderId = String(payment?.order_id || order?.id || "");
  if(eventType==="qr_code.credited"){
    const qrCodeId=String(event?.payload?.qr_code?.entity?.id||"");
    const qrPaymentId=String(event?.payload?.payment?.entity?.id||"");
    if(!qrCodeId||!qrPaymentId)throw new Error("Razorpay QR credited event is missing QR or payment reference.");
    await applyCreditedBookingQr(qrCodeId,qrPaymentId);
  } else if (eventType === "payment.captured" || eventType === "order.paid") {
    if (!payment?.id || !razorpayOrderId) return new Response("Payment event is missing required identifiers.", { status: 400 });
    const rows = await rest("taskbuddy_payment_orders?select=order_id&gateway=eq.razorpay&gateway_order_id=eq." + encodeURIComponent(razorpayOrderId) + "&limit=1");
    if (rows?.[0]?.order_id) await applyCapturedPayment(rows[0].order_id, String(payment.id));
    else {
      const refillRows=await rest("taskbuddy_partner_cash_refills?select=id&gateway=eq.razorpay&gateway_order_id=eq."+encodeURIComponent(razorpayOrderId)+"&refill_method=eq.razorpay&limit=1");
      if(!refillRows?.[0]?.id)throw new Error("Captured Razorpay payment has no matching TaskBuddy order or Partner Cash refill; webhook will be retried.");
      await applyCapturedPartnerCashRefill(refillRows[0].id,String(payment.id));
    }
  } else if (eventType === "payment.failed" && payment?.order_id) {
    const rows = await rest("taskbuddy_payment_orders?select=order_id&gateway=eq.razorpay&gateway_order_id=eq." + encodeURIComponent(payment.order_id) + "&status=eq.pending&limit=1");
    if (rows?.[0]?.order_id) {
      await rest("taskbuddy_payment_orders?order_id=eq." + encodeURIComponent(rows[0].order_id) + "&gateway=eq.razorpay&status=eq.pending", {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "failed", payment_status_detail: "Razorpay reported payment.failed", updated_at: new Date().toISOString() }),
      });
    }
  }
  await rest("taskbuddy_payment_webhook_events?gateway=eq.razorpay&event_id=eq." + encodeURIComponent(eventId), {
    method: "PATCH", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ processing_status: "processed", processed_at: new Date().toISOString() }),
  });
  return new Response("OK", { status: 200 });
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  const url = new URL(req.url);
  if (req.method === "POST" && url.searchParams.get("hook") === "1") {
    try { return await webhook(req); }
    catch (error) { console.error("[taskbuddy-razorpay-payments:webhook]", error); return new Response("Webhook processing failed.", { status: 500 }); }
  }
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405, origin);
  try {
    const body = await req.json();
    if (body.action === "create_order") return json(await createOrder(req, body), 200, origin);
    if (body.action === "create_wallet_topup") return json(await createWalletTopup(req, body), 200, origin);
    if (body.action === "create_cash_refill") return json(await createPartnerCashRefill(req, body), 200, origin);
    if (body.action === "create_booking_qr") return json(await createBookingQr(req, body), 200, origin);
    if (body.action === "verify_cash_refill") return json(await verifyPartnerCashRefill(req, body), 200, origin);
    if (body.action === "verify_order") return json(await verifyOrder(req, body), 200, origin);
    return json({ success: false, error: "Unsupported payment action." }, 400, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "TaskBuddy payment request failed.";
    const status = message.includes("session") || message.includes("Sign in") ? 401 :
      message.includes("RAZORPAY_DISABLED") ? 403 :
      message.includes("credentials are not configured") ? 503 : 400;
    return json({ success: false, error: message }, status, origin);
  }
});
