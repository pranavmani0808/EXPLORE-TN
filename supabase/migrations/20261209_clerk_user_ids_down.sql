-- Undo 20261209_clerk_user_ids.sql: user id columns back to uuid, policies back to auth.uid().
-- Only works while every stored user id is still a valid UUID (i.e. before any Clerk user
-- has signed in); otherwise the type change fails and the transaction rolls back, leaving
-- the database unchanged. Foreign keys to auth.users are not restored.

BEGIN;

CREATE TEMP TABLE _clerk_saved_policies ON COMMIT DROP AS
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND (coalesce(qual, '') LIKE '%auth.jwt() ->> ''sub''%' OR coalesce(with_check, '') LIKE '%auth.jwt() ->> ''sub''%');

CREATE TEMP TABLE _clerk_columns ON COMMIT DROP AS
SELECT DISTINCT c.conrelid::regclass AS tbl, a.attname AS col
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f'
  AND c.connamespace = 'public'::regnamespace
  AND c.confrelid = to_regclass('public.users')
UNION
SELECT to_regclass('public.users'), 'id' WHERE to_regclass('public.users') IS NOT NULL
UNION
SELECT to_regclass('public.profiles'), 'id' WHERE to_regclass('public.profiles') IS NOT NULL
UNION
SELECT to_regclass('public.places'), 'created_by'
WHERE EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('public.places') AND attname = 'created_by' AND NOT attisdropped);

CREATE TEMP TABLE _clerk_saved_fks ON COMMIT DROP AS
SELECT c.conrelid::regclass AS tbl, c.conname, pg_get_constraintdef(c.oid) AS def
FROM pg_constraint c
WHERE c.contype = 'f'
  AND c.connamespace = 'public'::regnamespace
  AND c.confrelid = to_regclass('public.users');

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
    EXECUTE format('ALTER TABLE %s ALTER COLUMN %I TYPE uuid USING %I::uuid', r.tbl, r.col, r.col);
  END LOOP;
  IF to_regclass('public.users') IS NOT NULL THEN
    ALTER TABLE public.users ALTER COLUMN id SET DEFAULT gen_random_uuid();
  END IF;
  FOR r IN SELECT * FROM _clerk_saved_fks LOOP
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
      CASE WHEN r.qual IS NULL THEN '' ELSE ' USING (' || replace(r.qual, '(auth.jwt() ->> ''sub''::text)', 'auth.uid()') || ')' END,
      CASE WHEN r.with_check IS NULL THEN '' ELSE ' WITH CHECK (' || replace(r.with_check, '(auth.jwt() ->> ''sub''::text)', 'auth.uid()') || ')' END
    );
  END LOOP;
END $$;

COMMIT;
