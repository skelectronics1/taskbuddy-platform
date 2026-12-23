create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.customer_has_verified_phone()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from auth.users as u
    where u.id = (select auth.uid())
      and u.phone_confirmed_at is not null
  );
$$;

revoke all on function private.customer_has_verified_phone() from public, anon, authenticated;
grant execute on function private.customer_has_verified_phone() to authenticated;

create policy "Verified phone required to create customer profile"
on public.customer_profiles
as restrictive
for insert
to authenticated
with check ((select private.customer_has_verified_phone()));

create policy "Verified phone required to update customer profile"
on public.customer_profiles
as restrictive
for update
to authenticated
using ((select private.customer_has_verified_phone()))
with check ((select private.customer_has_verified_phone()));