create table if not exists public.taskbuddy_user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_language text not null default 'en',
  language_name text not null default 'English',
  welcome_seen_at timestamptz,
  permission_intro_seen_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint taskbuddy_user_preferences_locale_check
    check (preferred_language ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$')
);
alter table public.taskbuddy_user_preferences enable row level security;
grant select, insert, update on public.taskbuddy_user_preferences to authenticated;
drop policy if exists "Users read own TaskBuddy preferences" on public.taskbuddy_user_preferences;
create policy "Users read own TaskBuddy preferences"
on public.taskbuddy_user_preferences for select to authenticated
using ((select auth.uid()) = user_id);
drop policy if exists "Users create own TaskBuddy preferences" on public.taskbuddy_user_preferences;
create policy "Users create own TaskBuddy preferences"
on public.taskbuddy_user_preferences for insert to authenticated
with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own TaskBuddy preferences" on public.taskbuddy_user_preferences;
create policy "Users update own TaskBuddy preferences"
on public.taskbuddy_user_preferences for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
