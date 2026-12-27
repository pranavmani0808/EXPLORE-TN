-- Sync multi-device user saved places and Explorer Passport visits to Supabase
-- with strict per-user RLS ((select auth.uid())::text = user_id).
-- DO NOT APPLY automatically: review and apply only after explicit approval.

BEGIN;

CREATE TABLE IF NOT EXISTS public.user_saved_places (
  user_id    TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  slug       TEXT NOT NULL,
  name       TEXT NOT NULL,
  category   TEXT,
  district   TEXT,
  image_url  TEXT,
  saved_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_user_saved_places_user_saved_at
  ON public.user_saved_places (user_id, saved_at DESC);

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

-- Ensure least-privilege grants and RLS across all three user activity tables.
REVOKE ALL ON public.user_saved_places FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_saved_places TO authenticated, service_role;

REVOKE ALL ON public.user_place_visits FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_place_visits TO authenticated, service_role;

REVOKE ALL ON public.user_district_visits FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_district_visits TO authenticated, service_role;

ALTER TABLE public.user_saved_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_place_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_district_visits ENABLE ROW LEVEL SECURITY;

-- 1. user_saved_places RLS
DROP POLICY IF EXISTS users_read_own_saved_places ON public.user_saved_places;
CREATE POLICY users_read_own_saved_places ON public.user_saved_places
  FOR SELECT TO authenticated
  USING ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_insert_own_saved_places ON public.user_saved_places;
CREATE POLICY users_insert_own_saved_places ON public.user_saved_places
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_update_own_saved_places ON public.user_saved_places;
CREATE POLICY users_update_own_saved_places ON public.user_saved_places
  FOR UPDATE TO authenticated
  USING ((select auth.uid())::text = user_id)
  WITH CHECK ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_delete_own_saved_places ON public.user_saved_places;
CREATE POLICY users_delete_own_saved_places ON public.user_saved_places
  FOR DELETE TO authenticated
  USING ((select auth.uid())::text = user_id);

-- 2. user_place_visits RLS
DROP POLICY IF EXISTS users_read_own_place_visits ON public.user_place_visits;
CREATE POLICY users_read_own_place_visits ON public.user_place_visits
  FOR SELECT TO authenticated
  USING ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_insert_own_place_visits ON public.user_place_visits;
CREATE POLICY users_insert_own_place_visits ON public.user_place_visits
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_update_own_place_visits ON public.user_place_visits;
CREATE POLICY users_update_own_place_visits ON public.user_place_visits
  FOR UPDATE TO authenticated
  USING ((select auth.uid())::text = user_id)
  WITH CHECK ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_delete_own_place_visits ON public.user_place_visits;
CREATE POLICY users_delete_own_place_visits ON public.user_place_visits
  FOR DELETE TO authenticated
  USING ((select auth.uid())::text = user_id);

-- 3. user_district_visits RLS
DROP POLICY IF EXISTS users_read_own_district_visits ON public.user_district_visits;
CREATE POLICY users_read_own_district_visits ON public.user_district_visits
  FOR SELECT TO authenticated
  USING ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_insert_own_district_visits ON public.user_district_visits;
CREATE POLICY users_insert_own_district_visits ON public.user_district_visits
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_update_own_district_visits ON public.user_district_visits;
CREATE POLICY users_update_own_district_visits ON public.user_district_visits
  FOR UPDATE TO authenticated
  USING ((select auth.uid())::text = user_id)
  WITH CHECK ((select auth.uid())::text = user_id);

DROP POLICY IF EXISTS users_delete_own_district_visits ON public.user_district_visits;
CREATE POLICY users_delete_own_district_visits ON public.user_district_visits
  FOR DELETE TO authenticated
  USING ((select auth.uid())::text = user_id);

COMMIT;
