CREATE UNIQUE INDEX IF NOT EXISTS taskbuddy_payment_orders_cf_order_id_uidx ON public.taskbuddy_payment_orders (cf_order_id) WHERE cf_order_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS taskbuddy_payment_orders_cf_payment_id_uidx ON public.taskbuddy_payment_orders (cf_payment_id) WHERE cf_payment_id IS NOT NULL;
