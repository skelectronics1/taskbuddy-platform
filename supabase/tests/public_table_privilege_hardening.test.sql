-- TaskBuddy public-table privilege hardening regression test.
-- Run after migration 20261214180000_revoke_extra_public_table_privileges.sql.
-- This test does not create, update, or delete application rows. It creates one
-- disposable probe table to verify future-table defaults, then drops that table.

create table public.privilege_default_probe (id bigint primary key);

do $$
declare
  v_count integer;
begin
  -- No browser role may retain SQL-only table privileges on public base tables.
  select count(*)
    into v_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
    and (
      has_table_privilege('anon', c.oid, 'TRUNCATE')
      or has_table_privilege('anon', c.oid, 'REFERENCES')
      or has_table_privilege('anon', c.oid, 'TRIGGER')
      or has_table_privilege('anon', c.oid, 'MAINTAIN')
      or has_table_privilege('authenticated', c.oid, 'TRUNCATE')
      or has_table_privilege('authenticated', c.oid, 'REFERENCES')
      or has_table_privilege('authenticated', c.oid, 'TRIGGER')
      or has_table_privilege('authenticated', c.oid, 'MAINTAIN')
    );

  if v_count <> 0 then
    raise exception 'Expected zero extra browser-role table privileges; found % affected public table(s)', v_count;
  end if;

  -- The migration role's future-table defaults must not reintroduce the extras.
  select count(*)
    into v_count
  from pg_default_acl d
  join pg_namespace n on n.oid = d.defaclnamespace
  cross join lateral aclexplode(d.defaclacl) a
  join pg_roles grantee on grantee.oid = a.grantee
  where n.nspname = 'public'
    and d.defaclobjtype = 'r'
    and d.defaclrole = (select oid from pg_roles where rolname = 'postgres')
    and grantee.rolname in ('anon', 'authenticated')
    and a.privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN');

  if v_count <> 0 then
    raise exception 'Postgres default privileges still grant extra public-table privileges to browser roles';
  end if;

  if has_table_privilege('anon', 'public.privilege_default_probe', 'TRUNCATE')
     or has_table_privilege('anon', 'public.privilege_default_probe', 'REFERENCES')
     or has_table_privilege('anon', 'public.privilege_default_probe', 'TRIGGER')
     or has_table_privilege('anon', 'public.privilege_default_probe', 'MAINTAIN')
     or has_table_privilege('authenticated', 'public.privilege_default_probe', 'TRUNCATE')
     or has_table_privilege('authenticated', 'public.privilege_default_probe', 'REFERENCES')
     or has_table_privilege('authenticated', 'public.privilege_default_probe', 'TRIGGER')
     or has_table_privilege('authenticated', 'public.privilege_default_probe', 'MAINTAIN') then
    raise exception 'A newly created public table inherited extra browser-role privileges';
  end if;

  -- Existing application CRUD grants are deliberately preserved.
  if not has_table_privilege('authenticated', 'public.bookings', 'SELECT')
     or not has_table_privilege('authenticated', 'public.bookings', 'INSERT')
     or not has_table_privilege('authenticated', 'public.bookings', 'UPDATE')
     or has_table_privilege('authenticated', 'public.bookings', 'DELETE') then
    raise exception 'Bookings authenticated CRUD grants changed unexpectedly';
  end if;

  if not has_table_privilege('authenticated', 'public.booking_partner_offers', 'SELECT')
     or not has_table_privilege('authenticated', 'public.booking_partner_offers', 'INSERT')
     or not has_table_privilege('authenticated', 'public.booking_partner_offers', 'UPDATE')
     or not has_table_privilege('authenticated', 'public.booking_partner_offers', 'DELETE') then
    raise exception 'Partner offer authenticated CRUD grants changed unexpectedly';
  end if;

  if not has_table_privilege('authenticated', 'public.support_ticket_messages', 'SELECT')
     or not has_table_privilege('authenticated', 'public.support_ticket_messages', 'INSERT')
     or has_table_privilege('authenticated', 'public.support_ticket_messages', 'UPDATE')
     or has_table_privilege('authenticated', 'public.support_ticket_messages', 'DELETE') then
    raise exception 'Support message authenticated grants changed unexpectedly';
  end if;

  if not has_table_privilege('authenticated', 'public.taskbuddy_payment_orders', 'SELECT')
     or has_table_privilege('authenticated', 'public.taskbuddy_payment_orders', 'INSERT')
     or has_table_privilege('authenticated', 'public.taskbuddy_payment_orders', 'UPDATE')
     or has_table_privilege('authenticated', 'public.taskbuddy_payment_orders', 'DELETE') then
    raise exception 'Payment order authenticated grants changed unexpectedly';
  end if;

  if not has_table_privilege('anon', 'public.taskbuddy_feature_controls', 'SELECT') then
    raise exception 'Anonymous feature-control SELECT grant was unexpectedly removed';
  end if;

  if not has_table_privilege('service_role', 'public.bookings', 'SELECT')
     or not has_table_privilege('service_role', 'public.bookings', 'INSERT')
     or not has_table_privilege('service_role', 'public.bookings', 'UPDATE')
     or not has_table_privilege('service_role', 'public.bookings', 'DELETE') then
    raise exception 'Service-role booking CRUD grants changed unexpectedly';
  end if;

  -- RLS remains enabled on representative customer, partner, booking and support data.
  if exists (
    select 1
    from (values
      ('public.bookings'::regclass),
      ('public.booking_partner_offers'::regclass),
      ('public.customer_profiles'::regclass),
      ('public.partner_profiles'::regclass),
      ('public.support_ticket_messages'::regclass),
      ('public.taskbuddy_feature_controls'::regclass),
      ('public.taskbuddy_finance_ledger'::regclass)
    ) as expected(table_oid)
    join pg_class c on c.oid = expected.table_oid
    where not c.relrowsecurity
  ) then
    raise exception 'RLS was unexpectedly disabled on a protected TaskBuddy table';
  end if;
end;
$$;

drop table public.privilege_default_probe;
