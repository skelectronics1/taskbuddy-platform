import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ALLOWED_ORIGINS = new Set([
  "https://taskbuddy-partner.pages.dev",
  "https://taskbuddy-founder-private.pages.dev",
  "https://taskbuddy-customer.pages.dev",
  "https://taskbuddy-platform.pages.dev",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
]);

const BUCKETS: Record<string, string> = {
  aadhaar: "partner-kyc-private",
  pan: "partner-kyc-private",
  driving_license: "partner-kyc-private",
  face: "partner-live-photos-private",
  skill_certificate: "partner-skills-private",
  marksheet: "partner-skills-private",
};

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function response(body: unknown, status: number, origin: string | null) {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return new Response(JSON.stringify(body), { status, headers });
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function enabled(db: any, key: string) {
  const { data, error } = await db.from("taskbuddy_feature_controls")
    .select("enabled").eq("feature_key", key).maybeSingle();
  if (error) throw new Error("FEATURE_CONTROL_LOOKUP_FAILED:" + key);
  return data?.enabled === true;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") {
    const headers = new Headers({
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    });
    if (origin && ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
    return new Response(null, { status: 204, headers });
  }
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return response({ error: "Origin not allowed" }, 403, null);
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return response({ error: "Secure KYC workflow is not configured" }, 503, origin);
  }

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token) return response({ error: "Sign in is required" }, 401, origin);

  const auth = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await auth.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user) return response({ error: "Session is invalid" }, 401, origin);

  const metadata = user.app_metadata ?? {};
  const roles = Array.isArray(metadata.taskbuddy_roles) ? metadata.taskbuddy_roles : [metadata.taskbuddy_role];
  const role = String(metadata.taskbuddy_role ?? "");
  const caller = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "start_capture") {
      if (!roles.includes("partner")) return response({ error: "Partner role required" }, 403, origin);
      if (!await enabled(db, "partner_app")) return response({ error: "Partner app is currently disabled" }, 503, origin);

      if (body.consent !== true || typeof body.consent_version !== "string" || !body.consent_version.trim()) {
        return response({ error: "Explicit, versioned consent is required for every KYC, face and Skills capture" }, 400, origin);
      }
      const consentVersion = body.consent_version.trim().slice(0, 80);
      const consentAt = new Date().toISOString();
      const documentType = String(body.document_type ?? "");
      if (!Object.hasOwn(BUCKETS, documentType)) return response({ error: "Unsupported document type" }, 400, origin);
      const documentSide = String(body.document_side ?? (documentType === "aadhaar" || documentType === "pan" || documentType === "driving_license" ? "front" : "single"));
      if (documentType === "aadhaar" && !["front", "back"].includes(documentSide)) return response({ error: "Aadhaar front and back must be captured separately" }, 400, origin);
      if (documentType !== "aadhaar" && documentSide !== (documentType === "pan" || documentType === "driving_license" ? "front" : "single")) {
        return response({ error: "Invalid document side for this capture" }, 400, origin);
      }

      const isSkill = documentType === "skill_certificate" || documentType === "marksheet";
      let enrollment: any = null;

      if (isSkill) {
        if (!await enabled(db, "partner_skills") || !await enabled(db, "partner_skill_documents")) {
          return response({ error: "Partner skill verification is currently disabled" }, 503, origin);
        }
        const { data: profile, error } = await db.from("partner_profiles")
          .select("onboarding_status").eq("user_id", user.id).maybeSingle();
        if (error || profile?.onboarding_status !== "verified") {
          return response({ error: "Core Partner account approval is required before Skills verification" }, 403, origin);
        }
        const { data: approvedEnrollment, error: approvedEnrollmentError } = await db.from("partner_kyc_enrollments")
          .select("id").eq("partner_user_id", user.id).eq("is_current", true).eq("status", "approved").maybeSingle();
        if (approvedEnrollmentError || !approvedEnrollment) {
          return response({ error: "Approved KYC enrollment is required before Skills verification" }, 403, origin);
        }
        enrollment = approvedEnrollment;
      } else {
        if (!await enabled(db, "partner_kyc_provider")) return response({ error: "Partner KYC capture is currently disabled" }, 503, origin);
        if (body.consent !== true || typeof body.consent_version !== "string" || !body.consent_version.trim()) {
          return response({ error: "Explicit KYC consent and consent version are required" }, 400, origin);
        }

        const { data: current, error: currentError } = await db.from("partner_kyc_enrollments")
          .select("*").eq("partner_user_id", user.id).eq("is_current", true).maybeSingle();
        if (currentError) throw currentError;
        enrollment = current;

        if (!enrollment || enrollment.status === "approved" || enrollment.status === "rejected") {
          if (enrollment?.is_current) {
            const { error } = await db.from("partner_kyc_enrollments")
              .update({ is_current: false, updated_at: new Date().toISOString() }).eq("id", enrollment.id);
            if (error) throw error;
          }
          const { data: previous } = await db.from("partner_kyc_enrollments")
            .select("enrollment_version").eq("partner_user_id", user.id)
            .order("enrollment_version", { ascending: false }).limit(1).maybeSingle();
          const { data: created, error } = await db.from("partner_kyc_enrollments").insert({
            partner_user_id: user.id,
            enrollment_version: Number(previous?.enrollment_version ?? 0) + 1,
            is_current: true,
            workflow_stage: "aadhaar",
            status: "draft",
            consent_version: consentVersion,
            consent_at: consentAt,
          }).select("*").single();
          if (error || !created) throw error ?? new Error("KYC_ENROLLMENT_CREATE_FAILED");
          enrollment = created;
        }

        const expectedStage: Record<string, string> = {
          aadhaar: "aadhaar",
          pan: "pan",
          driving_license: "driving_license",
          face: "face_enrollment",
        };
        if (enrollment.workflow_stage !== expectedStage[documentType]) {
          return response({ error: "KYC document is out of order", required_stage: enrollment.workflow_stage }, 409, origin);
        }
        if (documentType === "face" && Number(enrollment.face_attempts ?? 0) >= 3) {
          return response({ error: "Face verification attempts exhausted; Admin review is required" }, 409, origin);
        }
      }

      const captureToken = randomToken();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      const { data: session, error: sessionError } = await db.from("partner_kyc_capture_sessions").insert({
        partner_user_id: user.id,
        enrollment_id: enrollment?.id ?? null,
        document_type: documentType,
        document_side: documentSide,
        nonce_hash: await sha256(captureToken),
        status: "issued",
        expires_at: expiresAt,
        consent_version: consentVersion,
        consent_at: consentAt,
        capture_platform: ["android", "ios", "web"].includes(String(body.platform)) ? body.platform : "android",
        capture_attestation: { mode: "native_camera_required", verification: "client_capture_not_cryptographically_attested" },
      }).select("id,document_type,document_side,expires_at").single();
      if (sessionError || !session) throw sessionError ?? new Error("CAPTURE_SESSION_CREATE_FAILED");
      return response({
        success: true,
        capture_session_id: session.id,
        capture_token: captureToken,
        document_type: session.document_type,
        document_side: session.document_side,
        expires_at: session.expires_at,
        upload_source: "in_app_camera_only",
      }, 200, origin);
    }

    if (action === "create_upload_url") {
      if (!roles.includes("partner")) return response({ error: "Partner role required" }, 403, origin);
      const sessionId = String(body.capture_session_id ?? "");
      const captureToken = String(body.capture_token ?? "");
      const mimeType = String(body.mime_type ?? "");
      const extension = MIME_EXTENSIONS[mimeType];
      if (!sessionId || !captureToken || !extension) return response({ error: "Valid capture session, token and image MIME type are required" }, 400, origin);

      const { data: session, error } = await db.from("partner_kyc_capture_sessions")
        .select("*").eq("id", sessionId).eq("partner_user_id", user.id).maybeSingle();
      if (error || !session) return response({ error: "Capture session not found" }, 404, origin);
      if (session.status !== "issued" || new Date(session.expires_at).getTime() <= Date.now()) {
        return response({ error: "Capture session expired or already used" }, 409, origin);
      }
      if (await sha256(captureToken) !== session.nonce_hash) return response({ error: "Capture token is invalid" }, 403, origin);
      if (session.object_path) return response({ error: "Upload URL was already issued for this session" }, 409, origin);

      const bucket = BUCKETS[session.document_type];
      const path = user.id + "/" + session.document_type + "/" + session.document_side + "/" + session.id + "." + extension;
      const { data: signed, error: signedError } = await db.storage.from(bucket).createSignedUploadUrl(path, { upsert: false });
      if (signedError || !signed) throw signedError ?? new Error("SIGNED_UPLOAD_URL_FAILED");
      const { error: updateError } = await db.from("partner_kyc_capture_sessions")
        .update({ object_path: path, mime_type: mimeType, capture_attestation: { mode: "native_camera_required", upload_url_issued_at: new Date().toISOString() } })
        .eq("id", session.id).eq("status", "issued");
      if (updateError) throw updateError;
      return response({ success: true, bucket, path, signed_upload_url: signed.signedUrl, token: signed.token }, 200, origin);
    }

    if (action === "complete_capture") {
      if (!roles.includes("partner")) return response({ error: "Partner role required" }, 403, origin);
      const sessionId = String(body.capture_session_id ?? "");
      const captureToken = String(body.capture_token ?? "");
      if (!sessionId || !captureToken) return response({ error: "Capture session and token are required" }, 400, origin);
      const { data: session, error } = await db.from("partner_kyc_capture_sessions")
        .select("*").eq("id", sessionId).eq("partner_user_id", user.id).maybeSingle();
      if (error || !session) return response({ error: "Capture session not found" }, 404, origin);
      if (session.status !== "issued" || !session.object_path || new Date(session.expires_at).getTime() <= Date.now()) {
        return response({ error: "Capture session is not ready to complete" }, 409, origin);
      }
      if (await sha256(captureToken) !== session.nonce_hash) return response({ error: "Capture token is invalid" }, 403, origin);

      const bucket = BUCKETS[session.document_type];
      const folder = user.id + "/" + session.document_type + "/" + session.document_side;
      const filename = session.object_path.split("/").pop();
      const { data: files, error: listError } = await db.storage.from(bucket).list(folder, { search: filename, limit: 10 });
      if (listError || !files?.some((file: any) => file.name === filename)) {
        return response({ error: "Uploaded evidence was not found in private storage" }, 409, origin);
      }
      const { data: readLink, error: readLinkError } = await db.storage.from(bucket).createSignedUrl(session.object_path, 60);
      if (readLinkError || !readLink?.signedUrl) throw readLinkError ?? new Error("EVIDENCE_HEAD_CHECK_URL_FAILED");
      const head = await fetch(readLink.signedUrl, { method: "HEAD" });
      if (!head.ok || head.headers.get("content-type") !== session.mime_type) {
        return response({ error: "Uploaded file type does not match the capture session" }, 415, origin);
      }
      const contentLength = Number(head.headers.get("content-length") ?? "0");
      const maxBytes = session.document_type === "face" ? 5 * 1024 * 1024 :
        (session.document_type === "skill_certificate" || session.document_type === "marksheet" ? 15 * 1024 * 1024 : 10 * 1024 * 1024);
      if (Number.isFinite(contentLength) && contentLength > maxBytes) {
        return response({ error: "Captured file exceeds the allowed size" }, 413, origin);
      }

      const now = new Date().toISOString();
      const { error: sessionUpdateError } = await db.from("partner_kyc_capture_sessions")
        .update({ status: "uploaded", consumed_at: now, capture_attestation: { mode: "native_camera_required", integrity: "not_provider_attested", completed_at: now } })
        .eq("id", session.id).eq("status", "issued");
      if (sessionUpdateError) throw sessionUpdateError;

      if (session.document_type === "aadhaar" || session.document_type === "pan" || session.document_type === "driving_license") {
        const { data: enrollment, error: enrollmentError } = await db.from("partner_kyc_enrollments")
          .select("id").eq("partner_user_id", user.id).eq("is_current", true).maybeSingle();
        if (enrollmentError || !enrollment) throw enrollmentError ?? new Error("CURRENT_KYC_ENROLLMENT_NOT_FOUND");
        const { error: caseError } = await db.from("partner_kyc_review_cases").insert({
          partner_user_id: user.id,
          enrollment_id: enrollment.id,
          capture_session_id: session.id,
          document_type: session.document_type,
          document_side: session.document_side,
          review_status: "pending",
          capture_method: "in_app_camera",
          storage_bucket: bucket,
          storage_object_path: session.object_path,
          source_provider: "manual_review",
          ocr_validation_status: "not_checked",
          qr_validation_status: "not_checked",
          extracted_fields: {},
          field_confidence: {},
        });
        if (caseError) throw caseError;
      } else if (session.document_type === "face") {
        const { data: enrollment, error: enrollmentError } = await db.from("partner_kyc_enrollments")
          .select("id,face_attempts").eq("partner_user_id", user.id).eq("is_current", true).maybeSingle();
        if (enrollmentError || !enrollment) throw enrollmentError ?? new Error("CURRENT_KYC_ENROLLMENT_NOT_FOUND");
        const { error: photoError } = await db.from("partner_live_photos").insert({
          partner_user_id: user.id,
          object_path: session.object_path,
          mime_type: session.mime_type ?? "image/jpeg",
          captured_at: now,
          capture_method: "in_app_camera",
          capture_session_id: session.id,
          status: "pending",
        });
        if (photoError) throw photoError;
        const { error: faceUpdateError } = await db.from("partner_kyc_enrollments")
          .update({ face_liveness_status: "pending", face_attempts: Number(enrollment.face_attempts ?? 0) + 1, updated_at: now })
          .eq("id", enrollment.id);
        if (faceUpdateError) throw faceUpdateError;
        return response({
          success: true,
          status: "pending_liveness_provider",
          message: "Face capture saved privately. No liveness or identity match is claimed until an approved verifier returns a result.",
        }, 200, origin);
      } else {
        const { data: profile, error: profileError } = await db.from("partner_profiles")
          .select("onboarding_status").eq("user_id", user.id).maybeSingle();
        if (profileError || profile?.onboarding_status !== "verified") {
          return response({ error: "Partner account approval is required before Skills submission" }, 403, origin);
        }
        const skillDocumentType = ["certificate", "license", "qualification", "experience", "other"].includes(String(body.skill_document_type))
          ? String(body.skill_document_type) : (session.document_type === "marksheet" ? "qualification" : "certificate");
        const { error: skillError } = await db.from("partner_skill_documents").insert({
          partner_user_id: user.id,
          skill_name: String(body.skill_name ?? "Skill document").slice(0, 120),
          document_type: skillDocumentType,
          object_path: session.object_path,
          status: "pending",
          capture_method: "in_app_camera",
          source_provider: "manual_review",
          capture_session_id: session.id,
          capture_attestation: { capture_session_id: session.id, integrity: "not_provider_attested" },
          extracted_fields: {},
          qr_validation_status: "not_checked",
          source_verification_status: "not_checked",
        });
        if (skillError) throw skillError;
      }

      return response({
        success: true,
        status: "pending_admin_review",
        message: "Private evidence saved. OCR, QR/source verification and Admin review are still pending.",
      }, 200, origin);
    }

    if (action === "process_retention_queue") {
      if (!roles.includes("admin")) return response({ error: "Founder Admin role required for evidence deletion" }, 403, origin);
      const enrollmentId = String(body.enrollment_id ?? "");
      let query = db.from("partner_kyc_retention_jobs")
        .select("id,enrollment_id,partner_user_id,storage_bucket,storage_object_path,evidence_type,status,legal_hold,attempts")
        .in("status", ["pending", "failed", "held"])
        .lte("delete_after", new Date().toISOString())
        .order("created_at", { ascending: true })
        .limit(50);
      if (enrollmentId) query = query.eq("enrollment_id", enrollmentId);
      const { data: jobs, error: jobsError } = await query;
      if (jobsError) throw jobsError;
      let deleted = 0, held = 0, failed = 0;
      for (const job of jobs ?? []) {
        if (job.legal_hold) {
          await db.from("partner_kyc_retention_jobs").update({ status: "held" }).eq("id", job.id);
          held++;
          continue;
        }
        await db.from("partner_kyc_retention_jobs").update({
          status: "processing", attempts: Number(job.attempts ?? 0) + 1
        }).eq("id", job.id);
        const { error: removeError } = await db.storage.from(job.storage_bucket).remove([job.storage_object_path]);
        if (removeError) {
          await db.from("partner_kyc_retention_jobs").update({
            status: "failed", last_error: String(removeError.message ?? "Storage deletion failed").slice(0, 500)
          }).eq("id", job.id);
          failed++;
          continue;
        }
        const now = new Date().toISOString();
        let metadataError: any = null;
        if (job.evidence_type === "identity_document") {
          const result = await db.from("partner_kyc_review_cases")
            .update({ retention_status: "deleted", deleted_at: now })
            .eq("storage_bucket", job.storage_bucket).eq("storage_object_path", job.storage_object_path);
          metadataError = result.error;
        } else if (job.evidence_type === "live_face") {
          const result = await db.from("partner_live_photos")
            .update({ retention_status: "deleted", deleted_at: now })
            .eq("object_path", job.storage_object_path);
          metadataError = result.error;
        } else if (job.evidence_type === "skill_document") {
          const result = await db.from("partner_skill_documents")
            .update({ retention_status: "deleted", deleted_at: now })
            .eq("object_path", job.storage_object_path);
          metadataError = result.error;
        }
        if (metadataError) {
          await db.from("partner_kyc_retention_jobs").update({
            status: "failed", last_error: String(metadataError.message ?? "Retention metadata update failed").slice(0, 500)
          }).eq("id", job.id);
          failed++;
          continue;
        }
        const { error: jobUpdateError } = await db.from("partner_kyc_retention_jobs").update({
          status: "deleted", processed_at: now, last_error: null
        }).eq("id", job.id);
        if (jobUpdateError) throw jobUpdateError;
        await db.from("partner_kyc_access_audit").insert({
          actor_user_id: user.id, partner_user_id: job.partner_user_id,
          resource_type: job.evidence_type === "skill_document" ? "skill_document" : "personal_kyc", resource_id: job.id, action: "delete_evidence"
        });
        deleted++;
      }
      return response({ success: true, processed: jobs?.length ?? 0, deleted, held, failed }, 200, origin);
    }

    if (action === "admin_signed_evidence_url") {
      const { data: canReadKyc, error: permissionError } = await caller.rpc("taskbuddy_admin_has_permission", { required_permission: "kyc.read" });
      if (!roles.includes("admin") && (permissionError || canReadKyc !== true)) {
        return response({ error: "Authorized KYC reviewer permission required" }, 403, origin);
      }
      const recordType = String(body.record_type ?? "");
      const recordId = String(body.record_id ?? "");
      if (!recordId) return response({ error: "Evidence record ID is required" }, 400, origin);
      let bucket = "";
      let objectPath = "";
      if (recordType === "kyc_case") {
        const { data: record, error } = await db.from("partner_kyc_review_cases")
          .select("partner_user_id,storage_bucket,storage_object_path").eq("id", recordId).maybeSingle();
        if (error || !record) return response({ error: "KYC evidence record not found" }, 404, origin);
        bucket = String(record.storage_bucket ?? "");
        objectPath = String(record.storage_object_path ?? "");
        if (bucket !== "partner-kyc-private") return response({ error: "KYC evidence bucket is not permitted" }, 403, origin);
      } else if (recordType === "skill_document") {
        const { data: record, error } = await db.from("partner_skill_documents")
          .select("partner_user_id,object_path").eq("id", recordId).maybeSingle();
        if (error || !record) return response({ error: "Skill evidence record not found" }, 404, origin);
        bucket = "partner-skills-private";
        objectPath = String(record.object_path ?? "");
      } else if (recordType === "live_face") {
        const { data: record, error } = await db.from("partner_live_photos")
          .select("partner_user_id,object_path").eq("id", recordId).maybeSingle();
        if (error || !record) return response({ error: "Face evidence record not found" }, 404, origin);
        bucket = "partner-live-photos-private";
        objectPath = String(record.object_path ?? "");
      } else {
        return response({ error: "Unsupported evidence record type" }, 400, origin);
      }
      if (!objectPath || objectPath.startsWith("/") || objectPath.includes("..")) {
        return response({ error: "Evidence path is invalid" }, 400, origin);
      }
      const partnerUserId = recordType === "kyc_case"
        ? String((await db.from("partner_kyc_review_cases").select("partner_user_id").eq("id", recordId).single()).data?.partner_user_id ?? "")
        : String((await db.from(recordType === "skill_document" ? "partner_skill_documents" : "partner_live_photos").select("partner_user_id").eq("id", recordId).single()).data?.partner_user_id ?? "");
      if (!partnerUserId || !objectPath.startsWith(partnerUserId + "/")) {
        return response({ error: "Evidence owner/path binding could not be verified" }, 403, origin);
      }
      const auditResourceType = recordType === "kyc_case" ? "personal_kyc" :
        (recordType === "live_face" ? "live_photo" : "skill_document");
      const { error: auditError } = await db.from("partner_kyc_access_audit").insert({
        actor_user_id: user.id, partner_user_id: partnerUserId,
        resource_type: auditResourceType, resource_id: recordId, action: "open_document"
      });
      if (auditError) throw auditError;
      const { data: signed, error: signedError } = await db.storage.from(bucket).createSignedUrl(objectPath, 60);
      if (signedError || !signed?.signedUrl) throw signedError ?? new Error("ADMIN_EVIDENCE_SIGN_URL_FAILED");
      return response({ success: true, signed_url: signed.signedUrl, expires_in_seconds: 60 }, 200, origin);
    }

    return response({ error: "Unsupported KYC workflow action" }, 400, origin);
  } catch (error) {
    console.error("Partner KYC workflow failed", error instanceof Error ? error.message : "unknown error");
    return response({ error: "KYC workflow could not be completed safely" }, 500, origin);
  }
});
