-- Central TaskBuddy diagnostics. Event writes are server-only; only trusted Admins can read/update.
create table if not exists public.taskbuddy_error_events (
  id uuid primary key default gen_random_uuid(),
  request_id text not null,
  app_id text not null check (app_id in ('customer','partner','admin')),
  app_version text not null default 'unknown',
  environment text not null default 'production' check (environment in ('production','preview','development','unknown')),
  user_id uuid references auth.users(id) on delete set null,
  actor_role text not null check (actor_role in ('customer','partner','admin')),
  severity text not null default 'error' check (severity in ('warning','error','critical')),
  error_code text not null,
  error_message text not null,
  error_stack text,
  screen text,
  feature text,
  route text,
  source text not null default 'client',
  http_status integer,
  metadata jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open','investigating','fixed','verified','ignored')),
  admin_note text,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists taskbuddy_error_events_created_at_idx
  on public.taskbuddy_error_events (created_at desc);
create index if not exists taskbuddy_error_events_status_created_idx
  on public.taskbuddy_error_events (status, created_at desc);
create index if not exists taskbuddy_error_events_request_id_idx
  on public.taskbuddy_error_events (request_id);
create index if not exists taskbuddy_error_events_app_code_idx
  on public.taskbuddy_error_events (app_id, error_code, created_at desc);

alter table public.taskbuddy_error_events enable row level security;
revoke all on public.taskbuddy_error_events from anon, authenticated;
grant select, update on public.taskbuddy_error_events to authenticated;
grant all on public.taskbuddy_error_events to service_role;

drop policy if exists "TaskBuddy Admin can read diagnostics" on public.taskbuddy_error_events;
create policy "TaskBuddy Admin can read diagnostics"
  on public.taskbuddy_error_events for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');

drop policy if exists "TaskBuddy Admin can update diagnostics" on public.taskbuddy_error_events;
create policy "TaskBuddy Admin can update diagnostics"
  on public.taskbuddy_error_events for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');

comment on table public.taskbuddy_error_events is
  'Sanitized technical diagnostics from TaskBuddy Customer, Partner and Admin clients. Client writes are prohibited; only the authenticated diagnostics Edge Function using service_role inserts events. Admin-only read/update via app_metadata role.';
