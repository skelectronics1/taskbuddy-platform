-- Client API roles must never truncate application tables or create/drop triggers.
-- Preserve PUBLIC, postgres and service_role privileges; revoke only anon and authenticated.
-- Default-privilege changes are scoped to postgres, the migration owner; Supabase-managed role defaults are not changed.
revoke truncate, trigger on all tables in schema public from anon, authenticated;

-- Prevent the same privileges from being reintroduced on future public tables
-- created by the migration owner.
alter default privileges for role postgres in schema public
  revoke truncate, trigger on tables from anon, authenticated;
