-- Disposable PostgreSQL 17 fixture for public-table privilege hardening CI.
-- This file runs only against the workflow's ephemeral database.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end;
$$;

create table public.bookings (id bigint primary key);
create table public.booking_partner_offers (id bigint primary key);
create table public.customer_profiles (id bigint primary key);
create table public.partner_profiles (id bigint primary key);
create table public.support_ticket_messages (id bigint primary key);
create table public.taskbuddy_payment_orders (id bigint primary key);
create table public.taskbuddy_feature_controls (id bigint primary key);
create table public.taskbuddy_finance_ledger (id bigint primary key);

alter table public.bookings enable row level security;
alter table public.booking_partner_offers enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.partner_profiles enable row level security;
alter table public.support_ticket_messages enable row level security;
alter table public.taskbuddy_payment_orders enable row level security;
alter table public.taskbuddy_feature_controls enable row level security;
alter table public.taskbuddy_finance_ledger enable row level security;

-- Seed the same broad default grants that the hardening migration is designed to remove.
grant truncate, references, trigger, maintain on all tables in schema public to anon, authenticated;
alter default privileges for role postgres in schema public
  grant truncate, references, trigger, maintain on tables to anon, authenticated;

-- Preserve representative existing application grants.
grant select, insert, update on public.bookings to authenticated;
grant select, insert, update, delete on public.booking_partner_offers to authenticated;
grant select, insert, update on public.customer_profiles to authenticated;
grant select, insert, update on public.partner_profiles to authenticated;
grant select, insert on public.support_ticket_messages to authenticated;
grant select on public.taskbuddy_payment_orders to authenticated;
grant select on public.taskbuddy_feature_controls to anon, authenticated;
grant all privileges on public.bookings to service_role;
