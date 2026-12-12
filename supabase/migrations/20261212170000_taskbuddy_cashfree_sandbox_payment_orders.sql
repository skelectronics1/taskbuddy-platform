create table if not exists public.taskbuddy_payment_orders (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique,
  booking_id uuid null references public.bookings(id) on delete restrict,
  customer_user_id uuid not null references auth.users(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  purpose text not null check (purpose in ('gateway_test','booking_advance','booking_balance','booking_full')),
  status text not null default 'created' check (status in ('created','pending','paid','failed','expired','cancelled')),
  payment_session_id text,
  cf_order_id text,
  cf_payment_id text,
  payment_mode text,
  payment_status_detail text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists taskbuddy_payment_orders_customer_created_idx
  on public.taskbuddy_payment_orders(customer_user_id, created_at desc);
create index if not exists taskbuddy_payment_orders_booking_idx
  on public.taskbuddy_payment_orders(booking_id) where booking_id is not null;
alter table public.taskbuddy_payment_orders enable row level security;
drop policy if exists "Customers and admins read payment orders" on public.taskbuddy_payment_orders;
create policy "Customers and admins read payment orders"
  on public.taskbuddy_payment_orders for select to authenticated
  using (customer_user_id = auth.uid() or (select public.taskbuddy_app_role()) = 'admin');
revoke insert, update, delete on public.taskbuddy_payment_orders from anon, authenticated;
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='taskbuddy_payment_orders'
  ) then
    alter publication supabase_realtime add table public.taskbuddy_payment_orders;
  end if;
end $$;