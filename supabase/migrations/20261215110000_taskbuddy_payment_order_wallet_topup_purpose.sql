-- Allow Customer Wallet top-ups to share the canonical payment order lifecycle.
alter table public.taskbuddy_payment_orders
  drop constraint if exists taskbuddy_payment_orders_purpose_check;

alter table public.taskbuddy_payment_orders
  add constraint taskbuddy_payment_orders_purpose_check
  check (purpose = any (array[
    'gateway_test',
    'booking_advance',
    'booking_balance',
    'booking_full',
    'wallet_topup'
  ]));
