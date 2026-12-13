create policy "Super Admin writes own audit events"
on public.admin_audit_log
for insert
to authenticated
with check (
  (select public.taskbuddy_app_role()) = 'admin'
  and actor_user_id = (select auth.uid())
);
