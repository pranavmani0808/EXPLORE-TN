-- Phase 4: Security, RLS initplan, FK indexes, duplicate cleanup, and Commons credits.
-- Verified against Supabase security & performance advisors on 2026-12-26.
begin;

-- 1. Covering indexes for unindexed foreign keys
create index if not exists idx_place_suggestions_user_id on public.place_suggestions (user_id);
create index if not exists idx_user_queries_user_id on public.user_queries (user_id);

-- 2. Wrap auth.jwt() in (select auth.jwt()) so Postgres evaluates it once per statement (auth_rls_initplan)
drop policy if exists users_read_own on public.users;
create policy users_read_own on public.users
  for select to authenticated
  using (((select auth.jwt()) ->> 'sub'::text) = id);

drop policy if exists users_read_own_profile on public.user_profiles;
create policy users_read_own_profile on public.user_profiles
  for select to authenticated
  using (((select auth.jwt()) ->> 'sub'::text) = user_id);

drop policy if exists users_read_own_stats on public.user_stats;
create policy users_read_own_stats on public.user_stats
  for select to authenticated
  using (((select auth.jwt()) ->> 'sub'::text) = user_id);

drop policy if exists users_read_own_reviews on public.user_reviews;
create policy users_read_own_reviews on public.user_reviews
  for select to authenticated
  using (((select auth.jwt()) ->> 'sub'::text) = user_id);

drop policy if exists users_insert_own_reviews on public.user_reviews;
create policy users_insert_own_reviews on public.user_reviews
  for insert to authenticated
  with check (((select auth.jwt()) ->> 'sub'::text) = user_id);

drop policy if exists users_read_own_trips on public.saved_trips;
create policy users_read_own_trips on public.saved_trips
  for select to authenticated
  using (((select auth.jwt()) ->> 'sub'::text) = user_id);

drop policy if exists users_insert_own_trips on public.saved_trips;
create policy users_insert_own_trips on public.saved_trips
  for insert to authenticated
  with check (((select auth.jwt()) ->> 'sub'::text) = user_id);

drop policy if exists users_update_own_trips on public.saved_trips;
create policy users_update_own_trips on public.saved_trips
  for update to authenticated
  using (((select auth.jwt()) ->> 'sub'::text) = user_id)
  with check (((select auth.jwt()) ->> 'sub'::text) = user_id);

drop policy if exists users_delete_own_trips on public.saved_trips;
create policy users_delete_own_trips on public.saved_trips
  for delete to authenticated
  using (((select auth.jwt()) ->> 'sub'::text) = user_id);

-- 3. Lock search_path to '' on remaining SECURITY DEFINER RPC functions
alter function public.count_guest_plan(text) set search_path = '';
alter function public.live_share_get(uuid) set search_path = '';
alter function public.live_share_start(text, text, double precision, double precision, text) set search_path = '';
alter function public.live_share_stop(uuid, text) set search_path = '';
alter function public.live_share_update(uuid, text, double precision, double precision, real, real, real, integer, timestamp with time zone) set search_path = '';
alter function public.submit_community_post(text, text, text, text, text, text, integer, text, text) set search_path = '';

-- 4. Remove verified duplicate Kerala row for mukurthi-national-park (keep Nilgiris Tamil Nadu row ae2b1104-e335-4a0e-bdca-92a5fc483949)
delete from public.places where id = 'b4f53a8d-f3cc-4fa9-af40-6fb0a1d0aac7'::uuid;
delete from public.places_around where id = 'b4f53a8d-f3cc-4fa9-af40-6fb0a1d0aac7'::uuid;

-- Enforce slug uniqueness on unified places table now that duplicate is removed
create unique index if not exists places_slug_uidx on public.places (slug);
drop index if exists public.places_slug_idx;

-- 5. Backfill verified Wikimedia Commons photo credits on places_around + public.places
with credits(slug, image_author, image_license, image_source_url) as (
  values
    ('chokramudi', 'Sasikumar p', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Chokramudi_peak.jpg'),
    ('mandalpatti-viewpoint', 'Lahar Jadav', 'CC0', 'https://commons.wikimedia.org/wiki/File:Mandalpatti_Peak,_coorg.jpg'),
    ('mullayanagiri', 'Anvesh1103', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Mullayanagiri_peak.jpg'),
    ('perumbankuthu-waterfalls', 'Shajinss', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Perumbankuthu_waterfall.jpg'),
    ('talakona-waterfalls', 'Eyeofshahval', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Talakona_Waterfalls_near_Tirupati_India.jpg'),
    ('valara-waterfalls', 'Harvinder Chandigarh', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Valara_Waterfalls_03.jpg'),
    ('wayanad-wildlife-sanctuary', 'Rainer Halama', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Wayanad_Wildlife_Sanctuary-WUS06207.jpg')
),
upd_around as (
  update public.places_around p
     set image_author = c.image_author,
         image_license = c.image_license,
         image_source_url = c.image_source_url
    from credits c
   where p.slug = c.slug
     and (p.image_author is null or p.image_license is null or p.image_source_url is null)
)
update public.places p
   set image_author = c.image_author,
       image_license = c.image_license,
       image_source_url = c.image_source_url
  from credits c
 where p.slug = c.slug
   and (p.image_author is null or p.image_license is null or p.image_source_url is null);

-- 6. Replace unverified external image on periyakanal-waterfalls with category illustration
update public.places_around
   set image_url = '/illustrations/falls.webp',
       image_author = null,
       image_license = null,
       image_source_url = null
 where slug = 'periyakanal-waterfalls';

update public.places
   set image_url = '/illustrations/falls.webp',
       image_author = null,
       image_license = null,
       image_source_url = null
 where slug = 'periyakanal-waterfalls';

commit;
