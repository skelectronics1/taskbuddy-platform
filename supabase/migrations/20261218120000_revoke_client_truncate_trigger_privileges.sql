-- Client API roles must never truncate application tables or create/drop triggers.
-- Preserve postgres/service_role permissions; revoke only PUBLIC, anon and authenticated.
revoke truncate, trigger on all tables in schema public from public, anon, authenticated;

-- Prevent the same privileges from being reintroduced on future public tables
-- created by the migration owner.
alter default privileges for role postgres in schema public
  revoke truncate, trigger on tables from public, anon, authenticated;
