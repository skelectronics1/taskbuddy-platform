insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('saarthi-private','saarthi-private',false,12582912,array['image/jpeg','image/png','image/webp','application/pdf']::text[])
on conflict (id) do update set public=false,file_size_limit=12582912,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "SAARTHI users upload own attachments" on storage.objects;
create policy "SAARTHI users upload own attachments" on storage.objects for insert to authenticated
with check (bucket_id='saarthi-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "SAARTHI users read own attachments" on storage.objects;
create policy "SAARTHI users read own attachments" on storage.objects for select to authenticated
using (bucket_id='saarthi-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "SAARTHI users delete own attachments" on storage.objects;
create policy "SAARTHI users delete own attachments" on storage.objects for delete to authenticated
using (bucket_id='saarthi-private' and (storage.foldername(name))[1]=(select auth.uid())::text);