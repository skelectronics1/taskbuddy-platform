-- TaskBuddy notification foundation
-- Additive only: durable in-app notifications, device tokens and delivery retry ledger.
-- Push credentials and provider delivery are configured separately; never store secrets here.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipient_role text not null check (recipient_role in ('customer','partner','admin')),
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 2000),
  category text not null default 'general',
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  data jsonb not null default '{}'::jsonb,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);
create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;
create unique index if not exists notifications_user_dedupe_uidx
  on public.notifications (user_id, dedupe_key)
  where dedupe_key is not null;

create table if not exists public.push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  app_role text not null check (app_role in ('customer','partner','admin')),
  device_id text not null check (char_length(device_id) between 1 and 200),
  platform text not null check (platform in ('android','web')),
  provider text not null default 'fcm' check (provider in ('fcm')),
  push_token text not null unique,
  enabled boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, app_role, device_id)
);

create index if not exists push_devices_user_enabled_idx
  on public.push_devices (user_id, app_role)
  where enabled = true;

create table if not exists public.notification_delivery_attempts (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  push_device_id uuid references public.push_devices(id) on delete set null,
  provider text not null default 'fcm',
  status text not null default 'queued'
    check (status in ('queued','sent','failed','invalid_token')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  provider_message_id text,
  last_error text,
  next_retry_at timestamptz,
  attempted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notification_delivery_retry_idx
  on public.notification_delivery_attempts (next_retry_at, created_at)
  where status in ('queued','failed');

alter table public.notifications enable row level security;
alter table public.push_devices enable row level security;
alter table public.notification_delivery_attempts enable row level security;

-- A signed-in user can read only notifications addressed to their own auth user.
drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

-- Users can only mark their own notifications as read. Column-level grants below
-- prevent changing recipient, content, priority, or routing metadata.
drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

drop policy if exists "Users manage own push devices" on public.push_devices;
create policy "Users manage own push devices"
  on public.push_devices for all to authenticated
  using (
    user_id = (select auth.uid())
    and app_role = coalesce((select auth.jwt()->'app_metadata'->>'taskbuddy_role'), '')
  )
  with check (
    user_id = (select auth.uid())
    and app_role = coalesce((select auth.jwt()->'app_metadata'->>'taskbuddy_role'), '')
  );

revoke all on public.push_devices from anon, authenticated;
grant select, insert, update, delete on public.push_devices to authenticated;

-- Delivery ledger is server-only. No client policies or grants are created.
revoke all on public.notification_delivery_attempts from anon, authenticated;

comment on table public.notifications is
  'Durable user-scoped notification inbox shared by Customer, Partner, Founder Android and Admin web.';
comment on table public.push_devices is
  'FCM device registration tokens. Access is limited to the signed-in owner and matching app_metadata role.';
comment on table public.notification_delivery_attempts is
  'Server-only push delivery ledger for retries, provider responses and invalid-token cleanup.';
