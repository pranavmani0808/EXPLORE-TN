-- Phase A (Step 3): Merge any missing or newer rows from the 38 district tables and places_around
-- into public.places before retiring the legacy tables.
-- DO NOT APPLY automatically: review diff counts and wait for explicit confirmation.
begin;

alter table public.places alter column source_table set default 'places';
create unique index if not exists places_slug_uidx on public.places (slug);

do $$
declare
  t text;
  cols constant text := 'id, name, slug, category, sub_category, description, address, latitude, longitude, rating, review_count, entry_fee, timings, best_season, best_season_ta, how_to_reach, how_to_reach_ta, tags, image_url, is_verified, is_featured, created_at, updated_at, state, name_ta, description_ta, facts_checked_at, facts_source_url, image_author, image_license, image_source_url';
  updates text;
begin
  select string_agg(format('%I = excluded.%I', col, col), ', ') into updates
    from unnest(string_to_array(cols, ', ') || array['district', 'source_table']) col
   where col not in ('id', 'slug');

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
    if to_regclass(format('public.%I', t)) is null then
      continue;
    end if;

    execute format(
      $sql$
        insert into public.places (%1$s, district, source_table)
        select distinct on (slug) %1$s, %2$L, %3$L
          from public.%4$I
         where slug is not null
         order by slug, updated_at desc nulls last, created_at desc nulls last
        on conflict (slug) do update
           set %5$s
         where excluded.updated_at is not null
           and (public.places.updated_at is null or excluded.updated_at > public.places.updated_at)
      $sql$,
      cols,
      case when t = 'places_around' then null else substr(t, 8) end,
      t,
      t,
      updates
    );
  end loop;
end $$;

commit;
