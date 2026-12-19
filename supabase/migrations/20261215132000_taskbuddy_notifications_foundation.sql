-- Shared TaskBuddy in-app notification storage and channel preferences.
-- Tables are created with RLS enabled and no client grants until the following hardening migration.
begin;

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
  on public.taskbuddy_notifications(recipient_user_id,created_at desc);
create index if not exists taskbuddy_notifications_unread_idx
  on public.taskbuddy_notifications(recipient_user_id,created_at desc)
  where read_at is null;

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
  updated_at timestamptz not null default now(),
  constraint taskbuddy_notification_quiet_hours_pair_check
    check ((quiet_hours_start is null and quiet_hours_end is null) or
           (quiet_hours_start is not null and quiet_hours_end is not null))
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.taskbuddy_notification_preferences'::regclass
      and conname='taskbuddy_notification_quiet_hours_pair_check'
  ) then
    alter table public.taskbuddy_notification_preferences
      add constraint taskbuddy_notification_quiet_hours_pair_check
      check ((quiet_hours_start is null and quiet_hours_end is null) or
             (quiet_hours_start is not null and quiet_hours_end is not null)) not valid;
  end if;
end $$;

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
  unique(provider,token)
);
create index if not exists taskbuddy_notification_devices_user_idx
  on public.taskbuddy_notification_devices(user_id,app_role) where active;

alter table public.taskbuddy_notifications enable row level security;
alter table public.taskbuddy_notification_preferences enable row level security;
alter table public.taskbuddy_notification_devices enable row level security;

drop policy if exists "Users read own notifications" on public.taskbuddy_notifications;
create policy "Users read own notifications" on public.taskbuddy_notifications
  for select to authenticated using (recipient_user_id=(select auth.uid()) and recipient_role=(select public.taskbuddy_app_role()));
drop policy if exists "Users update own notification read state" on public.taskbuddy_notifications;
create policy "Users update own notification read state" on public.taskbuddy_notifications
  for update to authenticated
  using (recipient_user_id=(select auth.uid()) and recipient_role=(select public.taskbuddy_app_role()))
  with check (recipient_user_id=(select auth.uid()) and recipient_role=(select public.taskbuddy_app_role()));

drop policy if exists "Users manage own notification preferences" on public.taskbuddy_notification_preferences;
create policy "Users manage own notification preferences" on public.taskbuddy_notification_preferences
  for all to authenticated using (user_id=(select auth.uid()))
  with check (user_id=(select auth.uid()));

drop policy if exists "Users manage own notification devices" on public.taskbuddy_notification_devices;
create policy "Users manage own notification devices" on public.taskbuddy_notification_devices
  for all to authenticated
  using (user_id=(select auth.uid()) and app_role=(select public.taskbuddy_app_role()))
  with check (user_id=(select auth.uid()) and app_role=(select public.taskbuddy_app_role()));

do $$
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname='supabase_realtime' and schemaname='public' and tablename='taskbuddy_notifications'
     ) then
    alter publication supabase_realtime add table public.taskbuddy_notifications;
  end if;
end $$;

revoke all on table public.taskbuddy_notifications from anon,authenticated;
revoke all on table public.taskbuddy_notification_preferences from anon,authenticated;
revoke all on table public.taskbuddy_notification_devices from anon,authenticated;

commit;
