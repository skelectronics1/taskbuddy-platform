-- TaskBuddy security readiness audit (READ-ONLY).
-- Run against an isolated test database first. This script performs catalog SELECTs only.
-- It does not read application rows, KYC documents, secrets, or payment payloads.

-- 1) Client roles must not hold table-level TRUNCATE or TRIGGER on public tables.
SELECT
  r.rolname AS grantee,
  n.nspname AS table_schema,
  c.relname AS table_name,
  p.privilege_type
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN (VALUES ('anon'::name), ('authenticated'::name)) AS r(rolname)
CROSS JOIN (VALUES ('TRUNCATE'), ('TRIGGER')) AS p(privilege_type)
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
  AND has_table_privilege(r.rolname, c.oid, p.privilege_type)
ORDER BY grantee, table_name, privilege_type;

-- 2) Public tables with RLS disabled.
SELECT n.nspname AS schema_name, c.relname AS table_name
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND NOT c.relrowsecurity
ORDER BY c.relname;

-- 3) RLS-enabled public tables without any applicable policy.
-- Effective client grants are shown to distinguish server-only tables from exposed ones.
SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  has_table_privilege('anon', c.oid, 'SELECT') AS anon_select,
  has_table_privilege('authenticated', c.oid, 'SELECT') AS authenticated_select,
  has_table_privilege('anon', c.oid, 'INSERT') AS anon_insert,
  has_table_privilege('authenticated', c.oid, 'INSERT') AS authenticated_insert,
  has_table_privilege('anon', c.oid, 'UPDATE') AS anon_update,
  has_table_privilege('authenticated', c.oid, 'UPDATE') AS authenticated_update,
  has_table_privilege('anon', c.oid, 'DELETE') AS anon_delete,
  has_table_privilege('authenticated', c.oid, 'DELETE') AS authenticated_delete
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
  AND c.relrowsecurity
  AND NOT EXISTS (
    SELECT 1
    FROM pg_policies p
    WHERE p.schemaname = n.nspname
      AND p.tablename = c.relname
  )
ORDER BY c.relname;

-- 4) Multiple permissive policies per table/command/role tuple.
SELECT schemaname, tablename, cmd, roles, count(*) AS permissive_policy_count
FROM pg_policies
WHERE schemaname = 'public'
  AND permissive = 'PERMISSIVE'
GROUP BY schemaname, tablename, cmd, roles
HAVING count(*) > 1
ORDER BY tablename, cmd, roles;

-- 5) Foreign-key constraints whose referencing columns are not the leading
-- columns of any valid, non-partial index. These can increase lock duration
-- and referential-check cost; review before adding indexes.
WITH fk AS (
  SELECT
    con.oid,
    con.conrelid,
    con.conname,
    con.conkey
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  JOIN pg_namespace ns ON ns.oid = rel.relnamespace
  WHERE con.contype = 'f'
    AND ns.nspname = 'public'
)
SELECT
  ns.nspname AS schema_name,
  rel.relname AS table_name,
  fk.conname AS foreign_key_name,
  fk.conkey AS referencing_attnums
FROM fk
JOIN pg_class rel ON rel.oid = fk.conrelid
JOIN pg_namespace ns ON ns.oid = rel.relnamespace
WHERE NOT EXISTS (
  SELECT 1
  FROM pg_index i
  WHERE i.indrelid = fk.conrelid
    AND i.indisvalid
    AND i.indpred IS NULL
    AND (i.indkey::smallint[])[0:cardinality(fk.conkey)-1] = fk.conkey
)
ORDER BY rel.relname, fk.conname;

-- 6) Security-definer functions in public schema; review owner, search_path,
-- EXECUTE grants, and caller authorization individually before changing them.
SELECT
  p.oid::regprocedure AS function_signature,
  pg_get_userbyid(p.proowner) AS owner,
  p.prosecdef AS security_definer,
  p.proconfig AS function_settings,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_role_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef
ORDER BY p.oid::regprocedure::text;

-- Interpretation:
-- * Any row in section 1 is a release blocker until privileges are justified/revoked.
-- * Sections 2-4 require table-by-table RLS and policy review; zero policies may be
--   intentional for server-only tables, but client roles must not access them.
-- * Section 5 is an optimization candidate list, not an automatic index migration.
-- * Section 6 is an inventory, not proof of a vulnerability.


-- 7) Fail the audit if client roles can TRUNCATE/TRIGGER current or future tables.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    CROSS JOIN (VALUES ('anon'::name), ('authenticated'::name)) AS r(rolname)
    CROSS JOIN (VALUES ('TRUNCATE'), ('TRIGGER')) AS p(privilege_type)
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p')
      AND has_table_privilege(r.rolname, c.oid, p.privilege_type)
  ) THEN
    RAISE EXCEPTION 'Client roles retain TRUNCATE or TRIGGER on public tables';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef
      AND (
        has_function_privilege('anon', p.oid, 'EXECUTE')
        OR has_function_privilege('authenticated', p.oid, 'EXECUTE')
      )
  ) THEN
    RAISE EXCEPTION 'Client roles can execute a public SECURITY DEFINER function';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_default_acl d
    CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
    WHERE d.defaclrole = 'postgres'::regrole
      AND d.defaclobjtype = 'r'
      AND d.defaclnamespace = 'public'::regnamespace
      AND acl.grantee IN ('anon'::regrole::oid, 'authenticated'::regrole::oid)
      AND acl.privilege_type IN ('TRUNCATE', 'TRIGGER')
  ) THEN
    RAISE EXCEPTION 'Future public tables grant TRUNCATE or TRIGGER to client roles';
  END IF;
END;
$$;

-- 8) Informational: Supabase-managed owners' defaults are reported separately.
-- They are not changed by this application migration and require platform-owner review.
SELECT
  d.defaclrole::regrole AS default_privilege_owner,
  acl.grantee::regrole AS grantee,
  acl.privilege_type
FROM pg_default_acl d
CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
WHERE d.defaclobjtype = 'r'
  AND d.defaclnamespace = 'public'::regnamespace
  AND d.defaclrole <> 'postgres'::regrole
  AND acl.grantee IN (0, 'anon'::regrole::oid, 'authenticated'::regrole::oid)
  AND acl.privilege_type IN ('TRUNCATE', 'TRIGGER')
ORDER BY default_privilege_owner, grantee, privilege_type;
