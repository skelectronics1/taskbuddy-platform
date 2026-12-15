import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = new Set([
  "https://taskbuddy-founder-private.pages.dev",
  "https://taskbuddy-customer.pages.dev",
  "https://taskbuddy-partner.pages.dev",
  "https://taskbuddy-platform.pages.dev",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
]);
const DEPARTMENTS: Record<string, string[]> = {
  customer_care: ["customers.read", "support.read"],
  partner_operations: ["partners.read"],
  booking_operations: ["bookings.read"],
  kyc: ["kyc.read"],
  services_areas: ["services.read"],
  finance: ["finance.read"],
  reports: ["reports.read"],
  technical_operations: ["diagnostics.read"],
  security_audit: ["security.read"],
};
const LOGIN_ID = /^[a-z0-9][a-z0-9._-]{3,31}$/;
const normalize = (v: unknown) => String(v ?? "").trim().toLowerCase();
function cors(origin: string | null) {
  const allowed = !origin || ORIGINS.has(origin) ||
    /^https:\/\/[a-z0-9-]+\.taskbuddy-platform\.pages\.dev$/.test(origin) ||
    /^https:\/\/[a-z0-9-]+\.taskbuddy-founder-private\.pages\.dev$/.test(origin);
  return {
    allowed,
    headers: {
      "Access-Control-Allow-Origin": origin && allowed ? origin : "https://taskbuddy-founder-private.pages.dev",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
    },
  };
}
function response(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  const c = cors(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: c.headers });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405, c.headers);
  if (!c.allowed) return response({ error: "Origin not allowed" }, 403, c.headers);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const authorization = req.headers.get("Authorization");
    if (!url || !anon || !service || !authorization?.startsWith("Bearer ")) {
      return response({ error: "Authenticated Founder session required." }, 401, c.headers);
    }
    const auth = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const token = authorization.slice(7);
    const { data: authData, error: authError } = await auth.auth.getUser(token);
    const caller = authData.user;
    if (authError || !caller) return response({ error: "Authenticated Admin session required." }, 401, c.headers);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");
    const role = String(caller.app_metadata?.taskbuddy_role ?? "");
    const permissions = Array.isArray(caller.app_metadata?.taskbuddy_permissions) ? caller.app_metadata.taskbuddy_permissions : [];

    if (action === "finance") {
      if (role !== "admin" && !(role === "department_admin" && caller.app_metadata?.taskbuddy_admin_status === "active" && permissions.includes("finance.read"))) {
        return response({ error: "Finance permission required." }, 403, c.headers);
      }
      const { data: ledger, error: ledgerError } = await admin.from("taskbuddy_finance_ledger")
        .select("id,booking_id,partner_user_id,entry_type,direction,amount,currency,status,external_reference,description,created_at")
        .order("created_at", { ascending: false }).limit(5000);
      if (ledgerError) throw ledgerError;
      const entries = ledger ?? [];
      const sum = (types: string[], direction: string) => entries
        .filter((row) => types.includes(row.entry_type) && row.direction === direction && row.status === "recorded")
        .reduce((total, row) => total + Number(row.amount ?? 0), 0);
      const summary = {
        ledger_entries: entries.length,
        recorded_credits: sum(["customer_payment","platform_fee","partner_earning","adjustment"],"credit"),
        recorded_debits: sum(["refund","payout","adjustment"],"debit"),
        pending_entries: entries.filter((row) => row.status === "pending").length,
      };
      return response({
        success: true,
        summary,
        entries: role === "admin" ? entries.slice(0, 200) : [],
      }, 200, c.headers);
    }

    if (action === "reports") {
      if (role !== "admin" && !(role === "department_admin" && caller.app_metadata?.taskbuddy_admin_status === "active" && permissions.includes("reports.read"))) {
        return response({ error: "Reports permission required." }, 403, c.headers);
      }
      const names = [["Customers","customer_profiles"],["Partners","partner_profiles"],["Bookings","bookings"],["Support tickets","support_tickets"],["Services","service_categories"],["Service areas","service_areas"],["KYC submissions","partner_kyc_submissions"],["Finance ledger entries","taskbuddy_finance_ledger"]];
      const totals = await Promise.all(names.map(async ([metric, table]) => {
        const { count, error } = await admin.from(table).select("*", { count: "exact", head: true });
        if (error) throw error;
        return { metric, total: count ?? 0 };
      }));
      if (role === "department_admin") return response({ success: true, totals }, 200, c.headers);
      const [bookingRows, kycRows, approvalRows] = await Promise.all([
        admin.from("bookings").select("booking_status,payment_status").limit(5000),
        admin.from("partner_identity_verifications").select("status").limit(5000),
        admin.from("taskbuddy_founder_approvals").select("status").limit(5000),
      ]);
      for (const result of [bookingRows, kycRows, approvalRows]) if (result.error) throw result.error;
      const bookings = bookingRows.data ?? [];
      const kycs = kycRows.data ?? [];
      const approvals = approvalRows.data ?? [];
      const statusStats = [
        { metric: "Completed bookings", total: bookings.filter((row) => row.booking_status === "completed").length },
        { metric: "Cancelled bookings", total: bookings.filter((row) => row.booking_status === "cancelled").length },
        { metric: "Payment marked paid", total: bookings.filter((row) => row.payment_status === "paid").length },
        { metric: "KYC verified", total: kycs.filter((row) => row.status === "verified").length },
        { metric: "KYC pending", total: kycs.filter((row) => ["not_started","consent_pending","otp_pending","provider_processing","needs_admin_review"].includes(row.status)).length },
        { metric: "Approvals pending", total: approvals.filter((row) => row.status === "pending").length },
      ];
      return response({ success: true, totals, status_stats: statusStats }, 200, c.headers);
    }


    if (action === "directory_search") {
      const accountType = String(body.account_type ?? "");
      if (!["customer", "partner"].includes(accountType)) return response({ error: "Choose Customer or Partner." }, 400, c.headers);
      const requiredPermission = accountType === "customer" ? "customers.read" : "partners.read";
      if (role !== "admin" && !(role === "department_admin" && caller.app_metadata?.taskbuddy_admin_status === "active" && permissions.includes(requiredPermission))) {
        return response({ error: "Directory permission required." }, 403, c.headers);
      }
      const query = normalize(body.query).replace(/[^\p{L}\p{N}@.+ _-]/gu, "").slice(0, 100);
      if (query.length < 2) return response({ error: "Enter at least 2 characters to search." }, 400, c.headers);
      let profileRows: any[] = [];
      if (accountType === "customer") {
        const [first, last] = await Promise.all([
          admin.from("customer_profiles").select(role === "admin" ? "user_id,first_name,last_name,date_of_birth,created_at" : "user_id,first_name,last_name,created_at").ilike("first_name", "%" + query + "%").limit(50),
          admin.from("customer_profiles").select(role === "admin" ? "user_id,first_name,last_name,date_of_birth,created_at" : "user_id,first_name,last_name,created_at").ilike("last_name", "%" + query + "%").limit(50),
        ]);
        if (first.error) throw first.error;
        if (last.error) throw last.error;
        profileRows = [...(first.data ?? []), ...(last.data ?? [])];
      } else {
        const { data, error } = await admin.from("partner_profiles").select("user_id,display_name,city,state,onboarding_status,availability_status,vehicle_type,pet_care_opt_in,created_at").ilike("display_name", "%" + query + "%").limit(50);
        if (error) throw error;
        profileRows = data ?? [];
      }
      const profileMap = new Map<string, any>();
      for (const row of profileRows) profileMap.set(row.user_id, row);
      const authMatches = new Map<string, any>();
      let truncated = false;
      if (/^[0-9a-f-]{36}$/i.test(query)) {
        const { data, error } = await admin.auth.admin.getUserById(query);
        if (!error && data?.user) authMatches.set(data.user.id, data.user);
      } else {
        for (let page = 1; page <= 20; page++) {
          const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
          if (error) throw error;
          const batch = data?.users ?? [];
          for (const u of batch) {
            const meta = u.user_metadata ?? {};
            const haystack = [u.id, u.email, u.phone, meta.display_name, meta.first_name, meta.last_name, meta.name].map((v) => String(v ?? "").toLowerCase()).join(" ");
            if (haystack.includes(query)) authMatches.set(u.id, u);
          }
          if (batch.length < 1000) break;
          if (page === 20) truncated = true;
        }
      }
      const ids = new Set<string>([...profileMap.keys(), ...authMatches.keys()]);
      const results: any[] = [];
      for (const id of ids) {
        let u = authMatches.get(id);
        if (!u) {
          const { data, error } = await admin.auth.admin.getUserById(id);
          if (error || !data?.user) continue;
          u = data.user;
        }
        const roles = Array.isArray(u.app_metadata?.taskbuddy_roles) ? u.app_metadata.taskbuddy_roles : [];
        const primaryRole = String(u.app_metadata?.taskbuddy_role ?? "");
        const hasRole = roles.includes(accountType) || primaryRole === accountType || profileMap.has(id);
        if (!hasRole) continue;
        const meta = u.user_metadata ?? {};
        const profile = profileMap.get(id) ?? null;
        const email = String(u.email ?? "");
        const phone = String(u.phone ?? "");
        const isSuperAdmin = role === "admin";
        results.push({
          user_id: id,
          account_type: accountType,
          display_name: accountType === "customer" ? [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || meta.display_name || meta.name || "" : profile?.display_name || meta.display_name || meta.name || "",
          email: isSuperAdmin ? email : (email.includes("@") ? email[0] + "***@" + email.split("@").pop() : ""),
          phone: isSuperAdmin ? phone : (phone.length >= 4 ? "******" + phone.slice(-4) : ""),
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at ?? null,
          email_confirmed: !!u.email_confirmed_at,
          phone_confirmed: !!u.phone_confirmed_at,
          account_status: String(u.app_metadata?.taskbuddy_account_status ?? (u.banned_until && new Date(u.banned_until).getTime() > Date.now() ? "suspended" : "active")),
          profile,
        });
      }
      results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
      return response({ success: true, results: results.slice(0, 50), truncated }, 200, c.headers);
    }

    if (action === "directory_detail") {
      const userId = String(body.user_id ?? "");
      const accountType = String(body.account_type ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(userId) || !["customer", "partner"].includes(accountType)) return response({ error: "Invalid account selection." }, 400, c.headers);
      const requiredPermission = accountType === "customer" ? "customers.read" : "partners.read";
      if (role !== "admin" && !(role === "department_admin" && caller.app_metadata?.taskbuddy_admin_status === "active" && permissions.includes(requiredPermission))) {
        return response({ error: "Directory permission required." }, 403, c.headers);
      }
      const { data: authResult, error: authError } = await admin.auth.admin.getUserById(userId);
      if (authError || !authResult?.user) return response({ error: "Account not found." }, 404, c.headers);
      const target = authResult.user;
      const roles = Array.isArray(target.app_metadata?.taskbuddy_roles) ? target.app_metadata.taskbuddy_roles : [];
      const primaryRole = String(target.app_metadata?.taskbuddy_role ?? "");
      const { data: profile, error: profileError } = accountType === "customer"
        ? await admin.from("customer_profiles").select(role === "admin" ? "user_id,first_name,last_name,date_of_birth,created_at,updated_at" : "user_id,first_name,last_name,created_at,updated_at").eq("user_id", userId).maybeSingle()
        : await admin.from("partner_profiles").select("user_id,display_name,city,state,onboarding_status,availability_status,pet_care_opt_in,vehicle_type,created_at,updated_at").eq("user_id", userId).maybeSingle();
      if (profileError) throw profileError;
      if (!profile && !roles.includes(accountType) && primaryRole !== accountType) return response({ error: "Account does not belong to the selected directory." }, 404, c.headers);

      const summary = {
        user_id: userId,
        email: role === "admin" ? target.email ?? null : (target.email ? String(target.email)[0] + "***@" + String(target.email).split("@").pop() : null),
        phone: role === "admin" ? target.phone ?? null : (target.phone ? "******" + String(target.phone).slice(-4) : null),
        created_at: target.created_at,
        last_sign_in_at: target.last_sign_in_at ?? null,
        email_confirmed_at: target.email_confirmed_at ?? null,
        phone_confirmed_at: target.phone_confirmed_at ?? null,
        roles: roles.length ? roles : (primaryRole ? [primaryRole] : []),
        account_status: String(target.app_metadata?.taskbuddy_account_status ?? (target.banned_until && new Date(target.banned_until).getTime() > Date.now() ? "suspended" : "active")),
      };
      if (role === "department_admin") {
        const supportAllowed = permissions.includes("support.read");
        if (accountType === "customer") {
          const supportResult = supportAllowed
            ? await admin.from("support_tickets").select("id,subject,description,status,priority,booking_id,created_at,updated_at").eq("requester_user_id", userId).order("created_at", { ascending: false }).limit(50)
            : { data: [], error: null };
          if (supportResult.error) throw supportResult.error;
          return response({ success: true, user: summary, profile, support_tickets: supportResult.data ?? [], addresses: [], bookings: [], payments: [], feedback: [] }, 200, c.headers);
        }
        const [skillsRes, docsRes, serviceLinksRes, areaLinksRes] = await Promise.all([
          admin.from("partner_basic_skill_declarations").select("skill_key,can_perform").eq("partner_user_id", userId),
          admin.from("partner_skill_documents").select("skill_name,document_type,status,admin_note,submitted_at").eq("partner_user_id", userId).order("submitted_at", { ascending: false }).limit(50),
          admin.from("partner_service_categories").select("service_category_id").eq("partner_user_id", userId),
          admin.from("partner_service_areas").select("service_area_id").eq("partner_user_id", userId),
        ]);
        for (const r of [skillsRes, docsRes, serviceLinksRes, areaLinksRes]) if (r.error) throw r.error;
        const serviceIds = (serviceLinksRes.data ?? []).map((x: any) => x.service_category_id);
        const areaIds = (areaLinksRes.data ?? []).map((x: any) => x.service_area_id);
        const [servicesRes, areasRes] = await Promise.all([
          serviceIds.length ? admin.from("service_categories").select("id,name,slug,activation_status").in("id", serviceIds) : Promise.resolve({ data: [], error: null }),
          areaIds.length ? admin.from("service_areas").select("id,name,city,state,activation_status").in("id", areaIds) : Promise.resolve({ data: [], error: null }),
        ]);
        if (servicesRes.error) throw servicesRes.error;
        if (areasRes.error) throw areasRes.error;
        return response({ success: true, user: summary, profile, basic_skills: skillsRes.data ?? [], skill_documents: docsRes.data ?? [], services: servicesRes.data ?? [], areas: areasRes.data ?? [], bookings: [], ledger: [], identity_checks: [], support_tickets: [], feedback: [] }, 200, c.headers);
      }
      const [bookingsRes, supportRes, feedbackRes] = await Promise.all([
        admin.from("bookings").select("id,booking_number,task_description,requested_date,requested_time,booking_status,payment_status,estimated_total,created_at").eq(accountType === "customer" ? "customer_user_id" : "partner_user_id", userId).order("created_at", { ascending: false }).limit(100),
        admin.from("support_tickets").select("id,subject,description,status,priority,booking_id,created_at,updated_at").eq("requester_user_id", userId).order("created_at", { ascending: false }).limit(50),
        admin.from("app_feedback").select("id,app_version,feature_area,feedback_type,details,status,created_at").eq("reporter_user_id", userId).order("created_at", { ascending: false }).limit(50),
      ]);
      for (const r of [bookingsRes, supportRes, feedbackRes]) if (r.error) throw r.error;

      if (accountType === "customer") {
        const [addressesRes,paymentsRes,walletAccountRes,walletLedgerRes,financeTransactionsRes,refundsRes,cashCollectionsRes,qrSessionsRes,preferencesRes,notificationRes,devicesRes,deletionRes,errorEventsRes,conversationsRes] = await Promise.all([
          admin.from("customer_addresses").select("id,label,address_text,locality,city,state,postal_code,is_default,created_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(100),
          admin.from("taskbuddy_payment_orders").select("id,order_id,booking_id,amount,currency,purpose,status,gateway,gateway_order_id,gateway_payment_id,gateway_payment_method,payment_status_detail,created_at,paid_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(500),
          admin.from("taskbuddy_customer_wallet_accounts").select("customer_user_id,currency,balance_paise,wallet_status,created_at,updated_at").eq("customer_user_id",userId).maybeSingle(),
          admin.from("taskbuddy_customer_wallet_ledger").select("id,entry_type,direction,amount_paise,balance_after_paise,status,payment_order_id,booking_id,gateway,gateway_payment_id,description,created_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(500),
          admin.from("taskbuddy_finance_transactions").select("id,transaction_type,status,direction,booking_id,gateway,gateway_order_id,gateway_transaction_id,gross_paise,platform_fee_paise,tax_paise,gateway_fee_paise,gateway_fee_tax_paise,partner_payable_paise,net_platform_amount_paise,payment_method,description,occurred_at,settled_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(500),
          admin.from("taskbuddy_finance_refunds").select("id,transaction_id,payment_order_id,booking_id,status,reason_code,reason,amount_paise,currency,gateway,gateway_refund_id,requested_at,approved_at,completed_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(200),
          admin.from("taskbuddy_cash_collections").select("id,booking_id,partner_user_id,amount_paise,collection_stage,status,collected_at,customer_confirmed_at,admin_verified_at").eq("customer_user_id",userId).order("collected_at",{ascending:false}).limit(200),
          admin.from("taskbuddy_payment_qr_sessions").select("id,booking_id,partner_user_id,creator_role,gateway,gateway_qr_code_id,gateway_payment_id,amount_paise,currency,status,image_url,expires_at,paid_at,created_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(100),
          admin.from("taskbuddy_user_preferences").select("preferred_language,language_name,welcome_seen_at,permission_intro_seen_at,customer_welcome_seen_at,updated_at").eq("user_id",userId).maybeSingle(),
          admin.from("taskbuddy_notification_preferences").select("in_app_enabled,push_enabled,sms_enabled,email_enabled,whatsapp_enabled,quiet_hours_enabled,quiet_hours_start,quiet_hours_end,timezone,updated_at").eq("user_id",userId).maybeSingle(),
          admin.from("taskbuddy_notification_devices").select("id,app_role,platform,provider,device_label,active,last_seen_at,created_at,updated_at").eq("user_id",userId).order("last_seen_at",{ascending:false}).limit(50),
          admin.from("customer_account_deletion_requests").select("id,reason,status,requested_at,reviewed_at,admin_note,completed_at").eq("customer_user_id",userId).order("requested_at",{ascending:false}).limit(50),
          admin.from("taskbuddy_error_events").select("id,app_id,app_version,environment,actor_role,severity,error_code,error_message,screen,feature,route,source,http_status,status,created_at,resolved_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(100),
          admin.from("saarthi_conversations").select("id,owner_role,title,created_at,updated_at").eq("owner_user_id",userId).order("updated_at",{ascending:false}).limit(100),
        ]);
        for(const r of [addressesRes,paymentsRes,walletAccountRes,walletLedgerRes,financeTransactionsRes,refundsRes,cashCollectionsRes,qrSessionsRes,preferencesRes,notificationRes,devicesRes,deletionRes,errorEventsRes,conversationsRes])if(r.error)throw r.error;
        const conversationIds=(conversationsRes.data??[]).map((x:any)=>x.id);
        const messagesRes=conversationIds.length?await admin.from("saarthi_messages").select("id,conversation_id,sender,content,model,created_at").eq("owner_user_id",userId).in("conversation_id",conversationIds).order("created_at",{ascending:false}).limit(500):{data:[],error:null};
        if(messagesRes.error)throw messagesRes.error;
        const [bookingEventsRes,auditRes]=await Promise.all([
          admin.from("booking_events").select("id,booking_id,actor_user_id,actor_role,event_type,details,created_at").in("booking_id",(bookingsRes.data??[]).map((x:any)=>x.id)).order("created_at",{ascending:false}).limit(500),
          admin.from("admin_audit_log").select("id,actor_user_id,action,target_type,target_id,before_state,after_state,created_at").eq("target_id",userId).order("created_at",{ascending:false}).limit(500),
        ]);
        if(bookingEventsRes.error)throw bookingEventsRes.error;if(auditRes.error)throw auditRes.error;
        const [startOtpRes,completionOtpRes,otpRes]=await Promise.all([
          admin.from("booking_start_challenges").select("id,booking_id,partner_user_id,attempts,expires_at,consumed_at,created_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(100),
          admin.from("booking_completion_challenges").select("id,booking_id,partner_user_id,attempts,expires_at,consumed_at,created_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(100),
          admin.from("booking_otp_challenges").select("id,booking_id,stage,partner_user_id,attempts,created_at,consumed_at,verified_at").eq("customer_user_id",userId).order("created_at",{ascending:false}).limit(100),
        ]);
        for(const r of [startOtpRes,completionOtpRes,otpRes])if(r.error)throw r.error;
        return response({success:true,user:summary,profile,bookings:bookingsRes.data??[],addresses:addressesRes.data??[],payments:paymentsRes.data??[],wallet_account:walletAccountRes.data??null,wallet_ledger:walletLedgerRes.data??[],finance_transactions:financeTransactionsRes.data??[],refunds:refundsRes.data??[],cash_collections:cashCollectionsRes.data??[],qr_sessions:qrSessionsRes.data??[],notification_preferences:notificationRes.data??null,notification_devices:devicesRes.data??[],user_preferences:preferencesRes.data??null,account_deletion_requests:deletionRes.data??[],error_events:errorEventsRes.data??[],saarthi_conversations:conversationsRes.data??[],saarthi_messages:messagesRes.data??[],booking_start_challenges:startOtpRes.data??[],booking_completion_challenges:completionOtpRes.data??[],booking_otp_challenges:otpRes.data??[],booking_events:bookingEventsRes.data??[],admin_action_history:auditRes.data??[],support_tickets:supportRes.data??[],feedback:feedbackRes.data??[]},200,c.headers);
      }
      const [skillsRes,identityRes,docsRes,serviceLinksRes,areaLinksRes,ledgerRes,cashLimitRes,cashCollectionsRes,cashObligationsRes,cashRefillsRes,cashSettlementsRes,financeTransactionsRes,payoutsRes,qrSessionsRes,complianceRes,legacyKycRes,livePhotosRes,kycAuditRes,preferencesRes,notificationRes,devicesRes,errorEventsRes,conversationsRes] = await Promise.all([
        admin.from("partner_basic_skill_declarations").select("skill_key,can_perform").eq("partner_user_id",userId),
        admin.from("partner_identity_verifications").select("identity_type,provider,verification_method,status,masked_identifier,verified_at,admin_note").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(100),
        admin.from("partner_skill_documents").select("id,skill_name,document_type,status,admin_note,submitted_at,reviewed_at").eq("partner_user_id",userId).order("submitted_at",{ascending:false}).limit(200),
        admin.from("partner_service_categories").select("service_category_id,created_at").eq("partner_user_id",userId),
        admin.from("partner_service_areas").select("service_area_id,created_at").eq("partner_user_id",userId),
        admin.from("taskbuddy_finance_ledger").select("entry_type,direction,amount,currency,status,booking_id,created_at,external_reference,description").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(500),
        admin.from("taskbuddy_partner_cash_limits").select("cash_limit_paise,collected_cash_outstanding_paise,available_cash_limit_paise,limit_status,block_reason,last_refilled_at,last_cash_collection_at,updated_at").eq("partner_user_id",userId).maybeSingle(),
        admin.from("taskbuddy_cash_collections").select("id,booking_id,customer_user_id,amount_paise,collection_stage,status,collected_at,customer_confirmed_at,admin_verified_at,notes").eq("partner_user_id",userId).order("collected_at",{ascending:false}).limit(500),
        admin.from("taskbuddy_partner_cash_obligations").select("id,booking_id,cash_collection_id,obligation_type,amount_paise,outstanding_paise,status,created_at,updated_at").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(500),
        admin.from("taskbuddy_partner_cash_refills").select("id,amount_paise,refill_method,reference_masked,status,gateway,gateway_order_id,gateway_payment_id,gateway_payment_method,submitted_at,verified_at,rejection_reason,metadata").eq("partner_user_id",userId).order("submitted_at",{ascending:false}).limit(200),
        admin.from("taskbuddy_partner_cash_settlements").select("id,payout_id,obligation_id,amount_paise,settlement_method,status,approved_at,settled_at,idempotency_key").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(500),
        admin.from("taskbuddy_finance_transactions").select("id,transaction_type,status,direction,booking_id,gateway,gateway_order_id,gateway_transaction_id,gross_paise,platform_fee_paise,tax_paise,gateway_fee_paise,gateway_fee_tax_paise,partner_payable_paise,net_platform_amount_paise,payment_method,description,occurred_at,settled_at").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(500),
        admin.from("taskbuddy_partner_payouts").select("id,booking_id,status,amount_paise,currency,payout_method,beneficiary_name_snapshot,beneficiary_reference_masked,gateway_transfer_id,gateway_payout_id,prepared_at,approved_at,paid_at,failure_code,failure_reason,created_at,updated_at").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(300),
        admin.from("taskbuddy_payment_qr_sessions").select("id,booking_id,customer_user_id,creator_role,gateway,gateway_qr_code_id,gateway_payment_id,amount_paise,currency,status,image_url,expires_at,paid_at,created_at").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(100),
        admin.from("partner_compliance_documents").select("id,document_kind,document_label,masked_identifier,vehicle_type,status,verification_method,verification_reference,admin_note,submitted_at,reviewed_at,created_at,updated_at").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(200),
        admin.from("partner_kyc_submissions").select("id,legal_name,date_of_birth,residential_address,masked_aadhaar,identity_document_type,status,admin_note,submitted_at,reviewed_at,created_at,updated_at").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(100),
        admin.from("partner_live_photos").select("id,mime_type,captured_at,capture_method,status,admin_note,reviewed_at,created_at,updated_at").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(100),
        admin.from("partner_kyc_access_audit").select("id,actor_user_id,resource_type,resource_id,action,created_at").eq("partner_user_id",userId).order("created_at",{ascending:false}).limit(500),
        admin.from("taskbuddy_user_preferences").select("preferred_language,language_name,welcome_seen_at,permission_intro_seen_at,partner_welcome_seen_at,updated_at").eq("user_id",userId).maybeSingle(),
        admin.from("taskbuddy_notification_preferences").select("in_app_enabled,push_enabled,sms_enabled,email_enabled,whatsapp_enabled,quiet_hours_enabled,quiet_hours_start,quiet_hours_end,timezone,updated_at").eq("user_id",userId).maybeSingle(),
        admin.from("taskbuddy_notification_devices").select("id,app_role,platform,provider,device_label,active,last_seen_at,created_at,updated_at").eq("user_id",userId).order("last_seen_at",{ascending:false}).limit(50),
        admin.from("taskbuddy_error_events").select("id,app_id,app_version,environment,actor_role,severity,error_code,error_message,screen,feature,route,source,http_status,status,created_at,resolved_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(100),
        admin.from("saarthi_conversations").select("id,owner_role,title,created_at,updated_at").eq("owner_user_id",userId).order("updated_at",{ascending:false}).limit(100),
      ]);
      for(const r of [skillsRes,identityRes,docsRes,serviceLinksRes,areaLinksRes,ledgerRes,cashLimitRes,cashCollectionsRes,cashObligationsRes,cashRefillsRes,cashSettlementsRes,financeTransactionsRes,payoutsRes,qrSessionsRes,complianceRes,legacyKycRes,livePhotosRes,kycAuditRes,preferencesRes,notificationRes,devicesRes,errorEventsRes,conversationsRes])if(r.error)throw r.error;
      const [bookingEventsRes,auditRes]=await Promise.all([
        admin.from("booking_events").select("id,booking_id,actor_user_id,actor_role,event_type,details,created_at").in("booking_id",(bookingsRes.data??[]).map((x:any)=>x.id)).order("created_at",{ascending:false}).limit(500),
        admin.from("admin_audit_log").select("id,actor_user_id,action,target_type,target_id,before_state,after_state,created_at").eq("target_id",userId).order("created_at",{ascending:false}).limit(500),
      ]);
      if(bookingEventsRes.error)throw bookingEventsRes.error;if(auditRes.error)throw auditRes.error;
      const conversationIds=(conversationsRes.data??[]).map((x:any)=>x.id);
      const messagesRes=conversationIds.length?await admin.from("saarthi_messages").select("id,conversation_id,sender,content,model,created_at").eq("owner_user_id",userId).in("conversation_id",conversationIds).order("created_at",{ascending:false}).limit(500):{data:[],error:null};
      if(messagesRes.error)throw messagesRes.error;
      const serviceIds = (serviceLinksRes.data ?? []).map((x: any) => x.service_category_id);
      const areaIds = (areaLinksRes.data ?? []).map((x: any) => x.service_area_id);
      const [servicesRes, areasRes] = await Promise.all([
        serviceIds.length ? admin.from("service_categories").select("id,name,slug,activation_status").in("id", serviceIds) : Promise.resolve({ data: [], error: null }),
        areaIds.length ? admin.from("service_areas").select("id,name,city,state,activation_status").in("id", areaIds) : Promise.resolve({ data: [], error: null }),
      ]);
      if (servicesRes.error) throw servicesRes.error;
      if (areasRes.error) throw areasRes.error;
      return response({success:true,user:summary,profile,bookings:bookingsRes.data??[],services:servicesRes.data??[],areas:areasRes.data??[],basic_skills:skillsRes.data??[],identity_checks:identityRes.data??[],skill_documents:docsRes.data??[],ledger:ledgerRes.data??[],cash_limit:cashLimitRes.data??null,cash_collections:cashCollectionsRes.data??[],cash_obligations:cashObligationsRes.data??[],cash_refills:cashRefillsRes.data??[],cash_settlements:cashSettlementsRes.data??[],finance_transactions:financeTransactionsRes.data??[],payouts:payoutsRes.data??[],qr_sessions:qrSessionsRes.data??[],compliance_documents:complianceRes.data??[],kyc_submissions:legacyKycRes.data??[],live_photos:livePhotosRes.data??[],kyc_access_audit:kycAuditRes.data??[],notification_preferences:notificationRes.data??null,notification_devices:devicesRes.data??[],user_preferences:preferencesRes.data??null,error_events:errorEventsRes.data??[],saarthi_conversations:conversationsRes.data??[],saarthi_messages:messagesRes.data??[],booking_events:bookingEventsRes.data??[],admin_action_history:auditRes.data??[],support_tickets:supportRes.data??[],feedback:feedbackRes.data??[]},200,c.headers);
    }

    if (action === "directory_set_status") {
      if (role !== "admin") return response({ error: "Only Super Admin can suspend or reactivate Customer and Partner accounts." }, 403, c.headers);
      const userId = String(body.user_id ?? "");
      const accountType = String(body.account_type ?? "");
      const status = String(body.status ?? "");
      const reason = String(body.reason ?? "").trim().slice(0, 300);
      if (!/^[0-9a-f-]{36}$/i.test(userId) || !["customer", "partner"].includes(accountType) || !["active", "suspended"].includes(status)) {
        return response({ error: "Invalid account status request." }, 400, c.headers);
      }
      const { data: authResult, error: authError } = await admin.auth.admin.getUserById(userId);
      if (authError || !authResult?.user) return response({ error: "Account not found." }, 404, c.headers);
      const target = authResult.user;
      const roles = Array.isArray(target.app_metadata?.taskbuddy_roles) ? target.app_metadata.taskbuddy_roles : [];
      const primaryRole = String(target.app_metadata?.taskbuddy_role ?? "");
      if (roles.includes("admin") || roles.includes("department_admin") || primaryRole === "admin" || primaryRole === "department_admin") {
        return response({ error: "Admin accounts cannot be suspended from the Customer/Partner directory." }, 403, c.headers);
      }
      if (!roles.includes(accountType) && primaryRole !== accountType) {
        const { data: profileCheck, error: profileCheckError } = accountType === "customer"
          ? await admin.from("customer_profiles").select("user_id").eq("user_id", userId).maybeSingle()
          : await admin.from("partner_profiles").select("user_id").eq("user_id", userId).maybeSingle();
        if (profileCheckError) throw profileCheckError;
        if (!profileCheck) return response({ error: "Account does not belong to the selected directory." }, 404, c.headers);
      }
      const beforeStatus = String(target.app_metadata?.taskbuddy_account_status ?? "active");
      const nextMetadata = {
        ...(target.app_metadata ?? {}),
        taskbuddy_account_status: status,
        taskbuddy_account_status_updated_at: new Date().toISOString(),
        taskbuddy_account_status_updated_by: caller.id,
        taskbuddy_account_status_reason: reason || null,
      };
      const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
        ban_duration: status === "suspended" ? "876000h" : "0s",
        app_metadata: nextMetadata,
      });
      if (updateError) throw updateError;
      if (accountType === "partner" && status === "suspended") {
        const { error: partnerError } = await admin.from("partner_profiles").update({ onboarding_status: "suspended", availability_status: "offline", updated_at: new Date().toISOString() }).eq("user_id", userId);
        if (partnerError) throw partnerError;
      }
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id,
        action: status === "suspended" ? "account_suspended" : "account_reactivated",
        target_type: accountType + "_account",
        target_id: userId,
        before_state: { account_status: beforeStatus },
        after_state: { account_status: status, reason: reason || null },
      });
      return response({ success: true, audit_recorded: !auditError, account_status: status, message: status === "suspended" ? "Account suspended. Existing sessions must refresh; sign-in is blocked." : "Account reactivated. Partner activation remains subject to the normal Founder review and skill checks." }, 200, c.headers);
    }


    if (action === "business_profile_get") {
      if (role !== "admin") return response({ error: "Only Super Admin can view the legal business profile." }, 403, c.headers);
      const { data, error } = await admin.from("taskbuddy_business_profile").select("*").eq("id", true).maybeSingle();
      if (error) throw error;
      return response({ success: true, profile: data }, 200, c.headers);
    }

    if (action === "business_profile_save") {
      if (role !== "admin") return response({ error: "Only Super Admin can update the legal business profile." }, 403, c.headers);
      const textField = (key: string, max: number) => String(body[key] ?? "").trim().slice(0, max) || null;
      const brandName = String(body.brand_name ?? "TaskBuddy").trim().slice(0, 100);
      const slogan = String(body.slogan ?? "Everyday help. Trusted local partners.").trim().slice(0, 180);
      const email = textField("business_email", 254);
      const phone = textField("business_phone", 30);
      const website = textField("website_url", 300);
      const gstin = textField("gstin", 15)?.toUpperCase() ?? null;
      const panLast4 = textField("pan_last4", 4)?.toUpperCase() ?? null;
      if (!brandName || !slogan) return response({ error: "Brand name and slogan are required." }, 400, c.headers);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return response({ error: "Enter a valid business email." }, 400, c.headers);
      if (website && !/^https:\/\//i.test(website)) return response({ error: "Business website must use HTTPS." }, 400, c.headers);
      if (gstin && !/^[0-9A-Z]{15}$/.test(gstin)) return response({ error: "GSTIN must contain 15 letters/numbers." }, 400, c.headers);
      if (panLast4 && !/^[A-Z0-9]{4}$/.test(panLast4)) return response({ error: "PAN last four characters are invalid." }, 400, c.headers);
      const { data: before } = await admin.from("taskbuddy_business_profile").select("*").eq("id", true).maybeSingle();
      const payload = {
        id: true, brand_name: brandName, slogan, legal_name: textField("legal_name", 160),
        business_email: email, business_phone: phone, website_url: website,
        registered_address: textField("registered_address", 500), city: textField("city", 100),
        state: textField("state", 100), postal_code: textField("postal_code", 12),
        gstin, pan_last4: panLast4, udyam_registration: textField("udyam_registration", 40),
        updated_by: caller.id, updated_at: new Date().toISOString(),
      };
      const { data, error } = await admin.from("taskbuddy_business_profile").upsert(payload, { onConflict: "id" }).select("*").single();
      if (error) throw error;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, action: "business_profile_updated", target_type: "business_profile", target_id: "taskbuddy",
        before_state: before ?? {}, after_state: payload,
      });
      return response({ success: true, profile: data, audit_recorded: !auditError }, 200, c.headers);
    }

    if (action === "profit_loss") {
      if (role !== "admin" && !(role === "department_admin" && caller.app_metadata?.taskbuddy_admin_status === "active" && permissions.includes("finance.read"))) {
        return response({ error: "Finance permission required." }, 403, c.headers);
      }
      const [ledgerRes, expensesRes] = await Promise.all([
        admin.from("taskbuddy_finance_ledger").select("entry_type,direction,amount,status", { count: "exact" }).limit(10000),
        admin.from("taskbuddy_business_expenses").select("amount,gst_amount,payment_status", { count: "exact" }).limit(10000),
      ]);
      if (ledgerRes.error) throw ledgerRes.error;
      if (expensesRes.error) throw expensesRes.error;
      const ledger = ledgerRes.data ?? [];
      const expenses = expensesRes.data ?? [];
      const sumLedger = (type: string, direction: string) => ledger.filter((x: any) => x.entry_type === type && x.direction === direction && x.status === "recorded").reduce((n: number, x: any) => n + Number(x.amount ?? 0), 0);
      const sumExpenses = (status: string) => expenses.filter((x: any) => x.payment_status === status).reduce((n: number, x: any) => n + Number(x.amount ?? 0) + Number(x.gst_amount ?? 0), 0);
      const platformFeeCredits = sumLedger("platform_fee", "credit");
      const paidExpenses = sumExpenses("paid");
      const summary = {
        platform_fee_credits: Number(platformFeeCredits.toFixed(2)),
        paid_operating_expenses: Number(paidExpenses.toFixed(2)),
        operating_result_before_tax: Number((platformFeeCredits - paidExpenses).toFixed(2)),
        pending_expenses: Number(sumExpenses("pending").toFixed(2)),
        recorded_refunds: Number(sumLedger("refund", "debit").toFixed(2)),
        partner_payouts: Number(sumLedger("payout", "debit").toFixed(2)),
        customer_payment_volume: Number(sumLedger("customer_payment", "credit").toFixed(2)),
        ledger_rows_counted: ledger.length,
        expense_rows_counted: expenses.length,
        summary_complete: (ledgerRes.count ?? 0) <= 10000 && (expensesRes.count ?? 0) <= 10000,
      };
      return response({ success: true, summary, warning: summary.summary_complete ? null : "The finance dataset exceeds the 10,000-row management summary window. Use a reconciled accounting export before relying on totals." }, 200, c.headers);
    }

    if (action === "expenses_list") {
      if (role !== "admin") return response({ error: "Only Super Admin can view individual expense records." }, 403, c.headers);
      const { data, error } = await admin.from("taskbuddy_business_expenses")
        .select("id,expense_date,category,vendor_name,description,amount,gst_amount,currency,payment_status,payment_method,payment_reference,receipt_reference,paid_at,created_at")
        .order("expense_date", { ascending: false }).limit(200);
      if (error) throw error;
      return response({ success: true, expenses: data ?? [] }, 200, c.headers);
    }

    if (action === "expense_create") {
      if (role !== "admin") return response({ error: "Only Super Admin can record business expenses." }, 403, c.headers);
      const categories = ["rent","salary","partner_incentive","marketing","software","telecom","travel","legal","compliance","bank_charges","equipment","office_supplies","other"];
      const methods = ["cash","upi","bank_transfer","card","other"];
      const category = String(body.category ?? "");
      const method = String(body.payment_method ?? "");
      const amount = Number(body.amount);
      const gst = Number(body.gst_amount ?? 0);
      const paymentStatus = String(body.payment_status ?? "pending");
      const description = String(body.description ?? "").trim().slice(0, 1000);
      if (!categories.includes(category) || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(gst) || gst < 0 || description.length < 3 || !["pending","paid"].includes(paymentStatus)) {
        return response({ error: "Enter a valid expense category, description, positive amount, GST and payment status." }, 400, c.headers);
      }
      if (method && !methods.includes(method)) return response({ error: "Select a valid payment method." }, 400, c.headers);
      const expenseDate = String(body.expense_date ?? "");
      if (expenseDate && !/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)) return response({ error: "Expense date must use YYYY-MM-DD." }, 400, c.headers);
      const payload = {
        expense_date: expenseDate || new Date().toISOString().slice(0,10),
        category, vendor_name: String(body.vendor_name ?? "").trim().slice(0, 160) || null,
        description, amount: Number(amount.toFixed(2)), gst_amount: Number(gst.toFixed(2)),
        payment_status: paymentStatus, payment_method: method || null,
        payment_reference: String(body.payment_reference ?? "").trim().slice(0, 160) || null,
        receipt_reference: String(body.receipt_reference ?? "").trim().slice(0, 300) || null,
        paid_at: paymentStatus === "paid" ? new Date().toISOString() : null,
        created_by: caller.id, updated_by: caller.id,
      };
      const { data, error } = await admin.from("taskbuddy_business_expenses").insert(payload).select("id,expense_date,category,vendor_name,description,amount,gst_amount,payment_status,payment_method,payment_reference,receipt_reference,paid_at,created_at").single();
      if (error) throw error;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, action: "business_expense_created", target_type: "business_expense", target_id: data.id,
        before_state: {}, after_state: payload,
      });
      return response({ success: true, expense: data, audit_recorded: !auditError }, 200, c.headers);
    }

    if (action === "expense_update_status") {
      if (role !== "admin") return response({ error: "Only Super Admin can update business expenses." }, 403, c.headers);
      const id = String(body.id ?? "");
      const status = String(body.payment_status ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(id) || !["pending","paid","voided"].includes(status)) return response({ error: "Invalid expense or status." }, 400, c.headers);
      const { data: before, error: beforeError } = await admin.from("taskbuddy_business_expenses").select("id,payment_status,amount,gst_amount").eq("id", id).maybeSingle();
      if (beforeError) throw beforeError;
      if (!before) return response({ error: "Expense record not found." }, 404, c.headers);
      const patch: Record<string, unknown> = { payment_status: status, updated_by: caller.id, updated_at: new Date().toISOString() };
      if (status === "paid") patch.paid_at = new Date().toISOString();
      if (status === "voided") patch.paid_at = null;
      const { data, error } = await admin.from("taskbuddy_business_expenses").update(patch).eq("id", id).select("id,expense_date,category,vendor_name,description,amount,gst_amount,payment_status,payment_method,payment_reference,receipt_reference,paid_at,created_at").single();
      if (error) throw error;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, action: "business_expense_status_updated", target_type: "business_expense", target_id: id,
        before_state: { payment_status: before.payment_status }, after_state: { payment_status: status },
      });
      return response({ success: true, expense: data, audit_recorded: !auditError }, 200, c.headers);
    }



    if (action === "launch_readiness") {
      if (role !== "admin" && !(role === "department_admin" && caller.app_metadata?.taskbuddy_admin_status === "active" && (permissions.includes("services.read") || permissions.includes("partners.read")))) {
        return response({ error: "Service and Partner coverage read permission required." }, 403, c.headers);
      }
      const [servicesRes, areasRes, partnersRes, serviceLinksRes, areaLinksRes] = await Promise.all([
        admin.from("service_categories").select("id,slug,name,activation_status,pricing_mode").order("name"),
        admin.from("service_areas").select("id,name,city,state,activation_status,daily_booking_limit").order("name"),
        admin.from("partner_profiles").select("user_id").eq("onboarding_status", "verified"),
        admin.from("partner_service_categories").select("partner_user_id,service_category_id"),
        admin.from("partner_service_areas").select("partner_user_id,service_area_id"),
      ]);
      for (const r of [servicesRes, areasRes, partnersRes, serviceLinksRes, areaLinksRes]) if (r.error) throw r.error;
      const services = servicesRes.data ?? [];
      const areas = areasRes.data ?? [];
      const verifiedIds = new Set((partnersRes.data ?? []).map((x: any) => x.user_id));
      const serviceLinks = serviceLinksRes.data ?? [];
      const areaLinks = areaLinksRes.data ?? [];
      const activeAreaIds = new Set(areas.filter((x: any) => x.activation_status === "active" && Number(x.daily_booking_limit) > 0).map((x: any) => x.id));
      const serviceReadiness = services.map((service: any) => {
        const servicePartners = new Set(serviceLinks.filter((x: any) => x.service_category_id === service.id).map((x: any) => x.partner_user_id));
        const matched = new Set(areaLinks.filter((x: any) => activeAreaIds.has(x.service_area_id) && servicePartners.has(x.partner_user_id) && verifiedIds.has(x.partner_user_id)).map((x: any) => x.partner_user_id));
        const excluded = /(furniture[ -]?assembly|utility[ -]?bill|materials?[ -]?purchase)/i.test(String(service.slug ?? "") + " " + String(service.name ?? ""));
        return { id: service.id, slug: service.slug, name: service.name, status: service.activation_status, active_areas: activeAreaIds.size, verified_matching_partners: matched.size, activation_ready: activeAreaIds.size > 0 && matched.size > 0 && !excluded && service.activation_status !== "future" };
      });
      const areaReadiness = areas.map((area: any) => {
        const areaPartners = new Set(areaLinks.filter((x: any) => x.service_area_id === area.id && verifiedIds.has(x.partner_user_id)).map((x: any) => x.partner_user_id));
        const eligibleServices = new Set(serviceLinks.filter((x: any) => areaPartners.has(x.partner_user_id)).map((x: any) => x.service_category_id));
        const activeEligibleServices = services.filter((x: any) => eligibleServices.has(x.id) && ["draft","active"].includes(x.activation_status) && !/(furniture[ -]?assembly|utility[ -]?bill|materials?[ -]?purchase)/i.test(String(x.slug ?? "") + " " + String(x.name ?? "")));
        return { id: area.id, name: area.name, city: area.city, state: area.state, status: area.activation_status, daily_booking_limit: area.daily_booking_limit, verified_partners: areaPartners.size, eligible_services: activeEligibleServices.length, activation_ready: Number(area.daily_booking_limit) > 0 && areaPartners.size > 0 && activeEligibleServices.length > 0 };
      });
      const activeServices = services.filter((x: any) => x.activation_status === "active").length;
      const activeAreas = areas.filter((x: any) => x.activation_status === "active" && Number(x.daily_booking_limit) > 0).length;
      return response({ success: true, summary: { total_services: services.length, active_services: activeServices, total_areas: areas.length, active_areas: activeAreas, verified_partners: verifiedIds.size, can_accept_new_bookings: serviceReadiness.some((x: any) => x.status === "active" && x.activation_ready) }, services: serviceReadiness, areas: areaReadiness }, 200, c.headers);
    }

    if (action === "service_control") {
      if (role !== "admin") return response({ error: "Only Super Admin can activate or deactivate services." }, 403, c.headers);
      const serviceId = String(body.service_id ?? "");
      const nextStatus = String(body.status ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(serviceId) || !["draft","active","inactive","future"].includes(nextStatus)) return response({ error: "Invalid service control request." }, 400, c.headers);
      const { data: service, error: serviceError } = await admin.from("service_categories").select("id,slug,name,activation_status").eq("id", serviceId).maybeSingle();
      if (serviceError) throw serviceError;
      if (!service) return response({ error: "Service not found." }, 404, c.headers);
      const serviceName = (String(service.slug ?? "") + " " + String(service.name ?? "")).toLowerCase();
      if (nextStatus === "active" && /(furniture[ -]?assembly|utility[ -]?bill|materials?[ -]?purchase)/i.test(serviceName)) {
        return response({ error: "This service is excluded from the current launch scope and cannot be activated." }, 409, c.headers);
      }
      let verifiedPartnerCount = 0;
      let activeAreaCount = 0;
      if (nextStatus === "active" && service.activation_status === "future") return response({ error: "This service is marked Future. Move it to Draft only after Founder approves bringing it into launch scope." }, 409, c.headers);
      if (nextStatus === "active") {
        const { data: activeAreas, error: areasError } = await admin.from("service_areas").select("id").eq("activation_status", "active").gt("daily_booking_limit", 0);
        if (areasError) throw areasError;
        const areaIds = (activeAreas ?? []).map((x: any) => x.id);
        activeAreaCount = areaIds.length;
        if (areaIds.length) {
          const [serviceLinks, areaLinks] = await Promise.all([
            admin.from("partner_service_categories").select("partner_user_id").eq("service_category_id", serviceId),
            admin.from("partner_service_areas").select("partner_user_id").in("service_area_id", areaIds),
          ]);
          if (serviceLinks.error) throw serviceLinks.error;
          if (areaLinks.error) throw areaLinks.error;
          const servicePartnerIds = new Set((serviceLinks.data ?? []).map((x: any) => x.partner_user_id));
          const candidateIds = [...new Set((areaLinks.data ?? []).map((x: any) => x.partner_user_id).filter((id: string) => servicePartnerIds.has(id)))];
          if (candidateIds.length) {
            const { data: verified, error: verifiedError } = await admin.from("partner_profiles").select("user_id").in("user_id", candidateIds).eq("onboarding_status", "verified");
            if (verifiedError) throw verifiedError;
            verifiedPartnerCount = (verified ?? []).length;
          }
        }
        if (activeAreaCount === 0 || verifiedPartnerCount === 0) {
          return response({ error: "Service activation blocked: at least one active service area with a positive daily booking limit and one Founder-verified Partner mapped to both this service and that area are required.", coverage: { active_areas: activeAreaCount, verified_matching_partners: verifiedPartnerCount } }, 409, c.headers);
        }
      }
      if (nextStatus !== "active") {
        const { count, error } = await admin.from("bookings").select("id", { count: "exact", head: true }).eq("service_category_id", serviceId).not("booking_status", "in", "(completed,cancelled)");
        if (error) throw error;
        if ((count ?? 0) > 0) return response({ error: "This service has active bookings. Complete or resolve them before deactivation.", active_bookings: count }, 409, c.headers);
      }
      const { data, error } = await admin.from("service_categories").update({ activation_status: nextStatus, updated_at: new Date().toISOString() }).eq("id", serviceId).select("id,slug,name,activation_status").single();
      if (error) throw error;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, action: "service_status_updated", target_type: "service_category", target_id: serviceId,
        before_state: { activation_status: service.activation_status }, after_state: { activation_status: nextStatus, active_areas: activeAreaCount, verified_matching_partners: verifiedPartnerCount },
      });
      return response({ success: true, service: data, coverage: { active_areas: activeAreaCount, verified_matching_partners: verifiedPartnerCount }, audit_recorded: !auditError }, 200, c.headers);
    }

    if (action === "area_control") {
      if (role !== "admin") return response({ error: "Only Super Admin can activate or deactivate service areas." }, 403, c.headers);
      const areaId = String(body.area_id ?? "");
      const nextStatus = String(body.status ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(areaId) || !["draft","active","inactive"].includes(nextStatus)) return response({ error: "Invalid service area control request." }, 400, c.headers);
      const { data: area, error: areaError } = await admin.from("service_areas").select("id,name,city,state,activation_status,daily_booking_limit").eq("id", areaId).maybeSingle();
      if (areaError) throw areaError;
      if (!area) return response({ error: "Service area not found." }, 404, c.headers);
      const nextLimit = body.daily_booking_limit === undefined ? Number(area.daily_booking_limit ?? 0) : Number(body.daily_booking_limit);
      if (!Number.isInteger(nextLimit) || nextLimit < 0 || nextLimit > 1000) return response({ error: "Daily booking limit must be an integer from 0 to 1000." }, 400, c.headers);
      let verifiedPartnerCount = 0;
      let matchingServiceCount = 0;
      if (nextStatus === "active") {
        if (nextLimit <= 0) return response({ error: "Set a daily booking limit greater than zero before activating this area." }, 409, c.headers);
        const { data: areaLinks, error: areaLinksError } = await admin.from("partner_service_areas").select("partner_user_id").eq("service_area_id", areaId);
        if (areaLinksError) throw areaLinksError;
        const partnerIds = [...new Set((areaLinks ?? []).map((x: any) => x.partner_user_id))];
        if (partnerIds.length) {
          const [verified, serviceLinks] = await Promise.all([
            admin.from("partner_profiles").select("user_id").in("user_id", partnerIds).eq("onboarding_status", "verified"),
            admin.from("partner_service_categories").select("partner_user_id,service_category_id").in("partner_user_id", partnerIds),
          ]);
          if (verified.error) throw verified.error;
          if (serviceLinks.error) throw serviceLinks.error;
          const verifiedIds = new Set((verified.data ?? []).map((x: any) => x.user_id));
          const linkedServiceIds = [...new Set((serviceLinks.data ?? []).filter((x: any) => verifiedIds.has(x.partner_user_id)).map((x: any) => x.service_category_id))];
          if (linkedServiceIds.length) {
            const { data: categories, error: categoriesError } = await admin.from("service_categories").select("id,slug,name").in("id", linkedServiceIds).in("activation_status", ["draft","active"]);
            if (categoriesError) throw categoriesError;
            matchingServiceCount = (categories ?? []).filter((x: any) => !/(furniture[ -]?assembly|utility[ -]?bill|materials?[ -]?purchase)/i.test(String(x.slug ?? "") + " " + String(x.name ?? ""))).length;
          }
          verifiedPartnerCount = verifiedIds.size;
        }
        if (verifiedPartnerCount === 0 || matchingServiceCount === 0) {
          return response({ error: "Area activation blocked: at least one Founder-verified Partner must be mapped to this area and at least one launch-eligible service.", coverage: { verified_partners: verifiedPartnerCount, eligible_services: matchingServiceCount } }, 409, c.headers);
        }
      }
      if (nextStatus !== "active") {
        const { count, error } = await admin.from("bookings").select("id", { count: "exact", head: true }).eq("service_area_id", areaId).not("booking_status", "in", "(completed,cancelled)");
        if (error) throw error;
        if ((count ?? 0) > 0) return response({ error: "This area has active bookings. Complete or resolve them before deactivation.", active_bookings: count }, 409, c.headers);
      }
      const { data, error } = await admin.from("service_areas").update({ activation_status: nextStatus, daily_booking_limit: nextLimit, updated_at: new Date().toISOString() }).eq("id", areaId).select("id,name,city,state,activation_status,daily_booking_limit").single();
      if (error) throw error;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, action: "service_area_control_updated", target_type: "service_area", target_id: areaId,
        before_state: { activation_status: area.activation_status, daily_booking_limit: area.daily_booking_limit },
        after_state: { activation_status: nextStatus, daily_booking_limit: nextLimit, verified_partners: verifiedPartnerCount, eligible_services: matchingServiceCount },
      });
      return response({ success: true, area: data, coverage: { verified_partners: verifiedPartnerCount, eligible_services: matchingServiceCount }, audit_recorded: !auditError }, 200, c.headers);
    }

    if (role !== "admin") return response({ error: "Only Super Admin can manage department admins." }, 403, c.headers);

    if (action === "approvals_list") {
      const { data, error } = await admin.from("taskbuddy_founder_approvals")
        .select("id,action_key,title,details,target_type,target_id,proposed_payload,status,requested_by,decided_by,decision_note,decided_at,created_at")
        .order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return response({ success: true, approvals: data ?? [] }, 200, c.headers);
    }

    if (action === "approvals_create") {
      const actionKey = String(body.action_key ?? "").trim().slice(0,100);
      const title = String(body.title ?? "").trim().slice(0,160);
      const details = String(body.details ?? "").trim().slice(0,2000);
      const targetType = String(body.target_type ?? "").trim().slice(0,80) || null;
      const targetId = String(body.target_id ?? "").trim().slice(0,120) || null;
      if (!actionKey || !title || !details) return response({ error: "Action key, title and details are required." }, 400, c.headers);
      const { data, error } = await admin.from("taskbuddy_founder_approvals").insert({
        action_key: actionKey, title, details, target_type: targetType, target_id: targetId, requested_by: caller.id,
      }).select("id,action_key,title,status,created_at").single();
      if (error) throw error;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, action: "founder_approval_created", target_type: "founder_approval",
        target_id: data.id, before_state: {}, after_state: { action_key: actionKey, title, status: data.status },
      });
      if (auditError) throw auditError;
      return response({ success: true, approval: data }, 200, c.headers);
    }

    if (action === "approvals_decide") {
      const id = String(body.id ?? "");
      const decision = String(body.decision ?? "");
      const note = String(body.decision_note ?? "").trim().slice(0,500);
      if (!/^[0-9a-f-]{36}$/i.test(id) || !["approved","rejected"].includes(decision)) {
        return response({ error: "Invalid approval decision." }, 400, c.headers);
      }
      if (decision === "rejected" && !note) return response({ error: "A decision note is required when rejecting." }, 400, c.headers);
      const { data: before, error: beforeError } = await admin.from("taskbuddy_founder_approvals")
        .select("id,status,action_key,title").eq("id",id).eq("status","pending").maybeSingle();
      if (beforeError) throw beforeError;
      if (!before) return response({ error: "Approval not found or already decided." }, 409, c.headers);
      const { data, error } = await admin.from("taskbuddy_founder_approvals").update({
        status: decision, decided_by: caller.id, decision_note: note || null,
        decided_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      }).eq("id",id).eq("status","pending")
        .select("id,action_key,title,status,decision_note,decided_at").maybeSingle();
      if (error) throw error;
      if (!data) return response({ error: "Approval was already decided by another Admin." }, 409, c.headers);
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, action: "founder_approval_decided", target_type: "founder_approval",
        target_id: id, before_state: { status: before.status },
        after_state: { status: decision, decision_note: note || null, action_key: before.action_key },
      });
      if (auditError) throw auditError;
      return response({ success: true, approval: data, message: "Decision saved. This records the approval decision; it does not execute payments, refunds, suspensions or policy changes." }, 200, c.headers);
    }

    if (action === "list") {
      const { data, error } = await admin.from("taskbuddy_admin_memberships")
        .select("user_id,email,display_name,department,permissions,status,invited_by,created_at,updated_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return response({ success: true, admins: data ?? [] }, 200, c.headers);
    }

    if (action === "invite") {
      const email = normalize(body.email);
      const displayName = String(body.display_name ?? "").trim().slice(0, 100);
      const department = String(body.department ?? "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return response({ error: "Valid work email required." }, 400, c.headers);
      if (!Object.hasOwn(DEPARTMENTS, department)) return response({ error: "Select a valid department." }, 400, c.headers);
      const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo: "https://taskbuddy-founder-private.pages.dev/?department_admin_setup=1",
        data: { taskbuddy_invited_department: department, display_name: displayName },
      });
      if (inviteError || !inviteData.user) {
        return response({ error: inviteError?.message ?? "Invitation could not be created." }, 400, c.headers);
      }
      const user = inviteData.user;
      const permissions = DEPARTMENTS[department];
      const appMetadata = {
        ...user.app_metadata,
        taskbuddy_role: "department_admin",
        taskbuddy_admin_department: department,
        taskbuddy_permissions: permissions,
        taskbuddy_admin_status: "invited",
      };
      const { error: updateError } = await admin.auth.admin.updateUserById(user.id, { app_metadata: appMetadata });
      if (updateError) throw updateError;
      const { error: insertError } = await admin.from("taskbuddy_admin_memberships").upsert({
        user_id: user.id, email, display_name: displayName || null, department,
        permissions, status: "invited", invited_by: caller.id, updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (insertError) throw insertError;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id,
        action: "department_admin_invited",
        target_type: "department_admin",
        target_id: user.id,
        before_state: {},
        after_state: { email, department, permissions, status: "invited" },
      });
      if (auditError) throw auditError;
      return response({ success: true, message: "Invitation email sent. Department access activates after email verification and User ID/password setup.", admin: { user_id: user.id, email, department, permissions, status: "invited" } }, 200, c.headers);
    }

    if (action === "set_status") {
      const userId = String(body.user_id ?? "");
      const status = String(body.status ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(userId) || !["active", "suspended", "revoked"].includes(status)) {
        return response({ error: "Invalid admin or status." }, 400, c.headers);
      }
      const { data: member, error: memberError } = await admin.from("taskbuddy_admin_memberships")
        .select("user_id,department,permissions,status").eq("user_id", userId).maybeSingle();
      if (memberError || !member) return response({ error: "Department Admin record not found." }, 404, c.headers);
      const { data: targetData, error: targetError } = await admin.auth.admin.getUserById(userId);
      if (targetError || !targetData.user) return response({ error: "Auth account not found." }, 404, c.headers);
      const target = targetData.user;
      const { error: authUpdateError } = await admin.auth.admin.updateUserById(userId, {
        app_metadata: {
          ...target.app_metadata,
          taskbuddy_role: "department_admin",
          taskbuddy_admin_department: member.department,
          taskbuddy_permissions: member.permissions,
          taskbuddy_admin_status: status,
        },
      });
      if (authUpdateError) throw authUpdateError;
      const { error: dbError } = await admin.from("taskbuddy_admin_memberships")
        .update({ status, updated_at: new Date().toISOString() }).eq("user_id", userId);
      if (dbError) throw dbError;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id,
        action: "department_admin_status_changed",
        target_type: "department_admin",
        target_id: userId,
        before_state: { status: member.status },
        after_state: { status, department: member.department, permissions: member.permissions },
      });
      if (auditError) throw auditError;
      return response({ success: true, message: "Department Admin access updated. Existing sessions must refresh to receive the new permissions." }, 200, c.headers);
    }

    if (action === "reinvite") {
      const email = normalize(body.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return response({ error: "Valid email required." }, 400, c.headers);
      const { error } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo: "https://taskbuddy-founder-private.pages.dev/?department_admin_setup=1",
      });
      if (error) throw error;
      return response({ success: true, message: "Invitation link resent." }, 200, c.headers);
    }
    return response({ error: "Unsupported action." }, 400, c.headers);
  } catch (error) {
    const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
    const diagnostic = {
      message: String(value.message ?? (error instanceof Error ? error.message : error ?? "unknown")),
      code: value.code ? String(value.code) : null,
      details: value.details ? String(value.details) : null,
      hint: value.hint ? String(value.hint) : null,
    };
    console.error("department-admin-management error", JSON.stringify(diagnostic));
    return response({ error: "Department Admin request failed. Please retry.", diagnostic_code: diagnostic.code }, 500, c.headers);
  }
});
