-- TaskBuddy Partner KYC v2: ordered enrollment, provider-neutral verification,
-- approved identity profile sync, post-approval skills gate, and DigiLocker adapter foundation.
-- Additive only. No raw biometric templates, full Aadhaar/PAN numbers, OAuth tokens,
-- or unmasked identity documents are stored in these metadata tables.

begin;

-- Extend the existing KYC audit action vocabulary for post-approval evidence deletion.
alter table public.partner_kyc_access_audit
  drop constraint if exists partner_kyc_access_audit_action_check;
alter table public.partner_kyc_access_audit
  add constraint partner_kyc_access_audit_action_check
  check (action in ('view_metadata','open_document','approve','reject','delete_evidence'));

-- Face authentication is a separate Admin-controlled security feature and ships OFF.
insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked)
values (
  'partner_face_authentication',
  'Partner Face Authentication',
  'Require live face match and liveness at supported Partner app entry points. Requires an approved biometric verifier and an accessible fallback.',
  false,
  'partner_controls',
  true
)
on conflict (feature_key) do nothing;

alter table public.partner_profiles
  add column if not exists legal_name text,
  add column if not exists father_name text,
  add column if not exists gender text,
  add column if not exists residential_address jsonb,
  add column if not exists kyc_enrollment_id uuid,
  add column if not exists kyc_verified_at timestamptz,
  add column if not exists kyc_source text;

alter table public.partner_kyc_review_cases
  add column if not exists document_side text not null default 'single',
  add column if not exists capture_method text not null default 'legacy_upload',
  add column if not exists storage_bucket text,
  add column if not exists storage_object_path text,
  add column if not exists qr_validation_status text not null default 'not_checked',
  add column if not exists ocr_validation_status text not null default 'not_checked',
  add column if not exists source_provider text not null default 'manual_review',
  add column if not exists source_verification_status text not null default 'not_checked',
  add column if not exists provider_reference text,
  add column if not exists field_confidence jsonb not null default '{}'::jsonb,
  add column if not exists masked_identifier text,
  add column if not exists face_comparison_status text not null default 'not_compared',
  add column if not exists face_comparison_confidence numeric(5,4),
  add column if not exists face_comparison_details jsonb not null default '{}'::jsonb,
  add column if not exists retention_status text not null default 'pending_review',
  add column if not exists deleted_at timestamptz,
  add constraint partner_kyc_review_document_side_check check (document_side in ('front','back','single')),
  add constraint partner_kyc_review_capture_method_check
    check (capture_method in ('in_app_camera','digilocker','authorized_provider','manual_review','legacy_upload')),
  add constraint partner_kyc_review_qr_status_check
    check (qr_validation_status in ('not_checked','not_present','not_supported','valid','invalid','mismatch','unavailable','manual_review')),
  add constraint partner_kyc_review_ocr_status_check
    check (ocr_validation_status in ('not_checked','passed','low_confidence','mismatch','failed','manual_review')),
  add constraint partner_kyc_review_source_provider_check
    check (source_provider in ('camera_ocr','digilocker','authorized_provider','manual_review','legacy')),
  add constraint partner_kyc_review_source_status_check
    check (source_verification_status in ('not_checked','verified','mismatch','unavailable','not_supported','manual_review')),
  add constraint partner_kyc_no_full_aadhaar_or_pan_check
    check (
      extracted_fields::text !~ '[0-9]{12}'
      and extracted_fields::text !~ '[A-Z]{5}[0-9]{4}[A-Z]'
      and issuer_verification::text !~ '[0-9]{12}'
      and issuer_verification::text !~ '[A-Z]{5}[0-9]{4}[A-Z]'
      and coalesce(masked_identifier,'') !~ '[0-9]{12}'
      and coalesce(masked_identifier,'') !~ '[A-Z]{5}[0-9]{4}[A-Z]'
    );

create table if not exists public.partner_kyc_enrollments (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  enrollment_version integer not null default 1 check (enrollment_version > 0),
  is_current boolean not null default true,
  workflow_stage text not null default 'aadhaar'
    check (workflow_stage in ('aadhaar','pan','driving_license','face_enrollment','admin_review','completed')),
  status text not null default 'draft'
    check (status in ('draft','in_progress','submitted','under_review','manual_review','approved','rejected')),
  legal_name text,
  father_name text,
  gender text,
  date_of_birth date,
  residential_address jsonb not null default '{}'::jsonb
    check (jsonb_typeof(residential_address) = 'object'),
  identity_fields_confidence jsonb not null default '{}'::jsonb,
  verification_provider text not null default 'camera_ocr'
    check (verification_provider in ('camera_ocr','digilocker','authorized_provider','manual_review')),
  provider_reference text,
  provider_document_references jsonb not null default '{}'::jsonb,
  consent_version text,
  consent_at timestamptz,
  face_liveness_status text not null default 'not_started'
    check (face_liveness_status in ('not_started','pending','passed','failed','manual_review','manual_verified')),
  face_match_status text not null default 'not_compared'
    check (face_match_status in ('not_compared','matched','mismatch','manual_review')),
  face_attempts smallint not null default 0 check (face_attempts between 0 and 3),
  face_reference_id text,
  face_match_admin_reviewed boolean not null default false,
  face_match_admin_note text,
  face_match_results jsonb not null default '{}'::jsonb,
  submitted_at timestamptz,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists partner_kyc_enrollments_one_current_per_partner_idx
  on public.partner_kyc_enrollments(partner_user_id) where is_current;
create index if not exists partner_kyc_enrollments_status_idx
  on public.partner_kyc_enrollments(status, submitted_at desc);
create index if not exists partner_kyc_enrollments_partner_idx
  on public.partner_kyc_enrollments(partner_user_id, updated_at desc);
alter table public.partner_kyc_review_cases
  add column if not exists enrollment_id uuid references public.partner_kyc_enrollments(id) on delete cascade,
  add column if not exists admin_note text,
  add column if not exists document_side text not null default 'single',
  add column if not exists capture_session_id uuid;


create table if not exists public.partner_kyc_provider_events (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  enrollment_id uuid references public.partner_kyc_enrollments(id) on delete set null,
  provider_key text not null check (provider_key in ('camera_ocr','digilocker','authorized_provider','manual_review')),
  document_type text not null check (document_type in ('aadhaar','pan','driving_license','face','other')),
  event_type text not null,
  provider_reference text,
  provider_document_reference text,
  status text not null check (status in ('initiated','consent_granted','received','verified','mismatch','failed','expired','manual_review')),
  response_digest text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists partner_kyc_provider_events_partner_idx
  on public.partner_kyc_provider_events(partner_user_id, occurred_at desc);
create index if not exists partner_kyc_provider_events_reference_idx
  on public.partner_kyc_provider_events(provider_key, provider_reference)
  where provider_reference is not null;

alter table public.partner_skill_documents
  add column if not exists capture_method text not null default 'legacy_upload',
  add column if not exists source_provider text not null default 'manual_upload',
  add column if not exists capture_attestation jsonb not null default '{}'::jsonb,
  add column if not exists extracted_fields jsonb not null default '{}'::jsonb,
  add column if not exists qr_validation_status text not null default 'not_checked',
  add column if not exists source_verification_status text not null default 'not_checked',
  add constraint partner_skill_capture_method_check
    check (capture_method in ('in_app_camera','digilocker','authorized_provider','manual_review','legacy_upload')),
  add constraint partner_skill_qr_status_check
    check (qr_validation_status in ('not_checked','not_present','not_supported','valid','invalid','mismatch','unavailable','manual_review')),
  add constraint partner_skill_source_status_check
    check (source_verification_status in ('not_checked','verified','mismatch','unavailable','manual_review')),
  add column if not exists retention_status text not null default 'pending_review'
    check (retention_status in ('pending_review','pending_delete','deleted','held','failed')),
  add column if not exists deleted_at timestamptz;

-- The Partner can read own enrollment status. Only Admin can make review decisions.
alter table public.partner_kyc_enrollments enable row level security;
alter table public.partner_kyc_provider_events enable row level security;
grant select, insert, update on public.partner_kyc_enrollments to authenticated;
grant select on public.partner_kyc_provider_events to authenticated;

drop policy if exists "Partner reads own KYC enrollment" on public.partner_kyc_enrollments;
create policy "Partner reads own KYC enrollment"
on public.partner_kyc_enrollments for select to authenticated
using (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');

drop policy if exists "Admin reads KYC enrollments" on public.partner_kyc_enrollments;
create policy "Admin reads KYC enrollments"
on public.partner_kyc_enrollments for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin'
  or (select public.taskbuddy_admin_has_permission('kyc.read')));

drop policy if exists "Partner creates own draft KYC enrollment" on public.partner_kyc_enrollments;
create policy "Partner creates own draft KYC enrollment"
on public.partner_kyc_enrollments for insert to authenticated
with check (partner_user_id = (select auth.uid())
  and (select public.taskbuddy_app_role()) = 'partner'
  and status = 'draft'
  and reviewed_by is null
  and approved_at is null);

drop policy if exists "Admin reviews KYC enrollment" on public.partner_kyc_enrollments;
create policy "Admin reviews KYC enrollment"
on public.partner_kyc_enrollments for update to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin'
  and (status not in ('approved','rejected') or (reviewed_by = (select auth.uid()) and reviewed_at is not null)));

drop policy if exists "Partner reads own KYC provider events" on public.partner_kyc_provider_events;
create policy "Partner reads own KYC provider events"
on public.partner_kyc_provider_events for select to authenticated
using (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner');

drop policy if exists "Admin reads KYC provider events" on public.partner_kyc_provider_events;
create policy "Admin reads KYC provider events"
on public.partner_kyc_provider_events for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin'
  or (select public.taskbuddy_admin_has_permission('kyc.read')));

-- Skill and certificate verification is a separate stage after account approval.
drop policy if exists "Partners submit own skill documents" on public.partner_skill_documents;

-- Enforce the required Aadhaar -> PAN -> Driving Licence -> Face -> Admin sequence.
drop policy if exists "Partner creates own draft KYC enrollment" on public.partner_kyc_enrollments;
create policy "Partner creates own draft KYC enrollment"
on public.partner_kyc_enrollments for insert to authenticated
with check (partner_user_id = (select auth.uid())
  and (select public.taskbuddy_app_role()) = 'partner'
  and status = 'draft'
  and consent_version is not null
  and consent_at is not null
  and reviewed_by is null
  and approved_at is null);

create or replace function public.guard_partner_kyc_stage_transition()
returns trigger
language plpgsql
set search_path = ''
as $stageguard$
declare v_allowed boolean := false;
begin
  if new.workflow_stage is not distinct from old.workflow_stage then return new; end if;
  if old.workflow_stage = 'aadhaar' and new.workflow_stage = 'pan' then
    v_allowed := exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
      and exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='back' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'));
  elsif old.workflow_stage = 'pan' and new.workflow_stage = 'driving_license' then
    v_allowed := exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
      and exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='back' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
      and exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type)='pan' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'));
  elsif old.workflow_stage = 'driving_license' and new.workflow_stage = 'face_enrollment' then
    v_allowed := exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
      and exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='back' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
      and exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type)='pan' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
      and exists(select 1 from public.partner_kyc_review_cases c
      where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id and lower(c.document_type) in ('driving_license','driving licence','dl') and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'));
  elsif old.workflow_stage = 'face_enrollment' and new.workflow_stage = 'admin_review' then
    v_allowed := new.face_liveness_status in ('passed','manual_review','manual_verified')
      or (new.face_liveness_status='failed' and new.face_attempts=3);
  elsif old.workflow_stage = 'admin_review' and new.workflow_stage = 'completed' then
    v_allowed := new.status='approved';
  end if;
  if not v_allowed then
    raise exception 'PARTNER_KYC_STAGE_ORDER_VIOLATION';
  end if;
  return new;
end;
$stageguard$;

drop trigger if exists guard_partner_kyc_stage_transition on public.partner_kyc_enrollments;
create trigger guard_partner_kyc_stage_transition
before update of workflow_stage on public.partner_kyc_enrollments
for each row execute function public.guard_partner_kyc_stage_transition();

create or replace function public.route_partner_kyc_face_to_admin_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $face_route$
begin
  if new.workflow_stage='face_enrollment' and (
    (new.face_liveness_status in ('passed','manual_review','manual_verified')
      and new.face_match_status in ('matched','mismatch','manual_review'))
    or new.face_liveness_status='manual_review'
    or (new.face_liveness_status='failed' and new.face_attempts=3)
  ) then
    update public.partner_kyc_enrollments
      set workflow_stage='admin_review',
          status=case
            when new.face_liveness_status='failed' or new.face_liveness_status='manual_review' or new.face_match_status in ('mismatch','manual_review')
              then 'manual_review'
            else 'under_review'
          end,
          submitted_at=coalesce(new.submitted_at,now()),
          updated_at=now()
    where id=new.id and workflow_stage='face_enrollment';
  end if;
  return new;
end;
$face_route$;

drop trigger if exists route_partner_kyc_face_to_admin_review on public.partner_kyc_enrollments;
create trigger route_partner_kyc_face_to_admin_review
after update of face_liveness_status,face_match_status,face_attempts on public.partner_kyc_enrollments
for each row execute function public.route_partner_kyc_face_to_admin_review();

revoke all on function public.route_partner_kyc_face_to_admin_review() from public, anon, authenticated;

create or replace function public.advance_partner_kyc_after_document_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $stage$
declare v_enrollment public.partner_kyc_enrollments%rowtype;
begin
  if new.review_status='verified' and old.review_status is distinct from new.review_status then
    select * into v_enrollment from public.partner_kyc_enrollments
    where id=new.enrollment_id and partner_user_id=new.partner_user_id for update;
    if found and v_enrollment.status in ('draft','in_progress','submitted','under_review') then
      if lower(new.document_type)='aadhaar' and v_enrollment.workflow_stage='aadhaar'
        and exists(select 1 from public.partner_kyc_review_cases c where c.enrollment_id=new.enrollment_id and c.partner_user_id=new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
        and exists(select 1 from public.partner_kyc_review_cases c where c.enrollment_id=new.enrollment_id and c.partner_user_id=new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='back' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review')) then
        update public.partner_kyc_enrollments set workflow_stage='pan',status='in_progress',updated_at=now()
        where id=v_enrollment.id;
      elsif lower(new.document_type)='pan' and new.document_side='front' and v_enrollment.workflow_stage='pan'
        and exists(select 1 from public.partner_kyc_review_cases c where c.enrollment_id=new.enrollment_id and c.partner_user_id=new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
        and exists(select 1 from public.partner_kyc_review_cases c where c.enrollment_id=new.enrollment_id and c.partner_user_id=new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='back' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review')) then
        update public.partner_kyc_enrollments set workflow_stage='driving_license',status='in_progress',updated_at=now()
        where id=v_enrollment.id;
      elsif lower(new.document_type) in ('driving_license','driving licence','dl') and new.document_side='front'
        and v_enrollment.workflow_stage='driving_license'
        and exists(select 1 from public.partner_kyc_review_cases c where c.enrollment_id=new.enrollment_id and c.partner_user_id=new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
        and exists(select 1 from public.partner_kyc_review_cases c where c.enrollment_id=new.enrollment_id and c.partner_user_id=new.partner_user_id and lower(c.document_type)='aadhaar' and c.document_side='back' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review'))
        and exists(select 1 from public.partner_kyc_review_cases c where c.enrollment_id=new.enrollment_id and c.partner_user_id=new.partner_user_id and lower(c.document_type)='pan' and c.document_side='front' and c.review_status='verified' and c.ocr_validation_status in ('passed','manual_review') and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review') and c.source_verification_status in ('verified','manual_review')) then
        update public.partner_kyc_enrollments set workflow_stage='face_enrollment',status='in_progress',updated_at=now()
        where id=v_enrollment.id;
      end if;
    end if;
  end if;
  return new;
end;
$stage$;

drop trigger if exists advance_partner_kyc_after_document_review on public.partner_kyc_review_cases;
create trigger advance_partner_kyc_after_document_review
after update of review_status on public.partner_kyc_review_cases
for each row execute function public.advance_partner_kyc_after_document_review();

-- Reuse existing private buckets; enforce ordered KYC uploads and scoped review access.
create table if not exists public.partner_kyc_capture_sessions (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  enrollment_id uuid references public.partner_kyc_enrollments(id) on delete cascade,
  document_type text not null check (document_type in ('aadhaar','pan','driving_license','face','skill_certificate','marksheet')),
  document_side text not null default 'single' check (document_side in ('front','back','single')),
  nonce_hash text not null,
  status text not null default 'issued' check (status in ('issued','uploaded','consumed','expired','cancelled')),
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  capture_platform text check (capture_platform in ('android','ios','web')),
  mime_type text check (mime_type in ('image/jpeg','image/png','image/webp')),
  consent_version text,
  consent_at timestamptz,
  capture_attestation jsonb not null default '{}'::jsonb,
  object_path text,
  created_at timestamptz not null default now(),
  check (expires_at > issued_at),
  check (status not in ('uploaded','consumed') or (object_path is not null and consumed_at is not null and consent_version is not null and consent_at is not null))
);
create index if not exists partner_kyc_capture_sessions_partner_idx
  on public.partner_kyc_capture_sessions(partner_user_id, issued_at desc);
alter table public.partner_skill_documents
  add column if not exists capture_session_id uuid references public.partner_kyc_capture_sessions(id);
alter table public.partner_kyc_review_cases
  add column if not exists capture_session_id uuid references public.partner_kyc_capture_sessions(id);
alter table public.partner_live_photos
  add column if not exists capture_method text not null default 'legacy_capture'
    check (capture_method in ('in_app_camera','legacy_capture','authorized_provider','manual_review')),
  add column if not exists capture_session_id uuid references public.partner_kyc_capture_sessions(id);
alter table public.partner_live_photos
  add column if not exists retention_status text not null default 'pending_review'
    check (retention_status in ('pending_review','pending_delete','deleted','held','failed')),
  add column if not exists deleted_at timestamptz;

create table if not exists public.partner_kyc_retention_jobs (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.partner_kyc_enrollments(id) on delete cascade,
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  storage_bucket text not null check (storage_bucket in ('partner-kyc-private','partner-live-photos-private','partner-skills-private')),
  storage_object_path text not null,
  evidence_type text not null check (evidence_type in ('identity_document','live_face','skill_document')),
  status text not null default 'pending' check (status in ('pending','processing','deleted','held','failed')),
  legal_hold boolean not null default false,
  delete_after timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  unique(enrollment_id,storage_bucket,storage_object_path)
);
create index if not exists partner_kyc_retention_pending_idx
  on public.partner_kyc_retention_jobs(status,delete_after)
  where status in ('pending','failed');
alter table public.partner_kyc_retention_jobs enable row level security;
grant select on public.partner_kyc_retention_jobs to authenticated;
drop policy if exists "Admin reads KYC retention jobs" on public.partner_kyc_retention_jobs;
create policy "Admin reads KYC retention jobs"
on public.partner_kyc_retention_jobs for select to authenticated
using ((select public.taskbuddy_app_role())='admin'
  or (select public.taskbuddy_admin_has_permission('kyc.read')));

do $fk$
begin
  if not exists(select 1 from pg_constraint where conname='partner_kyc_review_cases_capture_session_id_fkey') then
    alter table public.partner_kyc_review_cases
      add constraint partner_kyc_review_cases_capture_session_id_fkey
      foreign key (capture_session_id) references public.partner_kyc_capture_sessions(id);
  end if;
end;
$fk$;

create policy "Partners submit own skill documents"
on public.partner_skill_documents for insert to authenticated
with check (
  partner_user_id=(select auth.uid())
  and (select public.taskbuddy_app_role())='partner'
  and status='pending'
  and reviewed_by is null
  and capture_method='in_app_camera'
  and capture_session_id is not null
  and exists(select 1 from public.partner_kyc_capture_sessions s
    where s.id=capture_session_id
      and s.partner_user_id=(select auth.uid())
      and s.document_type in ('skill_certificate','marksheet')
      and s.status='uploaded'
      and s.object_path=partner_skill_documents.object_path)
  and exists(select 1 from public.partner_profiles p
    where p.user_id=(select auth.uid()) and p.onboarding_status='verified')
  and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
  and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
  and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skill_documents' and enabled)
);
alter table public.partner_kyc_capture_sessions enable row level security;
grant select on public.partner_kyc_capture_sessions to authenticated;
drop policy if exists "Partner reads own KYC capture sessions" on public.partner_kyc_capture_sessions;
create policy "Partner reads own KYC capture sessions"
on public.partner_kyc_capture_sessions for select to authenticated
using (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner');
drop policy if exists "Admin reads KYC capture sessions" on public.partner_kyc_capture_sessions;
create policy "Admin reads KYC capture sessions"
on public.partner_kyc_capture_sessions for select to authenticated
using ((select public.taskbuddy_app_role())='admin'
  or (select public.taskbuddy_admin_has_permission('kyc.read')));

drop policy if exists "Partners upload own KYC documents" on storage.objects;

drop policy if exists "Partners upload own live camera photo" on storage.objects;

drop policy if exists "Partners and admins read personal KYC documents" on storage.objects;
create policy "Partners and admins read personal KYC documents"
on storage.objects for select to authenticated
using (
  bucket_id='partner-kyc-private'
  and (
    ((storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner')
    or (select public.taskbuddy_app_role())='admin'
    or (select public.taskbuddy_admin_has_permission('kyc.read'))
  )
);

drop policy if exists "Partners and admins read private live photos" on storage.objects;
create policy "Partners and admins read private live photos"
on storage.objects for select to authenticated
using (
  bucket_id='partner-live-photos-private'
  and (
    ((storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner')
    or (select public.taskbuddy_app_role())='admin'
    or (select public.taskbuddy_admin_has_permission('kyc.read'))
  )
);

drop policy if exists "Partners and admins read skill documents" on storage.objects;
create policy "Partners and admins read skill documents"
on storage.objects for select to authenticated
using (
  bucket_id='partner-skills-private'
  and (
    ((storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner')
    or (select public.taskbuddy_app_role())='admin'
    or (select public.taskbuddy_admin_has_permission('kyc.read'))
  )
);

-- Direct authenticated uploads are disabled; the Edge Function issues one-time signed upload URLs.
drop policy if exists "Partners upload own skill documents" on storage.objects;

-- Partner account activation always requires the new canonical KYC approval.
-- The legacy optional provider switch must never bypass the required KYC workflow.
create or replace function public.guard_partner_profile_activation_changes()
returns trigger
language plpgsql
set search_path to ''
as $activation$
declare v_role text;
begin
  v_role := (select public.taskbuddy_app_role());

  if v_role = 'partner' then
    if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then
      raise exception 'PARTNER_APP_DISABLED';
    end if;
    if new.onboarding_status is distinct from old.onboarding_status then
      raise exception 'Partner cannot change onboarding activation status';
    end if;
    if (new.vehicle_type is distinct from old.vehicle_type
        or new.pet_care_opt_in is distinct from old.pet_care_opt_in)
       and not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_profile_setup' and enabled) then
      raise exception 'PARTNER_PROFILE_SETUP_DISABLED';
    end if;
    if new.availability_status is distinct from old.availability_status then
      if old.onboarding_status <> 'verified' then
        raise exception 'Partner activation is required before going available';
      end if;
      if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then
        raise exception 'PARTNER_AVAILABILITY_DISABLED';
      end if;
      if new.availability_status not in ('available','offline') then
        raise exception 'Invalid Partner availability status';
      end if;
    end if;

  elsif v_role = 'admin' and new.onboarding_status = 'verified' and old.onboarding_status is distinct from new.onboarding_status then
    if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled) then
      raise exception 'PARTNER_APP_DISABLED';
    end if;

    if not exists(select 1 from public.partner_kyc_enrollments e
      where e.partner_user_id=new.user_id and e.status='approved'
        and e.id=new.kyc_enrollment_id and e.approved_at is not null
        and new.kyc_verified_at is not null) then
      raise exception 'PARTNER_KYC_NOT_APPROVED';
    end if;

    if length(btrim(coalesce(new.display_name,'')))=0
      or length(btrim(coalesce(new.city,'')))=0
      or length(btrim(coalesce(new.state,'')))=0 then
      raise exception 'PARTNER_PROFILE_INCOMPLETE';
    end if;

    if (select count(distinct d.skill_key)
        from public.partner_basic_skill_declarations d
        where d.partner_user_id=new.user_id and d.can_perform=true) <> 5 then
      raise exception 'PARTNER_BASIC_SKILLS_INCOMPLETE';
    end if;

    if not exists(select 1 from public.partner_live_photos p
      where p.partner_user_id=new.user_id and p.status='reviewed' and p.capture_method='in_app_camera' and p.capture_session_id is not null and exists(select 1 from public.partner_kyc_capture_sessions s where s.id=p.capture_session_id and s.partner_user_id=p.partner_user_id and s.enrollment_id=new.kyc_enrollment_id and s.document_type='face' and s.status='uploaded' and s.object_path=p.object_path)) then
      raise exception 'PARTNER_LIVE_PHOTO_NOT_REVIEWED';
    end if;

    if new.availability_status <> 'offline' then
      raise exception 'Newly activated Partner must start offline';
    end if;
  end if;
  return new;
end;
$activation$;

-- Identity fields are server-derived from the approved KYC enrollment.
create or replace function public.guard_partner_identity_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_sync boolean := coalesce(current_setting('taskbuddy.kyc_profile_sync', true), 'off') = 'on';
begin
  if tg_op = 'INSERT' then
    if (select public.taskbuddy_app_role()) = 'partner' then
      new.display_name := '';
      new.date_of_birth := null;
      new.legal_name := null;
      new.father_name := null;
      new.gender := null;
      new.residential_address := null;
      new.kyc_enrollment_id := null;
      new.kyc_verified_at := null;
      new.kyc_source := null;
      new.city := '';
      new.state := '';
    end if;
    return new;
  end if;

  if (new.display_name is distinct from old.display_name
      or new.date_of_birth is distinct from old.date_of_birth
      or new.legal_name is distinct from old.legal_name
      or new.father_name is distinct from old.father_name
      or new.gender is distinct from old.gender
      or new.residential_address is distinct from old.residential_address
      or new.city is distinct from old.city
      or new.state is distinct from old.state
      or new.kyc_enrollment_id is distinct from old.kyc_enrollment_id
      or new.kyc_verified_at is distinct from old.kyc_verified_at
      or new.kyc_source is distinct from old.kyc_source) then
    if not v_sync then
      raise exception 'PARTNER_KYC_IDENTITY_FIELDS_ARE_READ_ONLY';
    end if;
    if not exists (
      select 1 from public.partner_kyc_enrollments e
      where e.id = new.kyc_enrollment_id
        and e.partner_user_id = new.user_id
        and e.status = 'approved'
        and e.legal_name = new.legal_name
        and e.father_name is not distinct from new.father_name
        and e.date_of_birth = new.date_of_birth
        and e.gender is not distinct from new.gender
        and e.residential_address = new.residential_address
    ) then
      raise exception 'PARTNER_PROFILE_MUST_MATCH_APPROVED_KYC';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_partner_identity_profile on public.partner_profiles;
create trigger guard_partner_identity_profile
before insert or update on public.partner_profiles
for each row execute function public.guard_partner_identity_profile();

create or replace function public.sync_approved_partner_kyc_to_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status is distinct from new.status then
    if new.reviewed_by is null or new.reviewed_at is null or new.approved_at is null then
      raise exception 'PARTNER_KYC_ADMIN_REVIEW_METADATA_REQUIRED';
    end if;
    if new.legal_name is null or length(btrim(new.legal_name)) < 2
      or new.date_of_birth is null
      or nullif(btrim(new.gender),'') is null
      or jsonb_typeof(new.residential_address) <> 'object'
      or new.residential_address = '{}'::jsonb then
      raise exception 'PARTNER_KYC_IDENTITY_FIELDS_INCOMPLETE';
    end if;
    if new.face_liveness_status not in ('passed','manual_verified') then
      raise exception 'PARTNER_KYC_FACE_LIVENESS_NOT_VERIFIED';
    end if;
    if new.face_attempts < 1 or new.face_reference_id is null then
      raise exception 'PARTNER_KYC_FACE_ENROLLMENT_REFERENCE_REQUIRED';
    end if;
    if new.face_match_status not in ('matched','mismatch') then
      raise exception 'PARTNER_KYC_FACE_COMPARISON_NOT_COMPLETED';
    end if;
    if not (
      new.face_match_results ? 'aadhaar'
      and new.face_match_results ? 'pan'
      and new.face_match_results ? 'driving_license'
      and new.face_match_results->>'aadhaar' in ('matched','mismatch','manual_review')
      and new.face_match_results->>'pan' in ('matched','mismatch','manual_review')
      and new.face_match_results->>'driving_license' in ('matched','mismatch','manual_review')
    ) then
      raise exception 'PARTNER_KYC_DOCUMENT_FACE_COMPARISON_INCOMPLETE';
    end if;
    if new.face_match_status = 'mismatch' and not (new.face_match_admin_reviewed and nullif(btrim(new.face_match_admin_note),'') is not null) then
      raise exception 'PARTNER_KYC_FACE_MISMATCH_REQUIRES_ADMIN_REVIEW';
    end if;
    if not exists(
      select 1 from public.partner_live_photos p
      join public.partner_kyc_capture_sessions s on s.id=p.capture_session_id
      where p.partner_user_id=new.partner_user_id and p.status='reviewed' and p.capture_method='in_app_camera'
        and s.enrollment_id=new.id and s.document_type='face'
        and s.status='uploaded' and s.object_path=p.object_path
    ) then
      raise exception 'PARTNER_KYC_LIVE_FACE_EVIDENCE_NOT_REVIEWED';
    end if;
    if not (
      exists(select 1 from public.partner_kyc_review_cases c
        where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id
          and lower(c.document_type) = 'aadhaar' and c.document_side='front' and c.review_status = 'verified'
          and c.capture_method in ('in_app_camera','digilocker','authorized_provider')
          and c.ocr_validation_status in ('passed','manual_review')
          and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review')
          and c.source_verification_status in ('verified','manual_review')
          and (c.capture_method <> 'in_app_camera' or (c.storage_bucket='partner-kyc-private' and c.storage_object_path is not null and exists(select 1 from public.partner_kyc_capture_sessions s where s.id=c.capture_session_id and s.partner_user_id=c.partner_user_id and s.document_type=c.document_type and s.document_side=c.document_side and s.status='uploaded' and s.object_path=c.storage_object_path))))
      and exists(select 1 from public.partner_kyc_review_cases c
        where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id
          and lower(c.document_type) = 'aadhaar' and c.document_side='back' and c.review_status = 'verified'
          and c.capture_method in ('in_app_camera','digilocker','authorized_provider')
          and c.ocr_validation_status in ('passed','manual_review')
          and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review')
          and c.source_verification_status in ('verified','manual_review')
          and (c.capture_method <> 'in_app_camera' or (c.storage_bucket='partner-kyc-private' and c.storage_object_path is not null and exists(select 1 from public.partner_kyc_capture_sessions s where s.id=c.capture_session_id and s.partner_user_id=c.partner_user_id and s.document_type=c.document_type and s.document_side=c.document_side and s.status='uploaded' and s.object_path=c.storage_object_path))))
      and exists(select 1 from public.partner_kyc_review_cases c
        where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id
          and lower(c.document_type) = 'pan' and c.document_side='front' and c.review_status = 'verified'
          and c.capture_method in ('in_app_camera','digilocker','authorized_provider')
          and c.ocr_validation_status in ('passed','manual_review')
          and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review')
          and c.source_verification_status in ('verified','manual_review')
          and (c.capture_method <> 'in_app_camera' or (c.storage_bucket='partner-kyc-private' and c.storage_object_path is not null and exists(select 1 from public.partner_kyc_capture_sessions s where s.id=c.capture_session_id and s.partner_user_id=c.partner_user_id and s.document_type=c.document_type and s.document_side=c.document_side and s.status='uploaded' and s.object_path=c.storage_object_path))))
      and exists(select 1 from public.partner_kyc_review_cases c
        where c.enrollment_id = new.id and c.partner_user_id = new.partner_user_id
          and lower(c.document_type) in ('driving_license','driving licence','dl') and c.document_side='front' and c.review_status = 'verified'
          and c.capture_method in ('in_app_camera','digilocker','authorized_provider')
          and c.ocr_validation_status in ('passed','manual_review')
          and c.qr_validation_status in ('valid','not_present','not_supported','unavailable','manual_review')
          and c.source_verification_status in ('verified','manual_review')
          and (c.capture_method <> 'in_app_camera' or (c.storage_bucket='partner-kyc-private' and c.storage_object_path is not null and exists(select 1 from public.partner_kyc_capture_sessions s where s.id=c.capture_session_id and s.partner_user_id=c.partner_user_id and s.document_type=c.document_type and s.document_side=c.document_side and s.status='uploaded' and s.object_path=c.storage_object_path))))
    ) then
      raise exception 'PARTNER_KYC_REQUIRED_DOCUMENTS_NOT_VERIFIED';
    end if;

    perform set_config('taskbuddy.kyc_profile_sync','on',true);
    update public.partner_profiles
      set display_name = new.legal_name,
          legal_name = new.legal_name,
          father_name = new.father_name,
          date_of_birth = new.date_of_birth,
          gender = new.gender,
          residential_address = new.residential_address,
          city = coalesce(nullif(new.residential_address->>'city',''), ''),
          state = coalesce(nullif(new.residential_address->>'state',''), ''),
          kyc_enrollment_id = new.id,
          kyc_verified_at = new.approved_at,
          kyc_source = new.verification_provider,
          updated_at = now()
    where user_id = new.partner_user_id;
    if not found then
      raise exception 'PARTNER_PROFILE_NOT_FOUND_FOR_KYC_SYNC';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_approved_partner_kyc_to_profile on public.partner_kyc_enrollments;
create trigger sync_approved_partner_kyc_to_profile
after update of status on public.partner_kyc_enrollments
for each row execute function public.sync_approved_partner_kyc_to_profile();

create or replace function public.enqueue_partner_skill_retention_job()
returns trigger
language plpgsql
security definer
set search_path = ''
as $skill_retention$
declare v_enrollment_id uuid;
begin
  if new.status='approved' and old.status is distinct from new.status and new.capture_session_id is not null then
    select s.enrollment_id into v_enrollment_id
    from public.partner_kyc_capture_sessions s
    where s.id=new.capture_session_id and s.partner_user_id=new.partner_user_id
      and s.document_type in ('skill_certificate','marksheet') and s.status='uploaded';
    if v_enrollment_id is not null then
      insert into public.partner_kyc_retention_jobs(
        enrollment_id,partner_user_id,storage_bucket,storage_object_path,evidence_type
      ) values (
        v_enrollment_id,new.partner_user_id,'partner-skills-private',new.object_path,'skill_document'
      ) on conflict (enrollment_id,storage_bucket,storage_object_path) do nothing;
      update public.partner_skill_documents set retention_status='pending_delete'
      where id=new.id;
    end if;
  end if;
  return new;
end;
$skill_retention$;

drop trigger if exists enqueue_partner_skill_retention_job on public.partner_skill_documents;
create trigger enqueue_partner_skill_retention_job
after update of status on public.partner_skill_documents
for each row execute function public.enqueue_partner_skill_retention_job();

revoke all on function public.enqueue_partner_skill_retention_job() from public, anon, authenticated;

create or replace function public.enqueue_partner_kyc_retention_jobs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $retention$
begin
  if new.status='approved' and old.status is distinct from new.status then
    insert into public.partner_kyc_retention_jobs(
      enrollment_id,partner_user_id,storage_bucket,storage_object_path,evidence_type
    )
    select new.id,c.partner_user_id,c.storage_bucket,c.storage_object_path,'identity_document'
    from public.partner_kyc_review_cases c
    where c.enrollment_id=new.id
      and c.capture_method='in_app_camera'
      and c.storage_bucket='partner-kyc-private'
      and c.storage_object_path is not null
    on conflict (enrollment_id,storage_bucket,storage_object_path) do nothing;

    insert into public.partner_kyc_retention_jobs(
      enrollment_id,partner_user_id,storage_bucket,storage_object_path,evidence_type
    )
    select new.id,p.partner_user_id,'partner-live-photos-private',p.object_path,'live_face'
    from public.partner_live_photos p
    join public.partner_kyc_capture_sessions s on s.id=p.capture_session_id
    where s.enrollment_id=new.id
      and s.document_type='face'
      and p.object_path is not null
    on conflict (enrollment_id,storage_bucket,storage_object_path) do nothing;

    update public.partner_kyc_review_cases
      set retention_status='pending_delete'
    where enrollment_id=new.id and storage_bucket='partner-kyc-private';

    update public.partner_live_photos p
      set retention_status='pending_delete'
    from public.partner_kyc_capture_sessions s
    where s.id=p.capture_session_id and s.enrollment_id=new.id and s.document_type='face';
  end if;
  return new;
end;
$retention$;

drop trigger if exists enqueue_partner_kyc_retention_jobs on public.partner_kyc_enrollments;
create trigger enqueue_partner_kyc_retention_jobs
after update of status on public.partner_kyc_enrollments
for each row execute function public.enqueue_partner_kyc_retention_jobs();

revoke all on function public.enqueue_partner_kyc_retention_jobs() from public, anon, authenticated;
revoke all on function public.guard_partner_identity_profile() from public, anon, authenticated;
revoke all on function public.sync_approved_partner_kyc_to_profile() from public, anon, authenticated;

comment on table public.partner_kyc_enrollments is
  'Canonical Partner KYC workflow envelope. Document evidence stays in partner_kyc_review_cases; provider-neutral metadata supports future DigiLocker and authorized verifiers.';
comment on table public.partner_kyc_provider_events is
  'Append-only provider-neutral KYC integration events. Store references/digests only; never store OAuth tokens or raw identity documents.';
comment on column public.partner_kyc_review_cases.masked_identifier is
  'Masked document identifier only; full Aadhaar and PAN identifiers must never be stored in review JSON or logs.';
comment on column public.partner_profiles.father_name is
  'Auto-populated from approved Partner KYC where the issuing document contains the field; immutable to client-side writes.';
comment on column public.partner_profiles.legal_name is
  'Auto-populated from approved Partner KYC enrollment; immutable to client-side writes.';
comment on column public.partner_profiles.residential_address is
  'Auto-populated from approved Partner KYC enrollment; immutable to client-side writes.';
comment on column public.partner_skill_documents.capture_method is
  'New skill documents must be captured through the in-app camera after Partner account approval.';

commit;
