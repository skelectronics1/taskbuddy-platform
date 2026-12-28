-- Saarthi KYC Controller: centralized report envelope, Head module registry and immutable control audit.
-- Provider integrations remain OFF until approved credentials and contract tests exist.
begin;

create table if not exists public.saarthi_kyc_module_controls (
  module_key text primary key check (module_key in
    ('controller','document_ocr','qr_authenticity','duplicate_screening','face_liveness','face_match','cross_document_consistency','skills_verification','retention')),
  display_name text not null,
  enabled boolean not null default false,
  provider_key text,
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config)='object'),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  change_reason text
);
insert into public.saarthi_kyc_module_controls(module_key,display_name,enabled,provider_key) values
 ('controller','Saarthi Central KYC Controller',true,'internal'),
 ('document_ocr','Document OCR',false,null),
 ('qr_authenticity','QR and issuer authenticity',false,null),
 ('duplicate_screening','Duplicate identity screening',false,null),
 ('face_liveness','Face liveness and anti-spoof',false,null),
 ('face_match','1:1 face comparison',false,null),
 ('cross_document_consistency','Cross-document consistency',false,null),
 ('skills_verification','Partner Skills Verification',true,'manual_review'),
 ('retention','Evidence retention processor',false,null)
on conflict(module_key) do nothing;

create table if not exists public.saarthi_kyc_reports (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  enrollment_id uuid references public.partner_kyc_enrollments(id) on delete cascade,
  report_kind text not null check(report_kind in ('partner_kyc','partner_skills')),
  report_version integer not null default 1 check(report_version>0),
  report_status text not null check(report_status in ('ready_for_admin','manual_review','incomplete','provider_unavailable')),
  facts jsonb not null default '{}'::jsonb check(jsonb_typeof(facts)='object'),
  saarthis_summary text,
  unresolved_items jsonb not null default '[]'::jsonb check(jsonb_typeof(unresolved_items)='array'),
  generated_at timestamptz not null default now(),
  generated_by text not null default 'saarthi_controller',
  unique(enrollment_id,report_kind,report_version)
);
create index if not exists saarthi_kyc_reports_partner_idx
  on public.saarthi_kyc_reports(partner_user_id,generated_at desc);
create index if not exists saarthi_kyc_reports_queue_idx
  on public.saarthi_kyc_reports(report_kind,report_status,generated_at desc);

create table if not exists public.saarthi_kyc_control_audit (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id),
  module_key text not null,
  action text not null check(action in ('enable','disable','provider_change','config_change','pause','resume','report_generated','report_routed')),
  before_state jsonb not null default '{}'::jsonb,
  after_state jsonb not null default '{}'::jsonb,
  reason text not null check(length(trim(reason)) between 8 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists saarthi_kyc_control_audit_module_idx
  on public.saarthi_kyc_control_audit(module_key,created_at desc);

alter table public.saarthi_kyc_module_controls enable row level security;
alter table public.saarthi_kyc_reports enable row level security;
alter table public.saarthi_kyc_control_audit enable row level security;
revoke all on public.saarthi_kyc_module_controls,public.saarthi_kyc_reports,public.saarthi_kyc_control_audit from public,anon,authenticated;
grant select,insert,update on public.saarthi_kyc_module_controls to service_role;
grant select,insert on public.saarthi_kyc_reports to service_role;
grant select,insert on public.saarthi_kyc_control_audit to service_role;

comment on table public.saarthi_kyc_module_controls is
 'Server-enforced Head Control Center registry. External verification providers default OFF.';
comment on table public.saarthi_kyc_reports is
 'Versioned consolidated Saarthi reports. Facts and model summary are stored separately; final decision remains Admin/Founder.';
comment on table public.saarthi_kyc_control_audit is
 'Append-only audit of Head-level KYC module/provider/configuration changes and report routing.';
commit;
