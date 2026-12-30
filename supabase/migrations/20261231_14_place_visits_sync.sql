-- Sync Explorer Passport visits across devices to Supabase
-- with strict per-user RLS (((select auth.jwt()) ->> 'sub') = user_id).
-- Saved places already sync through public.saved_places (20261231_13_account_saved_places_trips.sql).
-- DO NOT APPLY automatically: review and apply only after explicit approval.

BEGIN;

CREATE TABLE IF NOT EXISTS public.user_place_visits (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  place_slug          TEXT NOT NULL,
  place_name          TEXT NOT NULL,
  district            TEXT NOT NULL,
  verification_method TEXT NOT NULL DEFAULT 'Manual Explorer Log'
    CHECK (verification_method IN ('GPS Check-in', 'Manual Explorer Log')),
  visited_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, place_slug)
);

CREATE INDEX IF NOT EXISTS idx_user_place_visits_user_visited_at
  ON public.user_place_visits (user_id, visited_at DESC);

-- Ensure least-privilege grants and RLS across both user activity tables.
REVOKE ALL ON public.user_place_visits FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_place_visits TO authenticated, service_role;

REVOKE ALL ON public.user_district_visits FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_district_visits TO authenticated, service_role;

ALTER TABLE public.user_place_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_district_visits ENABLE ROW LEVEL SECURITY;

-- 1. user_place_visits RLS
DROP POLICY IF EXISTS users_read_own_place_visits ON public.user_place_visits;
CREATE POLICY users_read_own_place_visits ON public.user_place_visits
  FOR SELECT TO authenticated
  USING (((select auth.jwt()) ->> 'sub') = user_id);

DROP POLICY IF EXISTS users_insert_own_place_visits ON public.user_place_visits;
CREATE POLICY users_insert_own_place_visits ON public.user_place_visits
  FOR INSERT TO authenticated
  WITH CHECK (((select auth.jwt()) ->> 'sub') = user_id);

DROP POLICY IF EXISTS users_update_own_place_visits ON public.user_place_visits;
CREATE POLICY users_update_own_place_visits ON public.user_place_visits
  FOR UPDATE TO authenticated
  USING (((select auth.jwt()) ->> 'sub') = user_id)
  WITH CHECK (((select auth.jwt()) ->> 'sub') = user_id);

DROP POLICY IF EXISTS users_delete_own_place_visits ON public.user_place_visits;
CREATE POLICY users_delete_own_place_visits ON public.user_place_visits
  FOR DELETE TO authenticated
  USING (((select auth.jwt()) ->> 'sub') = user_id);

-- 2. user_district_visits RLS
DROP POLICY IF EXISTS users_read_own_district_visits ON public.user_district_visits;
CREATE POLICY users_read_own_district_visits ON public.user_district_visits
  FOR SELECT TO authenticated
  USING (((select auth.jwt()) ->> 'sub') = user_id);

DROP POLICY IF EXISTS users_insert_own_district_visits ON public.user_district_visits;
CREATE POLICY users_insert_own_district_visits ON public.user_district_visits
  FOR INSERT TO authenticated
  WITH CHECK (((select auth.jwt()) ->> 'sub') = user_id);

DROP POLICY IF EXISTS users_update_own_district_visits ON public.user_district_visits;
CREATE POLICY users_update_own_district_visits ON public.user_district_visits
  FOR UPDATE TO authenticated
  USING (((select auth.jwt()) ->> 'sub') = user_id)
  WITH CHECK (((select auth.jwt()) ->> 'sub') = user_id);

DROP POLICY IF EXISTS users_delete_own_district_visits ON public.user_district_visits;
CREATE POLICY users_delete_own_district_visits ON public.user_district_visits
  FOR DELETE TO authenticated
  USING (((select auth.jwt()) ->> 'sub') = user_id);

COMMIT;
