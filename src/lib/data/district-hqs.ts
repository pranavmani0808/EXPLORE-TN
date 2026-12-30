/** Tiny 38-district lookup for routes/headers so pages do not pull the full 114 KB districts catalog. */
export interface DistrictMeta {
  slug: string;
  name: string;
  hq: string;
}

export const DISTRICT_META: readonly DistrictMeta[] = [
  { slug: "ariyalur", name: "Ariyalur District", hq: "Ariyalur" },
  { slug: "chengalpattu", name: "Chengalpattu District", hq: "Chengalpattu" },
  { slug: "chennai", name: "Chennai District", hq: "Chennai" },
  { slug: "coimbatore", name: "Coimbatore District", hq: "Coimbatore" },
  { slug: "cuddalore", name: "Cuddalore District", hq: "Cuddalore" },
  { slug: "dharmapuri", name: "Dharmapuri District", hq: "Dharmapuri" },
  { slug: "erode", name: "Erode District", hq: "Erode" },
  { slug: "kancheepuram", name: "Kancheepuram District", hq: "Kancheepuram" },
  { slug: "ramanathapuram", name: "Ramanathapuram & Rameswaram District", hq: "Ramanathapuram" },
  { slug: "salem", name: "Salem District", hq: "Salem" },
  { slug: "tenkasi", name: "Tenkasi District", hq: "Tenkasi" },
  { slug: "tiruchirappalli", name: "Tiruchirappalli District", hq: "Tiruchirappalli" },
  { slug: "tirunelveli", name: "Tirunelveli District", hq: "Tirunelveli" },
  { slug: "tiruvannamalai", name: "Tiruvannamalai District", hq: "Tiruvannamalai" },
  { slug: "madurai", name: "Madurai District", hq: "Madurai" },
  { slug: "dindigul", name: "Dindigul District (Kodaikanal)", hq: "Dindigul" },
  { slug: "the-nilgiris", name: "The Nilgiris District (Ooty)", hq: "Ooty" },
  { slug: "theni", name: "Theni District", hq: "Theni" },
  { slug: "kanniyakumari", name: "Kanniyakumari District", hq: "Nagercoil" },
  { slug: "thanjavur", name: "Thanjavur District", hq: "Thanjavur" },
  { slug: "sivaganga", name: "Sivaganga District (Chettinad)", hq: "Sivaganga" },
  { slug: "thoothukudi", name: "Thoothukudi District", hq: "Thoothukudi" },
  { slug: "viluppuram", name: "Viluppuram District (Gingee & Auroville)", hq: "Viluppuram" },
  { slug: "vellore", name: "Vellore District", hq: "Vellore" },
  { slug: "kallakurichi", name: "Kallakurichi District", hq: "Kallakurichi" },
  { slug: "karur", name: "Karur District", hq: "Karur" },
  { slug: "krishnagiri", name: "Krishnagiri District", hq: "Krishnagiri" },
  { slug: "mayiladuthurai", name: "Mayiladuthurai District", hq: "Mayiladuthurai" },
  { slug: "nagapattinam", name: "Nagapattinam District", hq: "Nagapattinam" },
  { slug: "namakkal", name: "Namakkal District", hq: "Namakkal" },
  { slug: "perambalur", name: "Perambalur District", hq: "Perambalur" },
  { slug: "pudukkottai", name: "Pudukkottai District", hq: "Pudukkottai" },
  { slug: "ranipet", name: "Ranipet District", hq: "Ranipet" },
  { slug: "tirupathur", name: "Tirupathur District (Yelagiri)", hq: "Tirupattur" },
  { slug: "tiruppur", name: "Tiruppur District", hq: "Tiruppur" },
  { slug: "tiruvallur", name: "Tiruvallur District", hq: "Tiruvallur" },
  { slug: "tiruvarur", name: "Tiruvarur District", hq: "Thiruvarur" },
  { slug: "virudhunagar", name: "Virudhunagar District", hq: "Virudhunagar" },
];

export const DISTRICT_HQS: readonly string[] = DISTRICT_META.map((d) => d.hq);

const ALIAS_TO_SLUG: Record<string, string> = {
  ooty: "the-nilgiris",
  coonoor: "the-nilgiris",
  nilgiris: "the-nilgiris",
  "the nilgiris": "the-nilgiris",
  kodai: "dindigul",
  kodaikanal: "dindigul",
  rameswaram: "ramanathapuram",
  courtallam: "tenkasi",
  tanjore: "thanjavur",
  trichy: "tiruchirappalli",
  kanchi: "kancheepuram",
  kanchipuram: "kancheepuram",
  kanyakumari: "kanniyakumari",
  karaikudi: "sivaganga",
  sivagangai: "sivaganga",
  yelagiri: "tirupathur",
  tirupattur: "tirupathur",
  tuticorin: "thoothukudi",
  gingee: "viluppuram",
  auroville: "viluppuram",
  villupuram: "viluppuram",
};

const BY_SLUG = new Map(DISTRICT_META.map((d) => [d.slug, d]));

export const shortDistrictName = (name: string) => name.replace(/ (District|&).*$/, "");

export function findDistrictMeta(slug: string): DistrictMeta | undefined {
  const normalized = slug.toLowerCase().trim();
  const canonical = ALIAS_TO_SLUG[normalized] ?? normalized;
  return BY_SLUG.get(canonical);
}
