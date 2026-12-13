import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = new Set([
  "https://taskbuddy-founder-private.pages.dev",
  "https://taskbuddy-platform.pages.dev",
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
