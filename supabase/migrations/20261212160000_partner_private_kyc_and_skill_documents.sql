-- Private Partner personal KYC and skill qualification documents.
-- Full Aadhaar numbers and biometric data are intentionally not stored.
create table if not exists public.partner_kyc_submissions (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  legal_name text not null check (char_length(legal_name) between 2 and 120),
  date_of_birth date not null,
  residential_address jsonb not null default '{}'::jsonb,
  masked_aadhaar text check (masked_aadhaar is null or masked_aadhaar ~ '^XXXX-XXXX-[0-9]{4}$'),
  identity_document_type text not null default 'masked_aadhaar',
  identity_object_path text not null,
  consent_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected')),
  admin_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(partner_user_id)
);
create index if not exists partner_kyc_submissions_status_created_idx on public.partner_kyc_submissions(status, submitted_at desc);

create table if not exists public.partner_skill_documents (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  service_category_id uuid references public.service_categories(id) on delete set null,
  skill_name text not null check (char_length(skill_name) between 2 and 120),
  document_type text not null check (document_type in ('certificate','license','qualification','experience','other')),
  object_path text not null,
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected')),
  ai_analysis jsonb not null default '{}'::jsonb,
  admin_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists partner_skill_documents_partner_idx on public.partner_skill_documents(partner_user_id, created_at desc);
create index if not exists partner_skill_documents_status_idx on public.partner_skill_documents(status, submitted_at desc);
create index if not exists partner_skill_documents_category_idx on public.partner_skill_documents(service_category_id);

create table if not exists public.partner_kyc_access_audit (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id),
  partner_user_id uuid not null references auth.users(id) on delete cascade,
  resource_type text not null check (resource_type in ('personal_kyc','skill_document')),
  resource_id uuid not null,
  action text not null check (action in ('view_metadata','open_document','approve','reject')),
  created_at timestamptz not null default now()
);
create index if not exists partner_kyc_access_audit_partner_idx on public.partner_kyc_access_audit(partner_user_id, created_at desc);
create index if not exists partner_kyc_access_audit_actor_idx on public.partner_kyc_access_audit(actor_user_id, created_at desc);

alter table public.partner_kyc_submissions enable row level security;
alter table public.partner_skill_documents enable row level security;
alter table public.partner_kyc_access_audit enable row level security;
grant select, insert, update on public.partner_kyc_submissions to authenticated;
grant select, insert, update on public.partner_skill_documents to authenticated;
grant select, insert on public.partner_kyc_access_audit to authenticated;

drop policy if exists "Partners read own personal KYC and admins review all" on public.partner_kyc_submissions;
create policy "Partners read own personal KYC and admins review all" on public.partner_kyc_submissions for select to authenticated
using ((partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner') or (select public.taskbuddy_app_role()) = 'admin');
drop policy if exists "Partners submit own personal KYC" on public.partner_kyc_submissions;
create policy "Partners submit own personal KYC" on public.partner_kyc_submissions for insert to authenticated
with check (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner' and status = 'pending' and reviewed_by is null);
drop policy if exists "Partners resubmit rejected personal KYC" on public.partner_kyc_submissions;
create policy "Partners resubmit rejected personal KYC" on public.partner_kyc_submissions for update to authenticated
using (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner' and status = 'rejected')
with check (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner' and status = 'pending' and reviewed_by is null);
drop policy if exists "Admins review personal KYC" on public.partner_kyc_submissions;
create policy "Admins review personal KYC" on public.partner_kyc_submissions for update to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin' and status in ('under_review','approved','rejected') and (status not in ('approved','rejected') or (reviewed_by = (select auth.uid()) and reviewed_at is not null)));

drop policy if exists "Partners read own skill documents and admins review all" on public.partner_skill_documents;
create policy "Partners read own skill documents and admins review all" on public.partner_skill_documents for select to authenticated
using ((partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner') or (select public.taskbuddy_app_role()) = 'admin');
drop policy if exists "Partners submit own skill documents" on public.partner_skill_documents;
create policy "Partners submit own skill documents" on public.partner_skill_documents for insert to authenticated
with check (partner_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'partner' and status = 'pending' and reviewed_by is null);
drop policy if exists "Admins review skill documents" on public.partner_skill_documents;
create policy "Admins review skill documents" on public.partner_skill_documents for update to authenticated
using ((select public.taskbuddy_app_role()) = 'admin')
with check ((select public.taskbuddy_app_role()) = 'admin' and status in ('under_review','approved','rejected') and (status not in ('approved','rejected') or (reviewed_by = (select auth.uid()) and reviewed_at is not null)));

drop policy if exists "Admins read and append KYC access audit" on public.partner_kyc_access_audit;
create policy "Admins read and append KYC access audit" on public.partner_kyc_access_audit for select to authenticated
using ((select public.taskbuddy_app_role()) = 'admin');
drop policy if exists "Admins append KYC access audit" on public.partner_kyc_access_audit;
create policy "Admins append KYC access audit" on public.partner_kyc_access_audit for insert to authenticated
with check (actor_user_id = (select auth.uid()) and (select public.taskbuddy_app_role()) = 'admin');

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values
('partner-kyc-private','partner-kyc-private',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']::text[]),
('partner-skills-private','partner-skills-private',false,15728640,array['image/jpeg','image/png','image/webp','application/pdf']::text[])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Partners upload own personal KYC documents" on storage.objects;
create policy "Partners upload own personal KYC documents" on storage.objects for insert to authenticated
with check (bucket_id='partner-kyc-private' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner');
drop policy if exists "Partners and admins read personal KYC documents" on storage.objects;
create policy "Partners and admins read personal KYC documents" on storage.objects for select to authenticated
using (bucket_id='partner-kyc-private' and (((storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner') or (select public.taskbuddy_app_role())='admin'));
drop policy if exists "Partners upload own skill documents" on storage.objects;
create policy "Partners upload own skill documents" on storage.objects for insert to authenticated
with check (bucket_id='partner-skills-private' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner');
drop policy if exists "Partners and admins read skill documents" on storage.objects;
create policy "Partners and admins read skill documents" on storage.objects for select to authenticated
using (bucket_id='partner-skills-private' and (((storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner') or (select public.taskbuddy_app_role())='admin'));

comment on table public.partner_kyc_submissions is 'Private Partner identity KYC metadata. Store only masked Aadhaar suffix; never store full Aadhaar number or biometrics.';
comment on table public.partner_skill_documents is 'Private Partner skill/qualification document metadata and Admin review status.';
comment on table public.partner_kyc_access_audit is 'Append-only Admin audit trail for Partner personal KYC and skill document access/review.';
