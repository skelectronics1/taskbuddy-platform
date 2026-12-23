-- Admin-controlled staged OTA releases and privacy-safe device lifecycle telemetry.
create table if not exists public.taskbuddy_ota_releases (
  id uuid primary key default gen_random_uuid(),
  app_id text not null check (app_id in ('com.taskbuddy.customer','com.taskbuddy.partner','com.taskbuddy.admin')),
  version text not null,
  release_tag text not null,
  manifest_name text not null,
  status text not null default 'pending' check (status in ('pending','approved','paused','rejected','completed')),
  rollout_percent integer not null default 0 check (rollout_percent between 0 and 100),
  min_native_version_code integer not null default 1 check (min_native_version_code >= 1),
  created_by uuid not null default auth.uid(),
  approved_by uuid,
  approved_at timestamptz,
  paused_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(app_id, version)
);
create index if not exists taskbuddy_ota_releases_active_idx
  on public.taskbuddy_ota_releases(app_id,status,updated_at desc);

create table if not exists public.taskbuddy_ota_device_events (
  id bigint generated always as identity primary key,
  app_id text not null check (app_id in ('com.taskbuddy.customer','com.taskbuddy.partner','com.taskbuddy.admin')),
  device_id text not null check (length(device_id) between 8 and 128),
  action text not null check (length(action) between 1 and 64),
  version_name text,
  version_build text,
  platform text,
  plugin_version text,
  release_version text,
  percent numeric,
  event_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists taskbuddy_ota_device_events_app_time_idx
  on public.taskbuddy_ota_device_events(app_id,event_at desc);
create index if not exists taskbuddy_ota_device_events_device_idx
  on public.taskbuddy_ota_device_events(app_id,device_id,event_at desc);
create index if not exists taskbuddy_ota_device_events_action_idx
  on public.taskbuddy_ota_device_events(action,event_at desc);

alter table public.taskbuddy_ota_releases enable row level security;
alter table public.taskbuddy_ota_device_events enable row level security;
drop policy if exists "Super admins manage OTA releases" on public.taskbuddy_ota_releases;
create policy "Super admins manage OTA releases" on public.taskbuddy_ota_releases
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');
drop policy if exists "Super admins read OTA device events" on public.taskbuddy_ota_device_events;
create policy "Super admins read OTA device events" on public.taskbuddy_ota_device_events
  for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role') = 'admin');
revoke all on public.taskbuddy_ota_releases from anon, authenticated;
revoke all on public.taskbuddy_ota_device_events from anon, authenticated;
grant select,insert,update,delete on public.taskbuddy_ota_releases to authenticated;
grant select on public.taskbuddy_ota_device_events to authenticated;
grant all on public.taskbuddy_ota_releases to service_role;
grant all on public.taskbuddy_ota_device_events to service_role;
grant usage,select on sequence public.taskbuddy_ota_device_events_id_seq to service_role;

-- Realtime keeps the Founder OTA dashboard current without navigating away.
do $$
begin
  alter publication supabase_realtime add table public.taskbuddy_ota_releases;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.taskbuddy_ota_device_events;
exception when duplicate_object then null;
end $$;
