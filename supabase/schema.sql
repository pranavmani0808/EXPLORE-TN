-- ============================================================
-- ExploreTN — Full Database Schema
-- Users (multi-table, FK-linked) + the public.places catalogue
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- SECTION 1: USER TABLES
-- ============================================================

-- 1a. users — core identity and auth
CREATE TABLE IF NOT EXISTS users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email        TEXT UNIQUE NOT NULL,
  name         TEXT NOT NULL,
  avatar_url   TEXT,
  role         TEXT NOT NULL DEFAULT 'explorer'
                 CHECK (role IN ('explorer','beta_tester','place_manager','route_manager',
                                 'community_manager','content_editor','weather_manager',
                                 'analytics_manager','ai_manager','admin','super_admin')),
  status       TEXT NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active','suspended','pending')),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 1b. user_profiles — personal / extended details
CREATE TABLE IF NOT EXISTS user_profiles (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phone               TEXT,
  bio                 TEXT,
  city                TEXT,
  state               TEXT DEFAULT 'Tamil Nadu',
  country             TEXT DEFAULT 'India',
  date_of_birth       DATE,
  gender              TEXT CHECK (gender IN ('male','female','other','prefer_not_to_say')),
  preferred_language  TEXT DEFAULT 'en',
  website_url         TEXT,
  instagram_handle    TEXT,
  profile_complete    BOOLEAN DEFAULT FALSE,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id)
);

-- 1c. user_stats — gamification, XP, ranks
CREATE TABLE IF NOT EXISTS user_stats (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  xp                INTEGER DEFAULT 0,
  rank_title        TEXT DEFAULT 'Level 0 Explorer',
  level             INTEGER DEFAULT 0,
  district_count    INTEGER DEFAULT 0,
  places_visited    INTEGER DEFAULT 0,
  trips_completed   INTEGER DEFAULT 0,
  reviews_written   INTEGER DEFAULT 0,
  photos_uploaded   INTEGER DEFAULT 0,
  badges            JSONB DEFAULT '[]',
  streak_days       INTEGER DEFAULT 0,
  last_active_at    TIMESTAMPTZ DEFAULT NOW(),
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id)
);

-- 1d. user_district_visits — which districts each user has visited
CREATE TABLE IF NOT EXISTS user_district_visits (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  district     TEXT NOT NULL,
  visited_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, district)
);

-- 1d-2. user_place_visits — per-place Explorer Passport check-ins
CREATE TABLE IF NOT EXISTS user_place_visits (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place_slug          TEXT NOT NULL,
  place_name          TEXT NOT NULL,
  district            TEXT NOT NULL,
  verification_method TEXT NOT NULL DEFAULT 'Manual Explorer Log'
                        CHECK (verification_method IN ('GPS Check-in', 'Manual Explorer Log')),
  visited_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, place_slug)
);

-- 1e. saved_trips — user saved itineraries
CREATE TABLE IF NOT EXISTS saved_trips (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  destination   TEXT,
  district      TEXT,
  start_date    DATE,
  end_date      DATE,
  duration_days INTEGER,
  places        JSONB DEFAULT '[]',
  activities    JSONB DEFAULT '[]',
  notes         TEXT,
  budget        TEXT,
  is_public     BOOLEAN DEFAULT FALSE,
  plan_id       TEXT,   -- the site's own trip id
  plan          JSONB,  -- the whole planner trip
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, plan_id)
);

-- 1e2. saved_places: places a user bookmarked
CREATE TABLE IF NOT EXISTS saved_places (
  user_id       UUID NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  place_key     TEXT NOT NULL,
  item          JSONB NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, place_key)
);

-- 1f. user_reviews — reviews written by users
CREATE TABLE IF NOT EXISTS user_reviews (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place_name   TEXT NOT NULL,
  district     TEXT NOT NULL,
  rating       DECIMAL(2,1) CHECK (rating >= 1 AND rating <= 5),
  review_text  TEXT,
  photos       JSONB DEFAULT '[]',
  helpful_count INTEGER DEFAULT 0,
  status       TEXT DEFAULT 'published' CHECK (status IN ('published','hidden','flagged')),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 1g. user_queries — support / helpdesk
CREATE TABLE IF NOT EXISTS user_queries (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  user_email   TEXT NOT NULL,
  user_name    TEXT,
  subject      TEXT NOT NULL,
  message      TEXT NOT NULL,
  category     TEXT DEFAULT 'general' CHECK (category IN ('general','bug','suggestion','place','trip','other')),
  status       TEXT DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  priority     TEXT DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  reply        TEXT,
  resolved_by  TEXT,
  resolved_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 1h. place_suggestions — community-submitted places
CREATE TABLE IF NOT EXISTS place_suggestions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  user_email    TEXT,
  name          TEXT NOT NULL,
  district      TEXT NOT NULL,
  category      TEXT,
  description   TEXT,
  address       TEXT,
  latitude      DECIMAL(9,6),
  longitude     DECIMAL(9,6),
  image_url     TEXT,
  status        TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by   TEXT,
  review_notes  TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 1i. audit_logs — admin action trail
CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id      TEXT,
  performed_by  TEXT,
  role          TEXT,
  action        TEXT NOT NULL,
  entity_type   TEXT,
  entity_id     TEXT,
  entity_name   TEXT,
  details       TEXT,
  severity      TEXT DEFAULT 'LOW' CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
  ip_address    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 1j. safety_alerts — geospatial safety warnings
CREATE TABLE IF NOT EXISTS safety_alerts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district     TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT,
  alert_type   TEXT CHECK (alert_type IN ('weather','flood','landslide','road','fire','other')),
  severity     TEXT DEFAULT 'LOW' CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
  latitude     DECIMAL(9,6),
  longitude    DECIMAL(9,6),
  active       BOOLEAN DEFAULT TRUE,
  expires_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SECTION 2: PLACES
-- One table for every place. `district` is the district key (chennai, nilgiris, ...) and is
-- null for places outside Tamil Nadu or without a stored district.
-- ============================================================

CREATE TABLE IF NOT EXISTS places (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  slug             TEXT,
  category         TEXT,
  sub_category     TEXT,
  description      TEXT,
  address          TEXT,
  latitude         DECIMAL(9,6),
  longitude        DECIMAL(9,6),
  rating           DECIMAL(2,1) DEFAULT 0,
  review_count     INTEGER DEFAULT 0,
  entry_fee        TEXT DEFAULT 'Free',
  timings          TEXT DEFAULT '6:00 AM – 6:00 PM',
  best_season      TEXT DEFAULT 'October – March',
  tags             TEXT[],
  image_url        TEXT,
  is_verified      BOOLEAN DEFAULT FALSE,
  is_featured      BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  state            TEXT NOT NULL DEFAULT 'Tamil Nadu',
  name_ta          TEXT,
  description_ta   TEXT,
  facts_checked_at DATE,
  facts_source_url TEXT,
  image_author     TEXT,
  image_license    TEXT,
  image_source_url TEXT,
  best_season_ta   TEXT,
  how_to_reach     TEXT,
  how_to_reach_ta  TEXT,
  district         TEXT,
  source_table     TEXT NOT NULL DEFAULT 'places' -- the retired table a row was merged from, or 'places'
);

-- ============================================================
-- SECTION 3: INDEXES FOR PERFORMANCE
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_stats_user_id ON user_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_user_stats_xp ON user_stats(xp DESC);
CREATE INDEX IF NOT EXISTS idx_saved_trips_user_id ON saved_trips(user_id);
CREATE INDEX IF NOT EXISTS idx_user_reviews_user_id ON user_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_user_reviews_district ON user_reviews(district);
CREATE INDEX IF NOT EXISTS idx_user_queries_status ON user_queries(status);
CREATE INDEX IF NOT EXISTS idx_place_suggestions_status ON place_suggestions(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS places_slug_uidx ON places(slug);
CREATE INDEX IF NOT EXISTS places_district_idx ON places(district);

-- ============================================================
-- SECTION 4: ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_district_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_place_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Anyone can read places; only the service role writes them
ALTER TABLE places ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS places_public_read ON places;
CREATE POLICY places_public_read ON places FOR SELECT TO anon, authenticated USING (true);
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON places FROM anon, authenticated;

-- Drop and recreate User policies cleanly
DROP POLICY IF EXISTS "users_read_own" ON users;
CREATE POLICY "users_read_own" ON users FOR SELECT USING (auth.uid()::text = id::text);

DROP POLICY IF EXISTS "users_read_own_profile" ON user_profiles;
CREATE POLICY "users_read_own_profile" ON user_profiles FOR SELECT USING (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "users_read_own_stats" ON user_stats;
CREATE POLICY "users_read_own_stats" ON user_stats FOR SELECT USING (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "users_read_own_trips" ON saved_trips;
CREATE POLICY "users_read_own_trips" ON saved_trips FOR SELECT USING (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "users_insert_own_trips" ON saved_trips;
CREATE POLICY "users_insert_own_trips" ON saved_trips FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS users_manage_own_saved_places ON saved_places;
CREATE POLICY users_manage_own_saved_places ON saved_places FOR ALL TO authenticated
  USING (((SELECT auth.jwt()) ->> 'sub') = user_id::text)
  WITH CHECK (((SELECT auth.jwt()) ->> 'sub') = user_id::text);
REVOKE ALL ON saved_places FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON saved_places TO authenticated;

DROP POLICY IF EXISTS "users_read_own_reviews" ON user_reviews;
CREATE POLICY "users_read_own_reviews" ON user_reviews FOR SELECT USING (auth.uid()::text = user_id::text);

DROP POLICY IF EXISTS "users_insert_own_reviews" ON user_reviews;
CREATE POLICY "users_insert_own_reviews" ON user_reviews FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- Service role (admin) has full access (handled by Supabase service key bypass)

-- ============================================================
-- DONE
-- ============================================================
SELECT 'ExploreTN schema created successfully — ' || count(*)::text || ' tables' AS result
FROM information_schema.tables
WHERE table_schema = 'public' AND table_name IN ('places','users','user_profiles','user_stats','user_district_visits','saved_places','user_place_visits','saved_trips','user_reviews','user_queries','place_suggestions','audit_logs','safety_alerts');
