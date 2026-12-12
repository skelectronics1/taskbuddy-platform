create table if not exists public.partner_basic_skill_declarations (
 partner_user_id uuid not null references auth.users(id) on delete cascade,
 skill_key text not null check (skill_key in ('cleaning_support','parcel_pickup_drop','delivery','carrying_items','basic_household_tasks')),
 can_perform boolean not null default true,
 acknowledged_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key (partner_user_id,skill_key)
);
alter table public.partner_basic_skill_declarations enable row level security;
drop policy if exists "Partners and admins read basic skill declarations" on public.partner_basic_skill_declarations;
create policy "Partners and admins read basic skill declarations"
on public.partner_basic_skill_declarations for select to authenticated
using (
 (partner_user_id=(select auth.uid()) and (select public.taskbuddy_app_role())='partner')
 or (select public.taskbuddy_app_role())='admin'
);
drop policy if exists "Partners declare own basic skills" on public.partner_basic_skill_declarations;
create policy "Partners declare own basic skills"
on public.partner_basic_skill_declarations for insert to authenticated
with check (
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
);
drop policy if exists "Partners update own basic skill declarations" on public.partner_basic_skill_declarations;
create policy "Partners update own basic skill declarations"
on public.partner_basic_skill_declarations for update to authenticated
using (
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
)
with check (
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
 and exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
);
do $$
begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='partner_basic_skill_declarations') then
  alter publication supabase_realtime add table public.partner_basic_skill_declarations;
 end if;
end $$;
