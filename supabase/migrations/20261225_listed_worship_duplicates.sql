-- Run it once. It changes everything or nothing.
-- 1. is_listed on every places table: false hides a row without deleting it.
-- 2. Duplicates confirmed on 25 December 2026 (data/review/duplicates.md). In each pair one entry is written in the
--    code and the other is the database row, so the row takes the slug of the page that stays; the old slug redirects
--    (src/lib/place-redirects.ts). Hiding the row instead would lose its photo and facts.
--    Tiruchirappalli Fort is the one pair with two rows: the second is hidden.
-- 3. The 8 places stored in the wrong district (data/review/districts.md) move to the right table.
-- 4. sub_category for places of worship: temples, churches or mosques. List: data/review/worship.md
do $$
declare
  t text;
  -- Towns, hills, falls and markets filed under temple keep the sub_category they have.
  not_temples text[] := string_to_array('pandrimalai palani-view poombarai-terraced-village dhimbam sriperumbudur karur kolli-hills agaya-gangai-falls mahabalipuram mahabalipuram-beach mylapore-shopping mylapore toda-village-tribal-settlement piranmalai tenkasi thanjavur tiruchirappalli tirunelveli vellore pilavakkal-dam-foot-hills-falls ayyanar-falls-rajapalayam-hills sivakasi virudhunagar rakachi-amman-falls valli-chunai-falls pulicat-lake-bird-sanctuary-veeraraghavaswamy-temple', ' ');
begin
  for t in
    select c.table_name from information_schema.columns c
      join pg_tables p on p.schemaname = 'public' and p.tablename = c.table_name
     where c.table_schema = 'public' and c.table_name like 'places\_%' and c.column_name = 'image_url'
       and c.table_name !~ '_(backup|load)_'
  loop
    execute format('alter table public.%I add column if not exists is_listed boolean not null default true', t);
    execute format('update public.%I set sub_category = ''temples'' where category = ''temple'' and slug <> all ($1)', t) using not_temples;
  end loop;
end $$;

-- 2
update public.places_chennai set slug = 'eco-park-chetpet' where slug = 'chetpet-eco-park-sport-fishing-lake';
update public.places_chennai set slug = 'kapaleeshwarar-temple' where slug = 'kapaleeshwarar-temple-mylapore';
update public.places_chennai set slug = 'n4-beach' where slug = 'n4-beach-tondiarpet-pier';
update public.places_ariyalur set slug = 'gangaikonda-cholapuram' where slug = 'gangaikonda-cholapuram-temple';
update public.places_around set slug = 'kailasanathar-temple' where slug = 'kailasanathar-temple-kanchipuram';
update public.places_around set slug = 'point-calimere' where slug = 'point-calimere-wildlife-and-bird-sanctuary';
update public.places_around set slug = 'thiruttani-murugan-temple' where slug = 'subramaniya-swamy-temple-tiruttani';
update public.places_chennai set slug = 'breezy-beach' where slug = 'breezy-beach-valmiki-nagar';
update public.places_chennai set slug = 'kasimedu-beach' where slug = 'kasimedu-beach-fishing-harbour';
update public.places_chennai set slug = 'knk-road' where slug = 'khader-nawaz-khan-road-knk-road';
update public.places_chennai set slug = 'nungambakkam-shopping' where slug = 'nungambakkam';
update public.places_chennai set slug = 't-nagar' where slug = 't-nagar-commercial-silk-district';
update public.places_cuddalore set slug = 'chidambaram-nataraja-temple' where slug = 'chidambaram-thillai-nataraja-temple';
update public.places_dindigul set slug = 'dolphins-nose' where slug = 'dolphin-s-nose-viewpoint';
update public.places_dindigul set slug = 'guna-caves' where slug = 'guna-caves-devil-s-kitchen';
update public.places_dindigul set slug = 'pillar-rocks' where slug = 'pillar-rocks-viewpoint';
update public.places_dindigul set slug = 'poombarai-village' where slug = 'poombarai-terraced-village';
update public.places_dindigul set slug = 'poondi' where slug = 'poondi-village-lake';
update public.places_dindigul set slug = 'silver-cascade' where slug = 'silver-cascade-falls';
update public.places_kancheepuram set slug = 'kanchi-kamakshi-amman' where slug = 'kamakshi-amman-temple';
update public.places_madurai set slug = 'meenakshi-amman-temple' where slug = 'arulmigu-meenakshi-sundareswarar-temple';
update public.places_madurai set slug = 'famous-jigarthanda' where slug = 'famous-jigarthanda-town-hall-road';
update public.places_madurai set slug = 'konar-mess' where slug = 'konar-mess-famous-kari-dosa';
update public.places_madurai set slug = 'puthu-mandapam' where slug = 'puthu-mandapam-ancient-thrift-tailor-market';
update public.places_nagapattinam set slug = 'velankanni-basilica' where slug = 'velankanni-basilica-of-our-lady-of-good-health';
update public.places_ramanathapuram set slug = 'rameswaram-ramanathaswamy-temple' where slug = 'ramanathaswamy-temple-22-theerthams';
update public.places_tenkasi set slug = 'courtallam-main-falls' where slug = 'courtallam-main-falls-five-falls';
update public.places_nilgiris set slug = 'avalanche-lake' where slug = 'avalanche-lake-forest-sanctuary';
update public.places_nilgiris set slug = 'botanical-garden-ooty' where slug = 'government-botanical-garden';
update public.places_nilgiris set slug = 'rose-garden-ooty' where slug = 'government-rose-garden';
update public.places_nilgiris set slug = 'ooty-lake' where slug = 'ooty-lake-boat-house';
update public.places_nilgiris set slug = 'ooty-tea-factory' where slug = 'ooty-tea-factory-tea-museum';
update public.places_nilgiris set slug = 'pykara-falls' where slug = 'pykara-lake-waterfalls';
update public.places_nilgiris set slug = 'wildlife-safari-mudumalai' where slug = 'wildlife-safari-in-mudumalai-tiger-reserve';
update public.places_thoothukudi set slug = 'tiruchendur-murugan-temple' where slug = 'subramaniya-swamy-temple-tiruchendur';
update public.places_tirunelveli set slug = 'trek-agasthiyar-falls' where slug = 'agasthiyar-falls-kalyanatheertham-trek-papanasam';
update public.places_tirupattur set slug = 'paragliding-yelagiri' where slug = 'yelagiri-tandem-paragliding-aero-sports-club';
update public.places_vellore set slug = 'vellore-fort-complex' where slug = 'vellore-fort-jalakanteswarar-temple';
update public.places_viluppuram set slug = 'gingee-fort-complex' where slug = 'gingee-fort-rajagiri-krishnagiri-citadel';
update public.places_viluppuram set slug = 'rock-climbing-gingee-fort' where slug = 'rock-climbing-bouldering-at-gingee-monoliths';
update public.places_virudhunagar set slug = 'srivilliputhur-andal-temple' where slug = 'srivilliputhur-andal-temple-vatapatrasayee-temple';
update public.places_around set is_listed = false where slug = 'tiruchirappalli-fort';

-- 3. Copies the columns both tables have, then removes the row from the old table.
do $$
declare
  m text[];
  cols text;
  n int;
begin
  foreach m slice 1 in array array[
    array['places_chengalpattu', 'places_chennai', 'butt-road-jumma-masjid'],
    array['places_dindigul', 'places_theni', 'kumbakkarai-falls'],
    array['places_viluppuram', 'places_kallakurichi', 'veerateeswarar-temple-thirukovilur'],
    array['places_karur', 'places_namakkal', 'sri-navaladi-karuppannaswami-temple-mohanur'],
    array['places_chennai', 'places_tiruvallur', 'masilamaniswara-temple-thirumullaivoyal'],
    array['places_thanjavur', 'places_ariyalur', 'ganga-jadadisvarar-temple'],
    array['places_tiruppur', 'places_dindigul', 'kondarangi-hills'],
    array['places_erode', 'places_tiruppur', 'sri-venkatesa-perumal-temple-melathiruppathi-mondipalayam']
  ]
  loop
    select string_agg(quote_ident(a.column_name), ', ') into cols
      from information_schema.columns a
      join information_schema.columns b on b.table_schema = 'public' and b.table_name = m[2] and b.column_name = a.column_name
     where a.table_schema = 'public' and a.table_name = m[1] and a.is_generated = 'NEVER';
    execute format('insert into public.%I (%s) select %s from public.%I where slug = %L', m[2], cols, cols, m[1], m[3]);
    get diagnostics n = row_count;
    if n <> 1 then raise exception 'Expected one row for %, found %', m[3], n; end if;
    execute format('delete from public.%I where slug = %L', m[1], m[3]);
  end loop;
end $$;

-- 4
update public.places_ariyalur set category = 'temple', sub_category = 'churches' where slug in ('adaikkala-madha-shrine-elakurichi');
update public.places_around set category = 'temple', sub_category = 'churches' where slug in ('armenian-church-chennai', 'basilica-of-the-sacred-heart-of-jesus', 'immaculate-conception-cathedral-pondicherry', 'our-lady-of-dolours-basilica', 'our-lady-of-lourdes-metropolitan-cathedral', 'san-thome-basilica', 'santa-cruz-basilica', 'st-andrew-s-basilica-arthunkal', 'st-francis-church', 'st-francis-xavier-s-cathedral-bengaluru', 'st-george-s-cathedral', 'st-george-s-catholic-forane-church', 'st-lawrence-shrine', 'st-mary-queen-of-peace-basilica', 'st-mary-s-basilica-bangalore', 'st-mary-s-cathedral-pattom-trivandrum', 'st-mary-s-church-chennai', 'st-mary-s-syro-malabar-catholic-cathedral-basilica', 'st-philomena-s-cathedral', 'st-thomas-cathedral-pala', 'vallarpadam-church');
update public.places_around set category = 'temple', sub_category = 'mosques' where slug in ('athar-jamad-masjid', 'begumpur-mosque-dindigul', 'cheraman-juma-masjid', 'jumma-masjid-of-kilakarai', 'kazimar-big-mosque', 'malik-dinar-mosque', 'masjid-i-ala', 'masjid-zeenath-baksh', 'mishkal-mosque', 'muchundi-mosque', 'muhyuddin-andavar-mosque', 'nagore-dargah', 'palayam-juma-masjid', 'thazhathangady-juma-masjid', 'thousand-lights-mosque', 'triplicane-big-mosque');
update public.places_chengalpattu set category = 'temple', sub_category = 'churches' where slug in ('st-josephs-cathedral-chengalpattu');
update public.places_chengalpattu set category = 'temple', sub_category = 'mosques' where slug in ('masjid-e-anwari');
update public.places_chennai set category = 'temple', sub_category = 'mosques' where slug in ('butt-road-jumma-masjid');
update public.places_chennai set category = 'temple', sub_category = 'churches' where slug in ('anderson-church-chennai', 'annai-velankanni-shrine-chennai', 'church-of-our-lady-of-light-chennai', 'csi-church-of-christ-the-king', 'mizpah-church', 'our-lady-of-lourdes-shrine-perambur', 'st-andrew-s-church-chennai', 'st-anne-s-church-nesapakkam', 'st-mary-s-co-cathedral', 'st-matthias-church-vepery', 'st-patricks-church-st-thomas-mount', 'st-peter-s-church-royapuram', 'st-theresa-church-perambur', 'st-thomas-garrison-church', 'wesley-church-egmore');
update public.places_chennai set category = 'temple', sub_category = 'mosques' where slug in ('bahram-jung-mosque', 'hafiz-ahmad-khan-mosque', 'masjid-e-mahmood-choolaimedu', 'masjid-o-anwari');
update public.places_coimbatore set category = 'temple', sub_category = 'churches' where slug in ('holy-trinity-cathedral-coimbatore');
update public.places_coimbatore set category = 'temple', sub_category = 'mosques' where slug in ('kottaimedu-mosque');
update public.places_dharmapuri set category = 'temple', sub_category = 'churches' where slug in ('christ-the-king-church-palacode', 'our-lady-of-mount-carmel-church-b-pallipatti', 'our-lady-of-mount-carmel-church-thenkaraikottai', 'queen-of-angels-church-kadagathur', 'sacred-heart-cathedral-dharmapuri', 'st-antonys-church-bommidi', 'st-francis-xavier-church-kethanahalli', 'st-francis-xavier-church-kovilur');
update public.places_dindigul set category = 'temple', sub_category = 'churches' where slug in ('la-saleth-church', 'st-josephs-cathedral-dindigul');
update public.places_erode set category = 'temple', sub_category = 'churches' where slug in ('brough-memorial-church');
update public.places_kanniyakumari set category = 'temple', sub_category = 'churches' where slug in ('cathedral-of-the-holy-trinity-kanniyakumari', 'church-of-the-sacred-heart-kanniyakumari', 'csi-home-church-nagercoil', 'good-shepherd-church-nithiravilai', 'marthandam-csi-church', 'our-lady-of-ransom-church-kanyakumari', 'ringeltaube-vethamonikam-memorial-church-mylaudy', 'sacred-heart-church-pacode', 'st-antony-s-church-chemmanvilai', 'st-arockiya-nathar-church-vavathurai', 'st-catherine-church-eraviputhenthurai', 'st-francis-xavier-s-cathedral-kottar', 'st-judes-church-chinnathurai', 'st-mary-s-basilica', 'thiruvithamcode-arappally');
update public.places_krishnagiri set category = 'temple', sub_category = 'churches' where slug in ('our-lady-of-fatima-church-krishnagiri', 'our-lady-of-good-health-church-mathigiri', 'our-lady-of-lourdes-church-hosur', 'our-lady-of-lourdes-church-rayakottai', 'our-lady-of-refuge-church-elathagiri', 'our-lady-of-the-rosary-church-averipalli', 'sacred-heart-church-kelamangalam', 'sacred-heart-church-madagondapalli', 'st-antony-s-church-sundampatti', 'st-john-de-britto-church-sesurajapuram', 'st-joseph-church-kathanpallam', 'vinnarasi-madha-church-gopasandiram', 'vinnarasi-madha-church-kandikuppam');
update public.places_madurai set category = 'temple', sub_category = 'churches' where slug in ('st-mary-s-cathedral-madurai');
update public.places_madurai set category = 'temple', sub_category = 'mosques' where slug in ('goripalayam-mosque');
update public.places_mayiladuthurai set category = 'temple', sub_category = 'churches' where slug in ('new-jerusalem-church-tranquebar', 'zion-church-tharangambadi');
update public.places_nagapattinam set category = 'temple', sub_category = 'churches' where slug in ('csi-st-peters-church-nagapattinam', 'velankanni-basilica');
update public.places_nilgiris set category = 'temple', sub_category = 'churches' where slug in ('annai-velankanni-church-burliar', 'sacred-heart-cathedral-ooty', 'st-stephen-s-church-udhagamandalam');
update public.places_pudukkottai set category = 'temple', sub_category = 'churches' where slug in ('avur-church');
update public.places_ramanathapuram set category = 'temple', sub_category = 'churches' where slug in ('basilica-of-st-john-de-britto');
update public.places_salem set category = 'temple', sub_category = 'churches' where slug in ('csi-immanuel-church', 'csi-lechler-memorial-church-salem', 'st-marys-co-cathedral-salem');
update public.places_sivaganga set category = 'temple', sub_category = 'churches' where slug in ('alangara-annai-cathedral-sivaganga');
update public.places_thanjavur set category = 'temple', sub_category = 'churches' where slug in ('poondi-madha-basilica', 'sacred-heart-cathedral-thanjavur', 'schwartz-church', 'st-marys-cathedral-thanjavur');
update public.places_thoothukudi set category = 'temple', sub_category = 'churches' where slug in ('basilica-of-our-lady-of-assumption-kamanayakkanpatti', 'our-lady-of-snows-basilica-roche-park', 'sacred-heart-cathedral-thoothukudi', 'st-stephen-s-church-kombuthurai');
update public.places_thoothukudi set category = 'temple', sub_category = 'mosques' where slug in ('khutba-periya-palli-kayalpattinam');
update public.places_tiruchirappalli set category = 'temple', sub_category = 'churches' where slug in ('our-lady-of-lourdes-church-tiruchirapalli', 'st-mary-s-cathedral-tiruchirappalli');
update public.places_tirunelveli set category = 'temple', sub_category = 'churches' where slug in ('clarinda-church-palayamkottai', 'our-lady-of-snows', 'saint-paul-church-mela-ilandaikulam', 'st-joseph-shrine-panagudi');
update public.places_vellore set category = 'temple', sub_category = 'churches' where slug in ('assumption-cathedral-vellore');
