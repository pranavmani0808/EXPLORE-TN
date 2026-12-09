-- Switch user identity from Supabase Auth (UUID) to Clerk (text ids like "user_2abc...").
--
-- Prerequisite: Supabase → Authentication → Third-party Auth → Clerk is enabled, so
-- PostgREST accepts Clerk session tokens and auth.jwt() ->> 'sub' is the Clerk user id.
--
-- What this does, in one transaction:
--   1. Saves and drops RLS policies that call auth.uid() (it casts sub to uuid and
--      would fail for Clerk ids), and views that read the columns being changed.
--   2. Drops foreign keys to public.users(id) and auth.users(id).
--   3. Changes user id columns to text.
--   4. Re-creates the foreign keys to public.users(id) (links to auth.users are not
--      re-created: Clerk users are not in auth.users).
--   5. Re-creates the views, and the policies with auth.uid() replaced by
--      (auth.jwt() ->> 'sub'). Ownership rules stay the same.
-- No rows are deleted. Undo: 20261209_clerk_user_ids_down.sql.

BEGIN;

CREATE TEMP TABLE _clerk_saved_policies ON COMMIT DROP AS
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND (coalesce(qual, '') LIKE '%auth.uid()%' OR coalesce(with_check, '') LIKE '%auth.uid()%');

-- Columns that hold a user id: the PKs below plus every FK to public.users / auth.users.
CREATE TEMP TABLE _clerk_columns ON COMMIT DROP AS
SELECT DISTINCT c.conrelid::regclass AS tbl, a.attname AS col
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f'
  AND c.connamespace = 'public'::regnamespace
  AND c.confrelid IN (SELECT to_regclass('public.users') UNION SELECT to_regclass('auth.users'))
UNION
SELECT to_regclass('public.users'), 'id' WHERE to_regclass('public.users') IS NOT NULL
UNION
SELECT to_regclass('public.profiles'), 'id' WHERE to_regclass('public.profiles') IS NOT NULL;

CREATE TEMP TABLE _clerk_saved_fks ON COMMIT DROP AS
SELECT c.conrelid::regclass AS tbl, c.conname, pg_get_constraintdef(c.oid) AS def,
       (c.confrelid = to_regclass('public.users')) AS recreate
FROM pg_constraint c
WHERE c.contype = 'f'
  AND c.connamespace = 'public'::regnamespace
  AND c.confrelid IN (SELECT to_regclass('public.users') UNION SELECT to_regclass('auth.users'));

CREATE TEMP TABLE _clerk_saved_views ON COMMIT DROP AS
SELECT DISTINCT v.oid::regclass AS view_name, pg_get_viewdef(v.oid) AS def, v.oid AS view_oid
FROM pg_depend d
JOIN pg_rewrite r ON r.oid = d.objid
JOIN pg_class v ON v.oid = r.ev_class AND v.relkind = 'v'
JOIN _clerk_columns cc ON d.refobjid = cc.tbl
JOIN pg_attribute a ON a.attrelid = cc.tbl AND a.attnum = d.refobjsubid AND a.attname = cc.col
WHERE v.relnamespace = 'public'::regnamespace;

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM _clerk_saved_policies LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;

  FOR r IN SELECT * FROM _clerk_saved_views LOOP
    EXECUTE format('DROP VIEW %s', r.view_name);
  END LOOP;

  FOR r IN SELECT * FROM _clerk_saved_fks LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.tbl, r.conname);
  END LOOP;

  FOR r IN SELECT * FROM _clerk_columns LOOP
    EXECUTE format('ALTER TABLE %s ALTER COLUMN %I DROP DEFAULT', r.tbl, r.col);
    EXECUTE format('ALTER TABLE %s ALTER COLUMN %I TYPE text USING %I::text', r.tbl, r.col, r.col);
  END LOOP;

  FOR r IN SELECT * FROM _clerk_saved_fks WHERE recreate LOOP
    EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s', r.tbl, r.conname, r.def);
  END LOOP;

  FOR r IN SELECT * FROM _clerk_saved_views ORDER BY view_oid LOOP
    EXECUTE format('CREATE VIEW %s AS %s', r.view_name, r.def);
  END LOOP;

  FOR r IN SELECT * FROM _clerk_saved_policies LOOP
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s%s%s',
      r.policyname, r.schemaname, r.tablename, r.permissive, r.cmd,
      array_to_string(r.roles, ', '),
      CASE WHEN r.qual IS NULL THEN '' ELSE ' USING (' || replace(r.qual, 'auth.uid()', '(auth.jwt() ->> ''sub'')') || ')' END,
      CASE WHEN r.with_check IS NULL THEN '' ELSE ' WITH CHECK (' || replace(r.with_check, 'auth.uid()', '(auth.jwt() ->> ''sub'')') || ')' END
    );
  END LOOP;
END $$;

COMMIT;
