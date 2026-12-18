-- Reconciled source for the already-applied Production migration
-- 20261214122455_customer_gender_signup.
-- Production already records this migration version; this file restores the
-- migration source to the repository so clean local/Staging resets reproduce
-- the same customer_profiles schema. Do not create a second migration for
-- this column or apply a manual Production DDL change.
alter table public.customer_profiles
  add column if not exists gender text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'customer_profiles'
      and c.conname = 'customer_profiles_gender_check'
  ) then
    alter table public.customer_profiles
      add constraint customer_profiles_gender_check
      check (
        gender is null
        or gender in ('male', 'female', 'other', 'prefer_not_to_say')
      );
  end if;
end;
$$;

comment on column public.customer_profiles.gender is
  'Customer-provided gender selection captured at signup. Nullable only for legacy profiles created before this field was introduced.';
