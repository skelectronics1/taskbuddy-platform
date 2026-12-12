create table if not exists public.taskbuddy_admin_bootstrap_allowlist (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.taskbuddy_admin_bootstrap_allowlist enable row level security;
revoke all on table public.taskbuddy_admin_bootstrap_allowlist from public, anon, authenticated;
grant all on table public.taskbuddy_admin_bootstrap_allowlist to service_role;

insert into public.taskbuddy_admin_bootstrap_allowlist (user_id)
values ('7df8bb16-8c97-4d63-a4c6-743aff769bed')
on conflict (user_id) do nothing;
