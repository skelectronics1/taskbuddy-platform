-- TaskBuddy Customer profile foundation
-- Scope: Customer app only. Partner onboarding is intentionally excluded.
-- Auth credentials (verified phone and Google identity/email) remain in Supabase Auth.

create table public.customer_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (length(btrim(first_name)) > 0),
  last_name text not null check (length(btrim(last_name)) > 0),
  date_of_birth date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_profiles enable row level security;

revoke all on table public.customer_profiles from anon;
grant select, insert, update on table public.customer_profiles to authenticated;

create policy "Customers can read their own profile"
on public.customer_profiles
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Customers can create their own profile"
on public.customer_profiles
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Customers can update their own profile"
on public.customer_profiles
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

comment on table public.customer_profiles is
'Customer App profile details. Authentication identities and verified contact details are managed by Supabase Auth.';
