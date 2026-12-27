-- Backfill verified Wikimedia Commons photos and generated AI WebP illustrations for places lacking photos.
--   1) Create public Supabase Storage bucket 'place-illustrations' (WebP <= 512 KB, writable only by service_role).
--   2) Update 15 places with verified Wikimedia Commons photos + author/license/source credits.
--   3) Update 7 places with bespoke AI-generated WebP illustrations in 'place-illustrations' (595.5 KB total).
--   4) 143 places remain on existing category fallback illustrations (blocked by Nano Banana quota reset).
-- Source manifest: supabase/seed/place-photo-and-ai-backfill.json
-- DO NOT APPLY until Storage objects are uploaded via scripts/upload-place-illustrations.mjs and approved.

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('place-illustrations', 'place-illustrations', true, 524288, array['image/webp'])
on conflict (id) do nothing;

-- 1. Verified Wikimedia Commons photographs found across Wikipedia (EN/TA), Wikidata, OSM, and Commons
with real_photos(slug, image_url, image_author, image_license, image_source_url) as (
  values
    ('vandalur-reserve-forest', 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Reserve_Forest_PGR6.JPG/960px-Reserve_Forest_PGR6.JPG', 'Girisrin at English Wikipedia', 'CC BY 3.0', 'https://commons.wikimedia.org/wiki/File:Reserve_Forest_PGR6.JPG'),
    ('perungudi-lake', 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Perungudi_Lake_Full_View.jpg', 'Premranand', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Perungudi_Lake_Full_View.jpg'),
    ('sivaji-ganesan-memorial', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Sivaji_Ganesan_Statue.jpg/960px-Sivaji_Ganesan_Statue.jpg', 'Brandvenkatr', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Sivaji_Ganesan_Statue.jpg'),
    ('sowcarpet', 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Jain_Mandir%2C%28BHAGWAN_SHRI_PARSVANATHJI%29_Mint_Street%2C_Chennai_-_panoramio_%281%29.jpg/960px-Jain_Mandir%2C%28BHAGWAN_SHRI_PARSVANATHJI%29_Mint_Street%2C_Chennai_-_panoramio_%281%29.jpg', 'RAJUKHAN SR RAJESH', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Jain_Mandir,(BHAGWAN_SHRI_PARSVANATHJI)_Mint_Street,_Chennai_-_panoramio_(1).jpg'),
    ('chinnar-dam', 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Shoolagiri-dam-Krishnagiri-Tamilnadu.jpg/960px-Shoolagiri-dam-Krishnagiri-Tamilnadu.jpg', 'Vaikoovery', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Shoolagiri-dam-Krishnagiri-Tamilnadu.jpg'),
    ('melagiri-hills', 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Spider_Valley_Aiyur_Melagiri.jpg/960px-Spider_Valley_Aiyur_Melagiri.jpg', 'AparnaVK', 'CC BY 3.0', 'https://commons.wikimedia.org/wiki/File:Spider_Valley_Aiyur_Melagiri.jpg'),
    ('venugopala-swamy-temple-rangopanditha-agraharam', 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/%E0%AE%87%E0%AE%B0%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AF%8B%E0%AE%AA%E0%AE%A3%E0%AF%8D%E0%AE%9F%E0%AE%BF%E0%AE%A4_%E0%AE%85%E0%AE%95%E0%AF%8D%E0%AE%B0%E0%AE%BE%E0%AE%B0%E0%AE%AE%E0%AF%8D_%E0%AE%B5%E0%AF%87%E0%AE%A3%E0%AF%81%E0%AE%95%E0%AF%8B%E0%AE%AA%E0%AE%BE%E0%AE%B2_%E0%AE%9A%E0%AF%81%E0%AE%B5%E0%AE%BE%E0%AE%AE%E0%AE%BF_%E0%AE%95%E0%AF%8B%E0%AE%AF%E0%AE%BF%E0%AE%B2%E0%AF%8D.jpg/960px-%E0%AE%87%E0%AE%B0%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AF%8B%E0%AE%AA%E0%AE%A3%E0%AF%8D%E0%AE%9F%E0%AE%BF%E0%AE%A4_%E0%AE%85%E0%AE%95%E0%AF%8D%E0%AE%B0%E0%AE%BE%E0%AE%B0%E0%AE%AE%E0%AF%8D_%E0%AE%B5%E0%AF%87%E0%AE%A3%E0%AF%81%E0%AE%95%E0%AF%8B%E0%AE%AA%E0%AE%BE%E0%AE%B2_%E0%AE%9A%E0%AF%81%E0%AE%B5%E0%AE%BE%E0%AE%AE%E0%AE%BF_%E0%AE%95%E0%AF%8B%E0%AE%AF%E0%AE%BF%E0%AE%B2%E0%AF%8D.jpg', 'Arulghsr', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:%E0%AE%87%E0%AE%B0%E0%AE%99%E0%AF%8D%E0%AE%95%E0%AF%8B%E0%AE%AA%E0%AE%A3%E0%AF%8D%E0%AE%9F%E0%AE%BF%E0%AE%A4_%E0%AE%85%E0%AE%95%E0%AF%8D%E0%AE%B0%E0%AE%BE%E0%AE%B0%E0%AE%AE%E0%AF%8D_%E0%AE%B5%E0%AF%87%E0%AE%A3%E0%AF%81%E0%AE%95%E0%AF%8B%E0%AE%AA%E0%AE%BE%E0%AE%B2_%E0%AE%9A%E0%AF%81%E0%AE%B5%E0%AE%BE%E0%AE%AE%E0%AE%BF_%E0%AE%95%E0%AF%8B%E0%AE%AF%E0%AE%BF%E0%AE%B2%E0%AF%8D.jpg'),
    ('uthavedeeswarar-temple', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/Uthavaitheesvarar_Inside.jpg/960px-Uthavaitheesvarar_Inside.jpg', 'Kasiarunachalam', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Uthavaitheesvarar_Inside.jpg'),
    ('nagapattinam-lighthouse', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Nagapattinam1.JPG/960px-Nagapattinam1.JPG', 'Ssriram mt', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Nagapattinam1.JPG'),
    ('nellukada-mariamman-temple', 'https://upload.wikimedia.org/wikipedia/commons/b/b8/Nellukkadaimariammantemple.jpg', 'பா.ஜம்புலிங்கம்', 'CC0', 'https://commons.wikimedia.org/wiki/File:Nellukkadaimariammantemple.jpg'),
    ('ariyalur-mariamman-temple-kumbakonam', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/Uppukkara_street_ariyalur_mariamman.jpg/960px-Uppukkara_street_ariyalur_mariamman.jpg', 'பா.ஜம்புலிங்கம்', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Uppukkara_street_ariyalur_mariamman.jpg'),
    ('kumbakonam-brahma-temple', 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Vedanarayanaperumal_temple.JPG/960px-Vedanarayanaperumal_temple.JPG', 'பா.ஜம்புலிங்கம்', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Vedanarayanaperumal_temple.JPG'),
    ('muchandi-pathalakaliamman-temple-kumbakonam', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Mucchandi_badalakaliamman_temple.JPG/960px-Mucchandi_badalakaliamman_temple.JPG', 'பா.ஜம்புலிங்கம்', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Mucchandi_badalakaliamman_temple.JPG'),
    ('mahendragiri', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Cape_Comorin%2C_Taken_Near_Calcad_-_British_Library_X432_4%281%29.jpg/960px-Cape_Comorin%2C_Taken_Near_Calcad_-_British_Library_X432_4%281%29.jpg', 'Thomas Daniell', 'Public domain', 'https://commons.wikimedia.org/wiki/File:Cape_Comorin,_Taken_Near_Calcad_-_British_Library_X432_4(1).jpg'),
    ('ayyanar-falls-rajapalayam-hills', 'https://upload.wikimedia.org/wikipedia/commons/0/0d/Western_Ghats_RYM_Stream.jpg', 'Pragadeeshraja at English Wikipedia', 'Public domain', 'https://commons.wikimedia.org/wiki/File:Western_Ghats_RYM_Stream.jpg')
)
update public.places p
   set image_url = rp.image_url,
       image_author = rp.image_author,
       image_license = rp.image_license,
       image_source_url = rp.image_source_url,
       updated_at = now()
  from real_photos rp
 where p.slug = rp.slug
   and (p.image_url is null or btrim(p.image_url) = '' or p.image_url like '/%');

-- 2. Bespoke AI-generated WebP illustrations in Supabase Storage bucket 'place-illustrations' (no photo credit)
with ai_illustrations(slug, image_url) as (
  values
    ('kaliyuga-varadaraja-perumal-temple', 'https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/kaliyuga-varadaraja-perumal-temple.webp'),
    ('butt-road-jumma-masjid', 'https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/butt-road-jumma-masjid.webp'),
    ('glow-garden-mahabalipuram', 'https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/glow-garden-mahabalipuram.webp'),
    ('karikattukuppam-beach', 'https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/karikattukuppam-beach.webp'),
    ('periya-eri', 'https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/periya-eri.webp'),
    ('apparswami-temple', 'https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/apparswami-temple.webp'),
    ('chinnakallar-falls', 'https://ajxnljrhueiiuwavbrra.supabase.co/storage/v1/object/public/place-illustrations/chinnakallar-falls.webp')
)
update public.places p
   set image_url = ai.image_url,
       image_author = null,
       image_license = null,
       image_source_url = null,
       updated_at = now()
  from ai_illustrations ai
 where p.slug = ai.slug
   and (p.image_url is null or btrim(p.image_url) = '' or p.image_url like '/%');

commit;
