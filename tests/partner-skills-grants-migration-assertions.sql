\set ON_ERROR_STOP on
insert into auth.users(id) values
 ('00000000-0000-4000-8000-000000000101'),
 ('00000000-0000-4000-8000-000000000102')
on conflict(id) do nothing;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000101',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"admin"}}',false);
set role authenticated;
insert into public.partner_approved_skill_grants(
 partner_user_id,approved_skill_name,grant_status,granted_by,grant_reason
) values (
 '00000000-0000-4000-8000-000000000102','Electrician','active',
 '00000000-0000-4000-8000-000000000101','Verified certificate and practical assessment passed'
);
do $$ begin
 if not exists(select 1 from public.partner_approved_skill_grants
  where partner_user_id='00000000-0000-4000-8000-000000000102'
   and approved_skill_name='Electrician' and grant_status='active') then
  raise exception 'Admin skill grant was not stored';
 end if;
end $$;
reset role;
do $$ begin
 if not exists(select 1 from public.partner_skill_grant_audit
  where partner_user_id='00000000-0000-4000-8000-000000000102'
   and actor_user_id='00000000-0000-4000-8000-000000000101'
   and action='grant') then
  raise exception 'Admin skill grant audit event missing';
 end if;
end $$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000102',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"partner"}}',false);
set role authenticated;
do $$ begin
 insert into public.partner_approved_skill_grants(
  partner_user_id,approved_skill_name,grant_status,granted_by,grant_reason
 ) values (
  '00000000-0000-4000-8000-000000000102','Doctor','active',
  '00000000-0000-4000-8000-000000000102','Partner self grant attempt'
 );
 raise exception 'Partner was able to self-grant a skill';
exception when insufficient_privilege then null;
end $$;
do $$ begin
 if not exists(select 1 from public.partner_approved_skill_grants
  where partner_user_id=auth.uid() and approved_skill_name='Electrician') then
  raise exception 'Partner cannot read own granted skills';
 end if;
end $$;
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000101',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"admin"}}',false);
set role authenticated;
update public.partner_approved_skill_grants
set grant_status='suspended',updated_by=auth.uid(),change_reason='Partner needs refresher training'
where partner_user_id='00000000-0000-4000-8000-000000000102'
 and approved_skill_name='Electrician';
reset role;
do $$ begin
 if not exists(select 1 from public.partner_skill_grant_audit
  where partner_user_id='00000000-0000-4000-8000-000000000102'
   and action='suspend' and reason='Partner needs refresher training') then
  raise exception 'Skill suspension was not audited with reason';
 end if;
 if position('PARTNER_SPECIALIST_SKILL_NOT_ADMIN_GRANTED' in pg_get_functiondef('private.apply_partner_offer_response()'::regprocedure))=0 then
  raise exception 'Booking acceptance does not enforce Admin skill grants';
 end if;
end $$;
