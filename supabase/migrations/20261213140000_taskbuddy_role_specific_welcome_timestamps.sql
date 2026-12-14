alter table public.taskbuddy_user_preferences
  add column if not exists customer_welcome_seen_at timestamptz,
  add column if not exists partner_welcome_seen_at timestamptz,
  add column if not exists admin_welcome_seen_at timestamptz;

comment on column public.taskbuddy_user_preferences.customer_welcome_seen_at is
  'First successful Customer email-verified login timestamp.';
comment on column public.taskbuddy_user_preferences.partner_welcome_seen_at is
  'First successful Partner email-verified login timestamp.';
comment on column public.taskbuddy_user_preferences.admin_welcome_seen_at is
  'First successful Admin login timestamp.';
