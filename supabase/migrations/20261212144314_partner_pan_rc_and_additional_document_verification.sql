create table if not exists public.partner_compliance_documents (
 id uuid primary key default gen_random_uuid(),
 partner_user_id uuid not null references auth.users(id) on delete cascade,
 document_kind text not null check (document_kind in ('pan_card','vehicle_rc','additional')),
 document_label text not null check (char_length(document_label) between 2 and 120),
 masked_identifier text, vehicle_type text, object_path text not null,
 status text not null default 'pending' check (status in ('pending','under_review','verified','rejected')),
 verification_method text not null default 'admin_review' check (verification_method in ('admin_review','provider_api')),
 verification_reference text, admin_note text, submitted_at timestamptz not null default now(),
 reviewed_at timestamptz, reviewed_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists partner_compliance_documents_partner_idx on public.partner_compliance_documents(partner_user_id,created_at desc);
create index if not exists partner_compliance_documents_status_idx on public.partner_compliance_documents(status,document_kind,submitted_at desc);
alter table public.partner_compliance_documents enable row level security;
grant select,insert,update on public.partner_compliance_documents to authenticated;
create policy "Partners read own compliance docs and admins review all" on public.partner_compliance_documents for select to authenticated
using ((partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner') or (select public.taskbuddy_app_role())='admin');
create policy "Partners upload own compliance docs" on public.partner_compliance_documents for insert to authenticated
with check (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and status='pending' and reviewed_by is null and verification_method='admin_review');
create policy "Partners resubmit rejected compliance docs or Admin review" on public.partner_compliance_documents for update to authenticated
using ((select public.taskbuddy_app_role())='admin' or (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and status='rejected'))
with check (
 ((select public.taskbuddy_app_role())='admin' and status in ('under_review','verified','rejected') and (status not in ('verified','rejected') or (reviewed_by=(select auth.uid()) and reviewed_at is not null)))
 or (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and status='pending' and reviewed_by is null and verification_method='admin_review')
);
create policy "Partners upload own compliance documents" on storage.objects for insert to authenticated
with check (bucket_id='partner-skills-private' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner');
comment on table public.partner_compliance_documents is 'Private PAN, vehicle RC and additional Partner compliance document submissions. No full PAN number is stored; verification is Admin-reviewed unless a provider API is configured.';
