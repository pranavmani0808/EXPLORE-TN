/**
 * The table places_around stores no district. These are its Tamil Nadu rows by district, from each
 * pin and the district boundaries (OpenStreetMap), checked against the address.
 */
const BY_DISTRICT: Record<string, string> = {
  chengalpattu:
    "arignar-anna-zoological-park atcheeswarar-temple cave-temples-of-mahabalipuram draupadi-ratha ganesha-ratha kolavai-lake mahishasuramardini-mandapa pancha-rathas tiger-cave varaha-cave-temple",
  chennai:
    "armenian-church-chennai birla-planetarium chennai-rail-museum fort-st-george government-museum-chennai guindy-national-park iskcon-temple-chennai madhavaram-botanical-garden marundeeswarar-temple natesan-park national-art-gallery-chennai panagal-park parthasarathy-temple porur-lake san-thome-basilica semmozhi-poonga st-george-s-cathedral st-mary-s-church-chennai st-thomas-mount tamil-nadu-police-museum tholkappia-poonga thousand-lights-mosque triplicane-big-mosque vivekanandar-illam",
  coimbatore:
    "athar-jamad-masjid gass-forest-museum gedee-car-museum grass-hills-national-park masani-amman-temple monkey-falls solaiyar-dam walayar-dam",
  cuddalore:
    "fort-st-david pataleeswarar-temple silver-beach veeranam-lake",
  dindigul:
    "begumpur-mosque-dindigul dindigul-fort perumal-peak thalaiyar-falls",
  erode:
    "kodiveri-dam kodumudi-magudeswarar-temple rangaswamy-peak-and-pillar sathyamangalam-tiger-reserve vellode-birds-sanctuary",
  kancheepuram:
    "ashtabujakaram kailasanathar-temple-kanchipuram kumarakottam-temple ulagalantha-perumal-temple-kanchipuram varadharaja-perumal-temple",
  kanniyakumari:
    "adikesava-perumal-temple chitharal-jain-monuments padmanabhapuram-palace pechiparai-reservoir perunchani-dam thirparappu-waterfalls thirunadhikkara-cave-temple udayagiri-fort vattakottai-fort vattaparai-falls",
  krishnagiri:
    "cauvery-north-wildlife-sanctuary kenilworth-fort",
  madurai:
    "gandhi-memorial-museum kazimar-big-mosque kutladampatti-falls samanar-hills tamukkam-palace thirumalai-nayakkar-mahal",
  mayiladuthurai:
    "fort-dansborg tharangambadi-maritime-museum",
  nagapattinam:
    "fort-vijf-sinnen nagore-dargah point-calimere-wildlife-and-bird-sanctuary",
  pudukkottai:
    "kunnandarkoil-cave-temple pallikonda-perumal-temple-malayadippatti thirumayam-fort vijayalaya-cholesvaram",
  ramanathapuram:
    "gulf-of-mannar-marine-national-park jumma-masjid-of-kilakarai",
  salem:
    "attur-fort government-museum-salem kiliyur-falls kurumbapatti-zoological-park mettur-dam sankagiri-fort stanley-reservoir",
  sivaganga:
    "karpaka-vinayakar-temple keeladi-excavation-site",
  tenkasi:
    "karuppanadhi-dam",
  thanjavur:
    "airavatesvara-temple kallanai-dam muhyuddin-andavar-mosque saraswathi-mahal-library sivaganga-fort sri-appakkudathaan-perumal-temple swamimalai-murugan-temple thanjavur-maratha-palace tiruvidaimarudur-conservation-reserve",
  "the-nilgiris":
    "catherine-falls frog-hill-view-point katary-falls kodanad-view-point lamb-s-rock marlimund-lake mudumalai-national-park",
  theni:
    "manjalar-dam shanmuganathi-dam vaigai-dam",
  thoothukudi:
    "vallanadu-wildlife-sanctuary",
  tiruchirappalli:
    "anna-science-centre government-museum-tiruchirappalli tiruchirappalli-fort tiruchirappalli-rock-fort tropical-butterfly-conservatory-trichy",
  tirunelveli:
    "agastya-mala kalakkad-mundanthurai-tiger-reserve manimuthar-dam papanasam-dam servalar-dam",
  tirupathur:
    "jawadu-hills",
  tiruppur:
    "amaravathi-dam anaimalai-tiger-reserve thirumoorthy-dam",
  tiruvallur:
    "fort-geldria puzhal-lake sholavaram-lake subramaniya-swamy-temple-tiruttani",
  tiruvannamalai:
    "sathanur-dam",
  tiruvarur:
    "vaduvoor-bird-sanctuary",
  vellore:
    "lakshmi-narayani-golden-temple",
  viluppuram:
    "auroville matrimandir national-fossil-wood-park-tiruvakkarai thalagireeshwarar-temple",
  virudhunagar:
    "grizzled-squirrel-wildlife-sanctuary",
};

export const AROUND_DISTRICT: Record<string, string> = Object.fromEntries(
  Object.entries(BY_DISTRICT).flatMap(([district, slugs]) => slugs.split(" ").map((s) => [s, district])),
);
