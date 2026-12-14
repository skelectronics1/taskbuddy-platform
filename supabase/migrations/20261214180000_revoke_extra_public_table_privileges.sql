-- Revoke SQL-only table privileges that browser API roles do not need.
-- Scope is intentionally limited to the four extra PostgreSQL table privileges.
-- Existing SELECT/INSERT/UPDATE/DELETE grants and all RLS policies remain unchanged.
--
-- This migration expects Supabase migrations to run as postgres. It fails closed
-- if a public base table is owned by another role, rather than silently leaving
-- part of the public schema outside the hardening pass.

begin;

do $$
declare
  v_table record;
  v_other_owner_count integer;
begin
  if current_user <> 'postgres' then
    raise exception 'Privilege hardening must run as postgres; current role is %', current_user;
  end if;

  select count(*)
    into v_other_owner_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
    and c.relowner <> (select oid from pg_roles where rolname = current_user);

  if v_other_owner_count > 0 then
    raise exception
      'Privilege hardening stopped: % public base table(s) are not owned by postgres. Review ownership before applying.',
      v_other_owner_count;
  end if;

  for v_table in
    select n.nspname, c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and c.relowner = (select oid from pg_roles where rolname = current_user)
    order by c.relname
  loop
    execute format(
      'revoke truncate, references, trigger, maintain on table %I.%I from anon, authenticated',
      v_table.nspname,
      v_table.relname
    );
  end loop;
end;
$$;

-- Prevent the same extra privileges from being re-granted automatically to
-- future public tables created by the postgres migration role.
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables
  from anon, authenticated;

commit;
