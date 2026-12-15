-- Trigger-only Customer notification functions must not be callable as public RPC endpoints.
-- PostgreSQL triggers continue to invoke their functions after creation; clients do not need EXECUTE.
revoke all on function public.taskbuddy_notify_customer_booking_event() from public, anon, authenticated;
revoke all on function public.taskbuddy_notify_customer_payment_event() from public, anon, authenticated;
revoke all on function public.taskbuddy_notify_customer_support_reply() from public, anon, authenticated;
grant execute on function public.taskbuddy_notify_customer_booking_event() to service_role;
grant execute on function public.taskbuddy_notify_customer_payment_event() to service_role;
grant execute on function public.taskbuddy_notify_customer_support_reply() to service_role;
