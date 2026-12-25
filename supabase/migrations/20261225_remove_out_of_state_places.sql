-- NOT APPLIED. Waits for Pranav's yes.
-- Deletes the 378 places outside Tamil Nadu (Kerala 225, Karnataka 130, Andhra Pradesh 14, Puducherry 9).
-- All of them are in places_around. Full copy: data/backup/out-of-state-places-2026-12.csv
-- No table has a foreign key to places_around. On 25 December 2026 no review, traveller post, saved trip,
-- client trip or stored road distance belonged to any of them; the deletes below cover rows added since.
begin;

create temporary table gone on commit drop as
select slug, name from public.places_around
where state <> 'Tamil Nadu'
  and slug in (
    'abbey-falls', 'adventure-park-kollam', 'adyanpara-falls', 'agumbe-sunset-point', 'akkana-basadi',
    'alappuzha-beach', 'aloyseum', 'aluva-mahadeva-temple', 'ambalappuzha-sri-krishna-temple',
    'ambukuthi-mala', 'amrutesvara-temple', 'anamudi', 'anamudi-shola-national-park',
    'ananthapura-lake-temple', 'anathode-dam', 'anayirangal-dam', 'anchuthengu-fort', 'anginda-peak',
    'antara-gange', 'arakkal-museum', 'aralam-wildlife-sanctuary', 'aranmula-parthasarathy-temple',
    'arattupuzha-temple', 'archaeological-museum-thrissur', 'areekkal-waterfalls', 'arikady-fort',
    'arikamedu', 'aruvikkara-dam', 'ashtamudi-lake', 'athirappilly-falls', 'attukad-waterfalls',
    'attukal-temple', 'azheekal-beach', 'baba-budangiri', 'bahour-lake', 'banasura-hill',
    'banasura-sagar-dam', 'bandipur-national-park', 'bannerghatta-national-park',
    'basilica-of-the-sacred-heart-of-jesus', 'bekal-fort', 'bengaluru-aquarium', 'bengaluru-fort',
    'bengaluru-palace', 'bhadra-wildlife-sanctuary', 'bhoothathankettu', 'biligiriranga-hills-tiger-reserve',
    'bisle-reserve-forest', 'brahmagiri-wildlife-sanctuary', 'brindavan-gardens',
    'cauvery-wildlife-sanctuary', 'chamundi-hills', 'chandragiri-fort', 'chandragiri-fort-2',
    'chandragiri-hill', 'changampuzha-park', 'charpa-falls', 'chavakkad-beach', 'cheeyappara-waterfalls',
    'chembra-peak', 'chennakesava-temple', 'chennakesava-temple-at-somanathapura-mysore', 'cherai-beach',
    'cheraman-juma-masjid', 'cheruthoni-dam', 'chimmini-dam', 'chinnar-wildlife-sanctuary',
    'chittaranjan-palace', 'chokramudi', 'choorakkottukavu-bhagavathy-temple', 'chottanikkara-temple',
    'chunchanakatte-falls', 'cubbon-park', 'daria-daulat-bagh', 'devanahalli-fort',
    'dharmaraya-swamy-temple', 'dharmasthala-temple', 'dodda-ganeshana-gudi', 'dubare-elephant-camp',
    'echo-point', 'edakkal-caves', 'erattayar-dam', 'eravikulam-national-park', 'ezhimala-hill',
    'fort-emmanuel', 'fort-kochi-beach', 'freedom-park-bangalore', 'gaganachukki-falls', 'gavi', 'gavi-dam',
    'gokarnanatheshwara-temple', 'government-museum-bengaluru', 'gundert-museum', 'guruvayur-temple',
    'hal-aerospace-museum', 'halasuru-someshwara-temple-bangalore', 'hanumana-gundi-falls', 'harangi-dam',
    'hebbal-lake', 'hebbe-falls', 'hesaraghatta-lake', 'hill-palace', 'horsley-hills', 'hoysaleswara-temple',
    'idamalayar-dam', 'idukki-dam', 'immaculate-conception-cathedral-pondicherry', 'indo-portuguese-museum',
    'inscription-stones-of-bengaluru', 'international-coir-museum', 'irupu-falls',
    'ishvara-temple-arasikere', 'jaganmohan-palace', 'jamalabad-fort', 'janardanaswamy-temple',
    'jatayu-nature-park', 'jayamangali-blackbuck-reserve', 'jhari-falls', 'jog-falls', 'kabini-dam',
    'kadalundi-bird-sanctuary', 'kadri-manjunath-temple', 'kakkayam-dam', 'kakki-dam', 'kallarkutty-dam',
    'kanhira-puzhan-dam', 'kanipakam-vinayaka-temple', 'kanthanpara-waterfalls', 'kappad', 'karanji-lake',
    'karapuzha-dam', 'kattikkayam-falls', 'kavaledurga-fort', 'kaviyoor-mahadeva-temple-kerala',
    'kdhp-tea-museum', 'kedareswara-temple-halebidu', 'kemmangundi', 'kempegowda-museum',
    'kerala-backwaters', 'kerala-museum', 'kerala-science-and-technology-museum', 'kerala-soil-museum',
    'keralam-museum-of-history-and-heritage', 'keralamkundu-waterfalls', 'kilimanoor-palace', 'kodachadri',
    'kolaramma-temple', 'kollam-beach', 'kollur-mookambika-temple', 'kolukkumalai',
    'kottankulangara-devi-temple-chavara', 'kottiyoor-wildlife-sanctuary', 'kottukal-cave-temple',
    'koundinya-wildlife-sanctuary', 'kovalam-beach', 'koyikkal-palace', 'kozhikode-beach',
    'krishna-raja-sagara', 'krishnapuram-palace', 'kudremukh-national-park', 'kukkarahalli-lake',
    'kukke-subramanya-temple', 'kulamavu-dam', 'kulathupuzha-forest-museum', 'kumarakom-backwaters',
    'kumarakom-bird-sanctuary', 'kumbhavurutty-waterfalls', 'kunchikal-falls', 'kundadri',
    'kundala-dam-lake', 'kuruva-island', 'kuttanad-backwaters', 'lakkam-waterfalls', 'lakshmipuram-palace',
    'lalbagh-botanical-garden-bangalore', 'lalitha-mahal', 'lingambudhi-lake', 'linganamakki-dam',
    'lockhart-tea-museum', 'madaksira-hill-fort', 'madikeri-fort', 'madiwala-lake',
    'malabar-wildlife-sanctuary', 'malai-mahadeshwara-wildlife-sanctuary', 'malampuzha-dam', 'malankara-dam',
    'malik-dinar-mosque', 'mallalli-falls', 'malpe-beach', 'mammiyoor-temple', 'mananchira',
    'mandalpatti-viewpoint', 'mangaladevi-temple', 'mangalam-dam', 'mangalavanam-bird-sanctuary',
    'mango-meadows', 'manjarabad-fort', 'manjusha-museum', 'marari-beach', 'marine-drive-kochi',
    'marmala-waterfall', 'masjid-i-ala', 'masjid-zeenath-baksh', 'mathikettan-shola-national-park',
    'mattancherry-palace', 'mattupetty-dam', 'meenkunnu-beach', 'meenmutty-falls', 'meenuliyan-para',
    'meesapulimala', 'mekedaatu', 'mishkal-mosque', 'moozhiyar-dam', 'muchundi-mosque',
    'mukurthi-national-park', 'mullaperiyar-dam', 'mullayanagiri', 'museum-of-art-photography',
    'muthyalamaduvu', 'muzhappilangad-beach', 'mysore-palace', 'mysore-sand-sculpture-museum', 'mysore-zoo',
    'mysuru-rail-museum', 'nagarhole-national-park', 'nageshvara-temple', 'nalknad-palace',
    'namdroling-monastery-golden-temple', 'nandi-hills', 'napier-museum',
    'national-gallery-of-modern-art-bengaluru', 'national-military-memorial', 'nelapattu-bird-sanctuary',
    'nelliyampathy', 'new-amarambalam-reserved-forest', 'neyyar-dam', 'nisargadhama',
    'our-lady-of-dolours-basilica', 'our-lady-of-lourdes-metropolitan-cathedral', 'ousteri-lake',
    'padmanabhaswamy-temple', 'paithalmala', 'palakkad-fort', 'palaruvi-falls', 'palayam-juma-masjid',
    'pallipuram-fort', 'palm-leaf-manuscript-museum-thiruvananthapuram', 'pamba-dam',
    'pampadum-shola-national-park', 'panambur-beach', 'panchakuta-basadi-kambadahalli', 'parambikulam-dam',
    'parambikulam-tiger-reserve', 'parassinikadavu-muthappan-temple', 'parassinikkadavu-snake-park',
    'paravur-kayal', 'payana-museum', 'pazhassi-dam', 'pazhassi-raja-archaeological-museum', 'peechi-dam',
    'peechi-vazhani-wildlife-sanctuary', 'peppara-dam', 'peppara-wildlife-sanctuary', 'peringalkuthu-dam',
    'periyakanal-waterfalls', 'periyar-national-park', 'perumbankuthu-waterfalls', 'perunthenaruvi-falls',
    'peruvannamuzhi-dam', 'phantom-rock', 'pondicherry-museum', 'ponmudi', 'ponmudi-dam', 'pookode-lake',
    'poomala-dam', 'poovar', 'pothamedu-viewpoint', 'pothundi-dam', 'promenade-beach', 'pulicat-lake',
    'pushpagiri', 'pushpagiri-wildlife-sanctuary', 'puthenthope-beach', 'raja-s-seat', 'ramakkalmedu',
    'ranganthittu-bird-sanctuary', 'ranipuram', 'ratnagiri-fort',
    'regional-museum-of-natural-history-mysore', 'saavira-kambada-basadi', 'sabarimala-temple-complex',
    'sankey-tank', 'santa-cruz-basilica', 'sardar-vallabhbhai-patel-police-museum', 'sasthamcotta-lake',
    'savandurga', 'sengulam-dam', 'shakthan-thampuran-palace', 'shankumugham-beach',
    'shendurney-wildlife-sanctuary', 'shivagange', 'shivanasamudra-falls', 'sholayar-dam',
    'silent-valley-national-park', 'siruvani-dam', 'skandagiri', 'soochipara-falls',
    'sreevallabha-temple-thiruvalla', 'sri-aurobindo-ashram', 'sri-moolam-thirunal-palace',
    'sri-ranganathaswamy-temple-srirangapatna', 'sri-venkateswara-national-park', 'srikalahasti-temple',
    'srikanteshwara-temple-nanjangud', 'srimanthi-bhai-memorial-government-museum',
    'st-andrew-s-basilica-arthunkal', 'st-angelo-fort', 'st-francis-church',
    'st-francis-xavier-s-cathedral-bengaluru', 'st-george-s-catholic-forane-church', 'st-lawrence-shrine',
    'st-mary-queen-of-peace-basilica', 'st-mary-s-basilica-bangalore',
    'st-mary-s-cathedral-pattom-trivandrum', 'st-mary-s-islands',
    'st-mary-s-syro-malabar-catholic-cathedral-basilica', 'st-philomena-s-cathedral',
    'st-thomas-cathedral-pala', 'st-thomas-fort', 'sultan-battery-mangaluru',
    'swami-vivekananda-planetarium', 'tadiandamol', 'talakadu', 'talakaveri-wildlife-sanctuary',
    'talakona-waterfalls', 'teak-museum', 'tellicherry-fort', 'thanneermukkom-bund',
    'thattekad-bird-sanctuary', 'thazhathangady-juma-masjid', 'thekkady', 'thenmala-dam', 'thevally-palace',
    'thippagondanahalli-reservoir', 'thiruvambadi-sri-krishna-temple', 'thiruvananthapuram-zoo',
    'thiruvanchikulam-mahadeva-temple', 'thoovanam-waterfalls', 'thottada-beach', 'thrissur-zoo',
    'thusharagiri-falls', 'tipu-sultan-s-summer-palace', 'tirumala-venkateswara-temple',
    'tirunallar-saniswaran-temple', 'tirunavaya-temple', 'top-station',
    'tropical-botanical-garden-and-research-institute', 'ubbalamadugu-falls', 'ulsoor-lake',
    'vadakkunnathan-temple-thrissur', 'vagamon', 'vaikom-temple', 'valanjanganam-falls', 'valara-waterfalls',
    'valiya-koonambaikulam-temple', 'vallarpadam-church', 'varkala-beach', 'vazhachal-falls', 'vazhani-dam',
    'vazhappally-maha-siva-temple', 'veerabhadra-temple', 'vellayani-lake', 'vembanad', 'vindhyagiri-hill',
    'visvesvaraya-industrial-and-technological-museum', 'vizhinjam-lighthouse', 'wayanad-heritage-museum',
    'wayanad-wildlife-sanctuary'
  );

do $$
begin
  if (select count(*) from gone) <> 378 then
    raise exception 'Expected 378 places, found %. Nothing was deleted.', (select count(*) from gone);
  end if;
end $$;

delete from public.road_distances where slug in (select slug from gone);
delete from public.community_posts where subject_slug in (select slug from gone);
delete from public.user_reviews where place_name in (select name from gone)
  and place_name not in (select name from public.places_around where state = 'Tamil Nadu');
delete from public.places_around where slug in (select slug from gone);

commit;
