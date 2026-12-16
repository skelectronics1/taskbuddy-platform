-- Read-only TaskBuddy database security and integrity scan.
-- This file only reads PostgreSQL catalogs; it never changes schema, data, grants or policies.
\set ON_ERROR_STOP on
\pset pager off
\pset border 1
\echo 'TaskBuddy Database Catalog Scan (read-only)'
\echo 'Severity meanings: critical = investigate immediately; warning = review; info = intentional patterns may exist.'

with findings as (
  select
    'critical'::text as severity,
    'PUBLIC_RLS_DISABLED'::text as check_id,
    format('%I.%I', n.nspname, c.relname) as object_name,
    'Exposed-schema table has Row Level Security disabled.'::text as detail
  from pg_class c
  join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r' and not c.relrowsecurity

  union all

  select
    'warning',
    'PUBLIC_TABLE_NO_PRIMARY_KEY',
    format('%I.%I', n.nspname, c.relname),
    'Public table has no primary key.'
  from pg_class c
  join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r'
    and not exists (
      select 1 from pg_constraint con
      where con.conrelid=c.oid and con.contype='p'
    )

  union all

  select
    'info',
    'RLS_ENABLED_NO_POLICY',
    format('%I.%I', n.nspname, c.relname),
    'RLS is enabled but no policies exist. This can be intentional for service-role-only tables; verify grants and server access.'
  from pg_class c
  join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r' and c.relrowsecurity
    and not exists (
      select 1 from pg_policy pol where pol.polrelid=c.oid
    )

  union all

  select
    case when a.grantee=0 then 'warning' else 'critical' end,
    'PUBLIC_SECURITY_DEFINER_EXECUTE',
    format('%I.%I(%s)', n.nspname, p.proname, pg_get_function_identity_arguments(p.oid)),
    case when a.grantee=0
      then 'SECURITY DEFINER function is executable by PUBLIC; verify this is intentional and restricted internally.'
      else 'SECURITY DEFINER function is executable by anon/authenticated; verify authorization checks and least-privilege grants.'
    end
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
  left join pg_roles gr on gr.oid=a.grantee
  where n.nspname='public' and p.prosecdef
    and a.privilege_type='EXECUTE'
    and (a.grantee=0 or gr.rolname in ('anon','authenticated'))
)
select severity, check_id, object_name, detail
from findings
order by case severity when 'critical' then 1 when 'warning' then 2 else 3 end, check_id, object_name;

\echo 'End of read-only scan. Findings require human review; no automatic remediation is performed.'

-- Fail CI for critical exposure patterns so the workflow alert job is activated.
-- This block reads catalogs only and raises an exception; it does not mutate data.
do $$
begin
  if exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r' and not c.relrowsecurity
  ) then
    raise exception 'Critical database scan finding: public table with RLS disabled.';
  end if;

  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    left join pg_roles gr on gr.oid=a.grantee
    where n.nspname='public' and p.prosecdef
      and a.privilege_type='EXECUTE'
      and (a.grantee=0 or gr.rolname in ('anon','authenticated'))
  ) then
    raise exception 'Critical database scan finding: SECURITY DEFINER function executable by PUBLIC/anon/authenticated.';
  end if;
end
$$;
