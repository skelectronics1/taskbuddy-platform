-- Least-privilege grants for notification and account-deletion client access.
begin;

revoke all on table public.taskbuddy_notifications from anon,authenticated;
grant select on table public.taskbuddy_notifications to authenticated;
grant update(read_at,seen_at) on table public.taskbuddy_notifications to authenticated;

revoke all on table public.taskbuddy_notification_preferences from anon,authenticated;
grant select,insert,update on table public.taskbuddy_notification_preferences to authenticated;

revoke all on table public.taskbuddy_notification_devices from anon,authenticated;
grant select,insert,update,delete on table public.taskbuddy_notification_devices to authenticated;

revoke all on table public.customer_account_deletion_requests from anon,authenticated;
grant select,insert on table public.customer_account_deletion_requests to authenticated;

commit;
