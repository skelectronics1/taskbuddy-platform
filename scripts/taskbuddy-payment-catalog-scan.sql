-- TaskBuddy payment schema safety scan. READ-ONLY catalog inspection only.
\set ON_ERROR_STOP on
\pset pager off
\echo 'TaskBuddy payment schema safety scan (catalog-only; no payment rows read)'

with target as (
 select c.oid,c.relname,n.nspname,c.relrowsecurity
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='public' and c.relname in
 ('taskbuddy_payment_orders','taskbuddy_finance_ledger','taskbuddy_founder_approvals','bookings')
 and c.relkind='r'
), findings as (
 select case when not relrowsecurity then 'critical' else 'info' end as severity,
        'PAYMENT_TABLE_RLS'::text as check_id,
        format('%I.%I',nspname,relname) as object_name,
        case when not relrowsecurity then 'Payment/finance table has RLS disabled.'
             else 'RLS is enabled; verify ownership and Admin/Partner/customer policies.' end as detail
 from target
 union all
 select 'critical','PAYMENT_TABLE_CLIENT_GRANT',format('%I.%I',n.nspname,c.relname),
        'anon/authenticated has direct table privileges; review payment-data exposure.'
 from target t join pg_class c on c.oid=t.oid join pg_namespace n on n.oid=c.relnamespace
 where has_table_privilege('anon',c.oid,'SELECT')
    or has_table_privilege('anon',c.oid,'INSERT')
    or has_table_privilege('anon',c.oid,'UPDATE')
    or has_table_privilege('anon',c.oid,'DELETE')
    or has_table_privilege('authenticated',c.oid,'SELECT')
    or has_table_privilege('authenticated',c.oid,'INSERT')
    or has_table_privilege('authenticated',c.oid,'UPDATE')
    or has_table_privilege('authenticated',c.oid,'DELETE')
 union all
 select 'warning','PAYMENT_TABLE_MISSING',format('%I.%I','public',expected),
        'Expected payment/finance table is absent from this schema; verify migration and feature state.'
 from (values ('taskbuddy_payment_orders'),('taskbuddy_finance_ledger')) v(expected)
 where not exists(select 1 from target t where t.relname=v.expected)
)
select severity,check_id,object_name,detail from findings
order by case severity when 'critical' then 1 when 'warning' then 2 else 3 end,check_id,object_name;

\echo 'Payment-related triggers and constraints (metadata only)'
select n.nspname as schema_name,c.relname as table_name,t.tgname as trigger_name,
       pg_get_triggerdef(t.oid,true) as trigger_definition
from pg_trigger t join pg_class c on c.oid=t.tgrelid
join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public'
and c.relname in ('taskbuddy_payment_orders','taskbuddy_finance_ledger','bookings')
and not t.tgisinternal
order by c.relname,t.tgname;

-- Fail only on direct client grants or RLS-disabled payment/finance tables.
do $$
begin
 if exists (
  select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r'
    and c.relname in ('taskbuddy_payment_orders','taskbuddy_finance_ledger')
    and not c.relrowsecurity
 ) then raise exception 'Critical payment scan: RLS disabled on payment/finance table'; end if;
 if exists (
  select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r'
    and c.relname in ('taskbuddy_payment_orders','taskbuddy_finance_ledger')
    and (has_table_privilege('anon',c.oid,'SELECT') or has_table_privilege('anon',c.oid,'INSERT')
      or has_table_privilege('anon',c.oid,'UPDATE') or has_table_privilege('anon',c.oid,'DELETE')
      or has_table_privilege('authenticated',c.oid,'SELECT') or has_table_privilege('authenticated',c.oid,'INSERT')
      or has_table_privilege('authenticated',c.oid,'UPDATE') or has_table_privilege('authenticated',c.oid,'DELETE'))
 ) then raise exception 'Critical payment scan: payment/finance table has direct anon/authenticated grants'; end if;
end $$;
\echo 'Completed. No payment rows, customer identities, credentials or provider payloads were read.'
