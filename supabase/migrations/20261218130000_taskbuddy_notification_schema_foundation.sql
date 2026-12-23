-- Reconstruct the Production notification schema as a reproducible migration.
-- DDL was recovered read-only from information_schema / pg_catalog on Production.
-- Notification payloads and device tokens are not copied; this creates schema only.

create schema if not exists private;

create table if not exists public.taskbuddy_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  recipient_role text not null check (recipient_role in ('customer','partner','admin')),
  category text not null,
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  title text not null,
  body text not null,
  action_url text,
  booking_id uuid references public.bookings(id) on delete set null,
  entity_type text,
  entity_id text,
  dedupe_key text not null unique,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  seen_at timestamptz,
  expires_at timestamptz
);

create index if not exists taskbuddy_notifications_inbox_idx
  on public.taskbuddy_notifications (recipient_user_id, created_at desc);
create index if not exists taskbuddy_notifications_unread_idx
  on public.taskbuddy_notifications (recipient_user_id, created_at desc)
  where read_at is null;

alter table public.taskbuddy_notifications enable row level security;
drop policy if exists "Users read own notifications" on public.taskbuddy_notifications;
create policy "Users read own notifications"
  on public.taskbuddy_notifications for select to authenticated
  using (recipient_user_id = (select auth.uid()));
drop policy if exists "Users update own notification read state" on public.taskbuddy_notifications;
create policy "Users update own notification read state"
  on public.taskbuddy_notifications for update to authenticated
  using (recipient_user_id = (select auth.uid()))
  with check (recipient_user_id = (select auth.uid()));
revoke all on public.taskbuddy_notifications from anon, authenticated;
grant select on public.taskbuddy_notifications to authenticated;

create table if not exists public.taskbuddy_notification_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  app_role text not null check (app_role in ('customer','partner','admin')),
  platform text not null check (platform in ('android','ios','web')),
  provider text not null check (provider in ('fcm','webpush','apns')),
  token text not null,
  device_label text,
  active boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, token)
);
create index if not exists taskbuddy_notification_devices_user_idx
  on public.taskbuddy_notification_devices (user_id, app_role)
  where active;
alter table public.taskbuddy_notification_devices enable row level security;
drop policy if exists "Users manage own notification devices" on public.taskbuddy_notification_devices;
create policy "Users manage own notification devices"
  on public.taskbuddy_notification_devices for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.taskbuddy_notification_devices to authenticated;

create table if not exists public.taskbuddy_notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  in_app_enabled boolean not null default true,
  push_enabled boolean not null default false,
  sms_enabled boolean not null default false,
  email_enabled boolean not null default false,
  whatsapp_enabled boolean not null default false,
  quiet_hours_enabled boolean not null default false,
  quiet_hours_start time,
  quiet_hours_end time,
  timezone text not null default 'Asia/Kolkata',
  updated_at timestamptz not null default now()
);
alter table public.taskbuddy_notification_preferences enable row level security;
drop policy if exists "Users manage own notification preferences" on public.taskbuddy_notification_preferences;
create policy "Users manage own notification preferences"
  on public.taskbuddy_notification_preferences for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists "Users read own notification preferences" on public.taskbuddy_notification_preferences;
create policy "Users read own notification preferences"
  on public.taskbuddy_notification_preferences for select to authenticated
  using (user_id = (select auth.uid()));
grant select, insert, update, delete on public.taskbuddy_notification_preferences to authenticated;

create table if not exists private.taskbuddy_notification_outbox (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.taskbuddy_notifications(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  channel text not null check (channel in ('push','sms','email','whatsapp')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued','processing','sent','failed','dead_letter','cancelled')),
  attempts integer not null default 0,
  max_attempts integer not null default 8,
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  provider_message_id text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (notification_id, channel)
);
create index if not exists taskbuddy_notification_outbox_ready_idx
  on private.taskbuddy_notification_outbox (status, next_attempt_at)
  where status in ('queued','failed');
create index if not exists taskbuddy_notification_outbox_recipient_idx
  on private.taskbuddy_notification_outbox (recipient_user_id);

create table if not exists private.taskbuddy_notification_delivery_log (
  id bigserial primary key,
  outbox_id uuid not null references private.taskbuddy_notification_outbox(id) on delete cascade,
  channel text not null,
  attempt integer not null,
  outcome text not null check (outcome in ('sent','failed','skipped')),
  provider_message_id text,
  error_code text,
  error_message text,
  attempted_at timestamptz not null default now()
);
create index if not exists taskbuddy_notification_delivery_log_outbox_idx
  on private.taskbuddy_notification_delivery_log (outbox_id);

alter table private.taskbuddy_notification_outbox enable row level security;
alter table private.taskbuddy_notification_delivery_log enable row level security;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;
grant select, insert, update, delete on private.taskbuddy_notification_outbox to service_role;
grant select, insert, update, delete on private.taskbuddy_notification_delivery_log to service_role;
grant usage, select on sequence private.taskbuddy_notification_delivery_log_id_seq to service_role;
