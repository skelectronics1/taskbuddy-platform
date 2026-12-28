create extension if not exists pgcrypto;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
create schema if not exists auth;
create table auth.users(id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
$$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid(), auth.jwt() to authenticated;
grant usage on schema public to authenticated;
create table public.taskbuddy_founder_approvals(
  id uuid primary key default gen_random_uuid(),
  action_key text not null,
  title text not null,
  details text not null,
  target_type text,
  target_id text,
  proposed_payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  requested_by uuid not null,
  decided_by uuid,
  decision_note text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.admin_audit_log(
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null,
  action text not null,
  target_type text not null,
  target_id text not null,
  before_state jsonb not null default '{}'::jsonb,
  after_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.taskbuddy_founder_approvals enable row level security;
create policy "approval replay admin select" on public.taskbuddy_founder_approvals
  for select to authenticated
  using ((select auth.jwt())->'app_metadata'->>'taskbuddy_role' = 'admin');
grant select on public.taskbuddy_founder_approvals to authenticated;
