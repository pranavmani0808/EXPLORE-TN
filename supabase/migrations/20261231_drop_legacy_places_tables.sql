-- Phase A (Step 7): Drop all 38 legacy places_<district> tables, places_around, and backup/staging tables
-- once public.places verification counts match and explicit approval is given.
-- DO NOT APPLY until counts are verified and approved.
begin;

do $$
declare
  t text;
  unmerged bigint;
begin
  if (select count(*) from public.places) < 1500 then
    raise exception 'Refusing to drop legacy tables: public.places has fewer than 1500 rows';
  end if;
  -- Every row must be in public.places, and none may be newer than its copy there.
  -- The tables left out below hold backups and load lists, not places.
  for t in
    select tablename from pg_tables
     where schemaname = 'public' and tablename like 'places\_%'
       and tablename !~ '_(backup|load)_[0-9]+'
  loop
    execute format(
      'select count(*) from public.%I o left join public.places p on p.slug = o.slug
        where p.id is null or o.updated_at > p.updated_at', t) into unmerged;
    if unmerged > 0 then
      raise exception 'Refusing to drop legacy tables: % has % rows missing from or newer than public.places', t, unmerged;
    end if;
  end loop;
end $$;

drop table if exists public.places_around;
drop table if exists public.places_ariyalur;
drop table if exists public.places_chengalpattu;
drop table if exists public.places_chennai;
drop table if exists public.places_coimbatore;
drop table if exists public.places_cuddalore;
drop table if exists public.places_dharmapuri;
drop table if exists public.places_dindigul;
drop table if exists public.places_erode;
drop table if exists public.places_kallakurichi;
drop table if exists public.places_kancheepuram;
drop table if exists public.places_kanniyakumari;
drop table if exists public.places_karur;
drop table if exists public.places_krishnagiri;
drop table if exists public.places_madurai;
drop table if exists public.places_mayiladuthurai;
drop table if exists public.places_nagapattinam;
drop table if exists public.places_namakkal;
drop table if exists public.places_nilgiris;
drop table if exists public.places_perambalur;
drop table if exists public.places_pudukkottai;
drop table if exists public.places_ramanathapuram;
drop table if exists public.places_ranipet;
drop table if exists public.places_salem;
drop table if exists public.places_sivaganga;
drop table if exists public.places_tenkasi;
drop table if exists public.places_thanjavur;
drop table if exists public.places_theni;
drop table if exists public.places_thoothukudi;
drop table if exists public.places_tiruchirappalli;
drop table if exists public.places_tirunelveli;
drop table if exists public.places_tirupattur;
drop table if exists public.places_tiruppur;
drop table if exists public.places_tiruvallur;
drop table if exists public.places_tiruvannamalai;
drop table if exists public.places_tiruvarur;
drop table if exists public.places_vellore;
drop table if exists public.places_viluppuram;
drop table if exists public.places_virudhunagar;

-- Leftover backup and staging tables from Dec 2026 migrations
drop table if exists public.places_dedupe_backup_20261217;
drop table if exists public.places_load_20261223;
drop table if exists public.places_photos_backup_20261223;
drop table if exists public.places_photos_backup_20261223b;
drop table if exists public.places_pins_backup_20261223;

commit;
