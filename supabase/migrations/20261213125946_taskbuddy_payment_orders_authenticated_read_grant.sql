-- Allow authenticated Customer/Admin clients to read payment orders.
-- Row-level security remains enabled and the existing ownership/Admin SELECT policy stays in force.
GRANT SELECT ON TABLE public.taskbuddy_payment_orders TO authenticated;
