alter table public.taskbuddy_payment_orders
  add column if not exists gateway text not null default 'cashfree',
  add column if not exists gateway_order_id text,
  add column if not exists gateway_payment_id text,
  add column if not exists gateway_payment_method text;

alter table public.taskbuddy_payment_orders
  drop constraint if exists taskbuddy_payment_orders_gateway_check;
alter table public.taskbuddy_payment_orders
  add constraint taskbuddy_payment_orders_gateway_check
  check (gateway in ('cashfree','razorpay'));

create unique index if not exists taskbuddy_payment_orders_gateway_order_uidx
  on public.taskbuddy_payment_orders(gateway, gateway_order_id)
  where gateway_order_id is not null;

create unique index if not exists taskbuddy_payment_orders_gateway_payment_uidx
  on public.taskbuddy_payment_orders(gateway, gateway_payment_id)
  where gateway_payment_id is not null;

create table if not exists public.taskbuddy_payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  gateway text not null check (gateway in ('cashfree','razorpay')),
  event_id text not null,
  event_type text not null,
  payload_sha256 text not null,
  processing_status text not null default 'received'
    check (processing_status in ('received','processed','failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (gateway, event_id)
);

alter table public.taskbuddy_payment_webhook_events enable row level security;
revoke all on public.taskbuddy_payment_webhook_events from anon, authenticated;
