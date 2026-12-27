\set ON_ERROR_STOP on
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"admin"}}',false);
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001');
set role authenticated;
select (public.taskbuddy_admin_create_approval(
  'replay_test','Migration replay approval','Disposable PostgreSQL migration replay test',
  'customer','refund','booking','replay-booking-1','{}'::jsonb,'[]'::jsonb,null
)->>'id') as approval_id \gset
select set_config('taskbuddy.test_approval_id', :'approval_id', false);
select public.taskbuddy_admin_transition_approval(:'approval_id'::uuid,'under_review','Replay review note');
do $$ begin
  perform public.taskbuddy_admin_transition_approval(current_setting('taskbuddy.test_approval_id')::uuid,'completed','must be rejected');
  raise exception 'Completed was incorrectly allowed as a manual transition';
exception when invalid_parameter_value then null;
end $$;
do $$ begin
  insert into public.taskbuddy_founder_approvals(action_key,title,details,requested_by)
  values ('bypass','Bypass','Must be blocked','00000000-0000-4000-8000-000000000001');
  raise exception 'Direct authenticated insert bypassed the audited RPC';
exception when insufficient_privilege then null;
end $$;
reset role;
do $$ declare audit_count integer; approval_status text; test_id uuid := current_setting('taskbuddy.test_approval_id')::uuid; begin
  select count(*) into audit_count from public.admin_audit_log
    where target_type='founder_approval' and target_id=test_id::text;
  if audit_count <> 2 then raise exception 'Expected exactly two atomic audit events, found %',audit_count; end if;
  select status into approval_status from public.taskbuddy_founder_approvals where id=test_id;
  if approval_status <> 'under_review' then raise exception 'Unexpected approval status: %',approval_status; end if;
end $$;
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"department_admin"}}',false);
set role authenticated;
do $$ begin
  perform public.taskbuddy_admin_create_approval('bad_role','Bad role','Must be rejected','platform','general');
  raise exception 'Department Admin was incorrectly allowed to create Founder approvals';
exception when insufficient_privilege then null;
end $$;
reset role;
