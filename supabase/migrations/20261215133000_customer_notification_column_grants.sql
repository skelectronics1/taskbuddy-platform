-- Customer notification clients may only acknowledge notifications, never rewrite content or ownership.
begin;
revoke update on table public.taskbuddy_notifications from authenticated;
grant update(read_at,seen_at) on table public.taskbuddy_notifications to authenticated;
commit;
