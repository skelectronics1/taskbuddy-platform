-- Partner camera-only KYC live photo and Admin-controlled face-auth switch.
insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked)
values
('partner_face_verification','Partner Face Authentication','Require AI face match and liveness verification after Partner email/password login. Keep OFF until a real verification provider is integrated.',false,'partner_controls',false)
on conflict(feature_key) do update set
 display_name=excluded.display_name,
 description=excluded.description,
 category=excluded.category,
 enabled=case when public.taskbuddy_feature_controls.enabled then public.taskbuddy_feature_controls.enabled else false end;

create table if not exists public.partner_live_photos (
 id uuid primary key default gen_random_uuid(),
 partner_user_id uuid not null references auth.users(id) on delete cascade,
 object_path text not null unique,
 mime_type text not null check (mime_type in ('image/jpeg','image/webp')),
 captured_at timestamptz not null,
 capture_method text not null default 'in_app_camera' check (capture_method='in_app_camera'),
 status text not null default 'pending' check (status in ('pending','reviewed','rejected')),
 admin_note text,
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(partner_user_id)
);
create index if not exists partner_live_photos_status_idx on public.partner_live_photos(status,created_at desc);
alter table public.partner_live_photos enable row level security;
grant select,insert,update on public.partner_live_photos to authenticated;

create policy "Partners read own live photo and admins review"
on public.partner_live_photos for select to authenticated
using ((partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner') or (select public.taskbuddy_app_role())='admin');

create policy "Partners submit own camera live photo"
on public.partner_live_photos for insert to authenticated
with check (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and capture_method='in_app_camera' and status='pending' and reviewed_by is null);

create policy "Partners replace own rejected live photo"
on public.partner_live_photos for update to authenticated
using (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and status='rejected')
with check (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner' and capture_method='in_app_camera' and status='pending' and reviewed_by is null);

create policy "Admins review partner live photos"
on public.partner_live_photos for update to authenticated
using ((select public.taskbuddy_app_role())='admin')
with check ((select public.taskbuddy_app_role())='admin' and status in ('reviewed','rejected') and (status<>'reviewed' or (reviewed_by=(select auth.uid()) and reviewed_at is not null)));

alter table public.partner_kyc_access_audit drop constraint if exists partner_kyc_access_audit_resource_type_check;
alter table public.partner_kyc_access_audit add constraint partner_kyc_access_audit_resource_type_check
check(resource_type in ('personal_kyc','skill_document','live_photo'));

alter table public.partner_kyc_access_audit drop constraint if exists partner_kyc_access_audit_action_check;
alter table public.partner_kyc_access_audit add constraint partner_kyc_access_audit_action_check
check(action in ('view_metadata','open_document','approve','reject'));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('partner-live-photos-private','partner-live-photos-private',false,5242880,array['image/jpeg','image/webp']::text[])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy "Partners upload own live camera photo"
on storage.objects for insert to authenticated
with check(bucket_id='partner-live-photos-private' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner');

create policy "Partners and admins read private live photos"
on storage.objects for select to authenticated
using(bucket_id='partner-live-photos-private' and (((storage.foldername(name))[1]=(select auth.uid())::text and (select public.taskbuddy_app_role())='partner') or (select public.taskbuddy_app_role())='admin'));

comment on table public.partner_live_photos is 'Private in-app camera capture for Partner KYC. Not an AI face verification record.';
