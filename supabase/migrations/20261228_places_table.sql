-- Phase 3: one public.places table holding every row of places_around and the 38 district tables.
-- NOT applied. It only adds a table; the existing tables are not changed.
-- Until the site and Admin read and write public.places, it is a copy: run this file again to refresh it.
-- Undo: drop table public.places;
begin;

create table if not exists public.places (
  like public.places_around including defaults,
  district text,
  source_table text not null,
  primary key (id)
);
create index if not exists places_district_idx on public.places (district);
create index if not exists places_slug_idx on public.places (slug);

alter table public.places enable row level security;
drop policy if exists places_public_read on public.places;
create policy places_public_read on public.places for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.places from anon, authenticated;

do $$
declare
  t text;
  cols constant text := 'id, name, slug, category, sub_category, description, address, latitude, longitude, rating, review_count, entry_fee, timings, best_season, best_season_ta, how_to_reach, how_to_reach_ta, tags, image_url, is_verified, is_featured, created_at, updated_at, state, name_ta, description_ta, facts_checked_at, facts_source_url, image_author, image_license, image_source_url';
  updates text;
begin
  select string_agg(format('%I = excluded.%I', col, col), ', ') into updates
    from unnest(string_to_array(cols, ', ') || array['district', 'source_table']) col where col <> 'id';
  foreach t in array array[
    'places_ariyalur',
    'places_around',
    'places_chengalpattu',
    'places_chennai',
    'places_coimbatore',
    'places_cuddalore',
    'places_dharmapuri',
    'places_dindigul',
    'places_erode',
    'places_kallakurichi',
    'places_kancheepuram',
    'places_kanniyakumari',
    'places_karur',
    'places_krishnagiri',
    'places_madurai',
    'places_mayiladuthurai',
    'places_nagapattinam',
    'places_namakkal',
    'places_nilgiris',
    'places_perambalur',
    'places_pudukkottai',
    'places_ramanathapuram',
    'places_ranipet',
    'places_salem',
    'places_sivaganga',
    'places_tenkasi',
    'places_thanjavur',
    'places_theni',
    'places_thoothukudi',
    'places_tiruchirappalli',
    'places_tirunelveli',
    'places_tirupattur',
    'places_tiruppur',
    'places_tiruvallur',
    'places_tiruvannamalai',
    'places_tiruvarur',
    'places_vellore',
    'places_viluppuram',
    'places_virudhunagar'
  ] loop
    execute format(
      'insert into public.places (%s, district, source_table) select %s, %L, %L from public.%I on conflict (id) do update set %s',
      cols, cols, case when t = 'places_around' then null else substr(t, 8) end, t, t, updates);
  end loop;
end $$;

commit;
