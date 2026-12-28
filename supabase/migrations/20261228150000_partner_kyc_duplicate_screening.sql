-- Exact duplicate-document and identity-bundle screening.
-- Fingerprints are keyed HMACs generated server-side; never store raw Aadhaar/PAN/DL values here.
create table if not exists public.partner_kyc_fingerprints (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  enrollment_id uuid references public.partner_kyc_enrollments(id) on delete cascade,
  document_type text not null check (document_type in ('aadhaar','pan','driving_license','identity_bundle','skill_certificate')),
  fingerprint_hash text not null check (fingerprint_hash ~ '^[a-f0-9]{64}$'),
  source_provider text not null check (source_provider in ('camera_ocr','digilocker','authorized_provider','manual_review')),
  source_record_id uuid,
  created_at timestamptz not null default now(),
  unique(document_type,fingerprint_hash)
);
create index if not exists partner_kyc_fingerprints_partner_idx
  on public.partner_kyc_fingerprints(partner_user_id,created_at desc);
alter table public.partner_kyc_fingerprints enable row level security;
revoke all on public.partner_kyc_fingerprints from public,anon,authenticated;
grant select,insert on public.partner_kyc_fingerprints to service_role;

create table if not exists public.partner_kyc_duplicate_checks (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  enrollment_id uuid references public.partner_kyc_enrollments(id) on delete cascade,
  document_type text not null,
  result text not null check (result in ('clear','exact_duplicate','possible_match','data_conflict','manual_review')),
  matched_fingerprint_id uuid references public.partner_kyc_fingerprints(id) on delete set null,
  matched_partner_reference text,
  match_scope text check (match_scope in ('same_partner','cross_partner')),
  evidence_digest text,
  checked_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_decision text check (review_decision in ('confirmed_duplicate','false_positive','allow_with_reason'))
);
alter table public.partner_kyc_duplicate_checks enable row level security;
revoke all on public.partner_kyc_duplicate_checks from public,anon,authenticated;
grant select,insert,update on public.partner_kyc_duplicate_checks to service_role;

create or replace function public.register_partner_kyc_fingerprint(
  p_partner_user_id uuid,
  p_enrollment_id uuid,
  p_document_type text,
  p_fingerprint_hash text,
  p_source_provider text,
  p_source_record_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $fingerprint$
declare v_existing public.partner_kyc_fingerprints%rowtype; v_id uuid;
begin
  if p_fingerprint_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'INVALID_KYC_FINGERPRINT';
  end if;
  if not exists(select 1 from public.partner_kyc_enrollments e
    where e.id=p_enrollment_id and e.partner_user_id=p_partner_user_id
      and e.is_current and e.status in ('draft','in_progress','submitted','under_review','manual_review')) then
    raise exception 'KYC_ENROLLMENT_NOT_ACTIVE';
  end if;
  select * into v_existing from public.partner_kyc_fingerprints
    where document_type=p_document_type and fingerprint_hash=p_fingerprint_hash
    limit 1;
  if found then
    insert into public.partner_kyc_duplicate_checks(
      partner_user_id,enrollment_id,document_type,result,matched_fingerprint_id,
      matched_partner_reference,match_scope,evidence_digest
    ) values (
      p_partner_user_id,p_enrollment_id,p_document_type,
      'exact_duplicate',
      v_existing.id,gen_random_uuid()::text,
      case when v_existing.partner_user_id=p_partner_user_id then 'same_partner' else 'cross_partner' end,
      encode(sha256(convert_to(p_fingerprint_hash,'UTF8')),'hex')
    );
    update public.partner_kyc_enrollments
      set status='manual_review',updated_at=now()
      where id=p_enrollment_id and workflow_stage not in ('completed');
    return jsonb_build_object('result','exact_duplicate','blocked',true);
  end if;
  insert into public.partner_kyc_fingerprints(
    partner_user_id,enrollment_id,document_type,fingerprint_hash,source_provider,source_record_id
  ) values (p_partner_user_id,p_enrollment_id,p_document_type,p_fingerprint_hash,p_source_provider,p_source_record_id)
  returning id into v_id;
  insert into public.partner_kyc_duplicate_checks(
    partner_user_id,enrollment_id,document_type,result,evidence_digest
  ) values (p_partner_user_id,p_enrollment_id,p_document_type,'clear',
    encode(sha256(convert_to(p_fingerprint_hash,'UTF8')),'hex'));
  return jsonb_build_object('result','clear','blocked',false,'fingerprint_id',v_id);
end;
$fingerprint$;
revoke all on function public.register_partner_kyc_fingerprint(uuid,uuid,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.register_partner_kyc_fingerprint(uuid,uuid,text,text,text,uuid) to service_role;
