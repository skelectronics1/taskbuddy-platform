-- Creates a private one-time allowlist for trusted Founder/Admin provisioning.
-- The production allowlist row is seeded out-of-band after verifying the existing Founder account.
create table if not exists public.taskbuddy_admin_bootstrap_allowlist (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.taskbuddy_admin_bootstrap_allowlist enable row level security;
revoke all on table public.taskbuddy_admin_bootstrap_allowlist from public, anon, authenticated;
grant all on table public.taskbuddy_admin_bootstrap_allowlist to service_role;
