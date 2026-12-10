-- REVIEW DRAFT ONLY — pgTAP structural/security assertions for Phase A.
-- Run in a disposable Supabase test database AFTER the reviewed migration.
begin;
select plan(20);
select has_schema('private', 'private authorization schema exists');
select has_table('private', 'user_role_assignments', 'role assignments are private');
select has_table('private', 'admin_permission_grants', 'admin grants are private');
select has_table('private', 'admin_audit_log', 'audit log is private');
select has_table('public', 'partner_profiles', 'partner profile table exists');
select has_table('public', 'service_categories', 'service catalogue exists');
select has_table('public', 'service_areas', 'service areas exist');
select has_table('public', 'partner_service_areas', 'partner area mapping exists');
select ok((select relrowsecurity from pg_class where oid='public.partner_profiles'::regclass), 'partner_profiles has RLS');
select ok((select relrowsecurity from pg_class where oid='public.service_categories'::regclass), 'service_categories has RLS');
select ok((select relrowsecurity from pg_class where oid='public.service_areas'::regclass), 'service_areas has RLS');
select ok((select relrowsecurity from pg_class where oid='public.partner_service_areas'::regclass), 'partner_service_areas has RLS');
select ok((select relrowsecurity from pg_class where oid='private.user_role_assignments'::regclass), 'role assignments have RLS');
select ok((select relrowsecurity from pg_class where oid='private.admin_permission_grants'::regclass), 'admin grants have RLS');
select ok((select relrowsecurity from pg_class where oid='private.admin_audit_log'::regclass), 'audit log has RLS');
select ok(not has_table_privilege('anon','private.user_role_assignments','select'), 'anon cannot read role assignments');
select ok(not has_table_privilege('authenticated','private.user_role_assignments','insert'), 'app users cannot grant roles');
select ok(not has_table_privilege('authenticated','private.admin_permission_grants','insert'), 'app users cannot grant admin permissions');
select ok(not has_table_privilege('authenticated','private.admin_audit_log','insert'), 'app users cannot forge audit records');
select ok(not has_column_privilege('authenticated','public.partner_profiles','verification_status','update'), 'partner cannot update verification status');
select * from finish();
rollback;
