-- NOT APPLIED. Waits for Pranav's yes. The site works before and after this runs.
-- 1. is_listed on every places table: false hides a row without deleting it.
-- 2. The three duplicate pairs confirmed on 25 December 2026. In each pair one entry is written in the code and the
--    other is the database row, so the row takes the slug of the page that stays; the old slug redirects
--    (src/lib/place-redirects.ts). Hiding the row instead would lose its photo and facts.
--    Sowcarpet (the fourth pair) already has one row.
-- 3. sub_category for places of worship: temples, churches or mosques. List: data/review/worship.md
begin;

do $$
declare
  t text;
begin
  for t in
    select c.table_name from information_schema.columns c
      join pg_tables p on p.schemaname = 'public' and p.tablename = c.table_name
     where c.table_schema = 'public' and c.table_name like 'places\_%' and c.column_name = 'image_url'
       and c.table_name !~ '_(backup|load)_'
  loop
    execute format('alter table public.%I add column if not exists is_listed boolean not null default true', t);
    execute format('update public.%I set sub_category = ''temples'' where category = ''temple''', t);
  end loop;
end $$;

update public.places_chennai set slug = 'eco-park-chetpet' where slug = 'chetpet-eco-park-sport-fishing-lake';
update public.places_chennai set slug = 'kapaleeshwarar-temple' where slug = 'kapaleeshwarar-temple-mylapore';
update public.places_chennai set slug = 'n4-beach' where slug = 'n4-beach-tondiarpet-pier';

update public.places_ariyalur set category = 'temple', sub_category = 'churches' where slug in ('adaikkala-madha-shrine-elakurichi');
update public.places_around set category = 'temple', sub_category = 'churches' where slug in ('armenian-church-chennai', 'san-thome-basilica', 'st-george-s-cathedral', 'st-mary-s-church-chennai');
update public.places_around set category = 'temple', sub_category = 'mosques' where slug in ('athar-jamad-masjid', 'begumpur-mosque-dindigul', 'jumma-masjid-of-kilakarai', 'kazimar-big-mosque', 'muhyuddin-andavar-mosque', 'nagore-dargah', 'thousand-lights-mosque', 'triplicane-big-mosque');
update public.places_chengalpattu set category = 'temple', sub_category = 'churches' where slug in ('st-josephs-cathedral-chengalpattu');
update public.places_chengalpattu set category = 'temple', sub_category = 'mosques' where slug in ('butt-road-jumma-masjid', 'masjid-e-anwari');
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
update public.places_nagapattinam set category = 'temple', sub_category = 'churches' where slug in ('csi-st-peters-church-nagapattinam', 'velankanni-basilica-of-our-lady-of-good-health');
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

commit;
