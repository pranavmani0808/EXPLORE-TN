/** Curated road trails kept independent of the full place and rail catalogs for fast initial loads. */
export interface TrailStop {
  slug: string;
  label?: string;
  name?: string;
}

export interface RoadTrail {
  kind: "road";
  slug: string;
  title: string;
  badge: string;
  description: string;
  coverImage?: string;
  stops: TrailStop[];
  /** Round trip from Chennai in road order, driving only. OSRM on OpenStreetMap roads, 23 Dec 2026 (Navagraha: 1 Jan 2027). */
  road?: { km: number; hours: number };
  order?: { title: string; text: string };
}

export const ROAD_TRAILS: RoadTrail[] = [
  {
    kind: "road",
    slug: "pancha-bhoota",
    road: { km: 933, hours: 13 },
    title: "Pancha Bhoota: five temples, five elements",
    badge: "Temple trail",
    description:
      "Five Shiva temples, each standing for one element: earth, water, fire, air and space. Four are in Tamil Nadu. Srikalahasti is across the border in Andhra Pradesh.",
    coverImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Ekambareswarar5.jpg/1280px-Ekambareswarar5.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    stops: [
      { slug: "ekambareswarar-temple", label: "🌍 Earth (Prithvi)", name: "Ekambareswarar Temple" },
      { slug: "jambukeswarar-temple", label: "💧 Water (Appu)", name: "Jambukeswarar Temple" },
      { slug: "arunachaleswarar-temple", label: "🔥 Fire (Agni)", name: "Arunachaleswarar Temple" },
      { slug: "srikalahasteeswara-temple", label: "💨 Air (Vayu)", name: "Srikalahasteeswara Temple" },
      { slug: "chidambaram-nataraja-temple", label: "🌌 Space (Akasha)", name: "Thillai Nataraja Temple" },
    ],
    order: {
      title: "Order of the elements",
      text: "The traditional order is earth, water, fire, air, space. Driving in that order means going back and forth.",
    },
  },
  {
    kind: "road",
    slug: "arupadai-veedu",
    road: { km: 1567, hours: 21 },
    title: "Arupadai Veedu: the six abodes of Murugan",
    badge: "Temple trail",
    description: "The six main temples of Lord Murugan, all in Tamil Nadu.",
    coverImage:
      "https://upload.wikimedia.org/wikipedia/commons/0/0f/8th_century_Thirupparankundram_cave_temple%2C_Madurai_district%2C_Tamil_Nadu_India_-_1.jpg",
    stops: [
      { slug: "thirupparankundram-murugan-temple", label: "Abode 1", name: "Thirupparankundram Murugan Temple" },
      { slug: "tiruchendur-murugan-temple", label: "Abode 2", name: "Tiruchendur Murugan Temple" },
      { slug: "palani-murugan-temple", label: "Abode 3", name: "Palani Murugan Temple" },
      { slug: "swamimalai-murugan-temple", label: "Abode 4", name: "Swamimalai Murugan Temple" },
      { slug: "thiruttani-murugan-temple", label: "Abode 5", name: "Thiruttani Murugan Temple" },
      { slug: "pazhamudircholai-murugan-temple", label: "Abode 6", name: "Pazhamudircholai Murugan Temple" },
    ],
    order: {
      title: "Order of the abodes",
      text: "The traditional order of the six abodes, from first to sixth.",
    },
  },
  {
    kind: "road",
    slug: "navagraha",
    road: { km: 769, hours: 11 },
    title: "Navagraha: nine temples, nine planets",
    badge: "Temple trail",
    description:
      "Nine temples around Kumbakonam and Mayiladuthurai, each linked to one of the nine planets. Eight are in Tamil Nadu. Thirunallar is across the border in Karaikal, Puducherry.",
    stops: [
      { slug: "suryanar-kovil", label: "Sun (Suriyan)", name: "Suryanar Kovil" },
      { slug: "kailasanthar-temple-thingalur", label: "Moon (Chandran)", name: "Kailasanathar Temple, Thingalur" },
      { slug: "vaitheeswaran-koil", label: "Mars (Sevvai)", name: "Vaitheeswaran Koil" },
      { slug: "swetharanyeswarar-temple", label: "Mercury (Budhan)", name: "Swetharanyeswarar Temple, Thiruvenkadu" },
      { slug: "apatsahayesvarar-temple-alangudi", label: "Jupiter (Guru)", name: "Apatsahayesvarar Temple, Alangudi" },
      { slug: "agniswarar-temple-kanjanur", label: "Venus (Sukran)", name: "Agniswarar Temple, Kanjanur" },
      { slug: "tirunallar-saniswaran-temple", label: "Saturn (Sani)", name: "Thirunallar Saniswaran Temple" },
      { slug: "rahu-stalam", label: "Rahu", name: "Naganathar Temple, Thirunageswaram" },
      { slug: "nagannathaswamy-temple-keezhaperumpallam", label: "Ketu", name: "Naganathar Temple, Keezhaperumpallam" },
    ],
    order: {
      title: "Order of the planets",
      text: "The list from Sun to Ketu. Driving in that order means going back and forth.",
    },
  },
  {
    kind: "road",
    slug: "kolli-hills-70-hairpins",
    road: { km: 727, hours: 11 },
    title: "Kolli Hills 70 Hairpins",
    badge: "Hill road",
    description:
      "The ghat road up to Kolli Hills in Namakkal district climbs through 70 hairpin bends. These hills are part of the Eastern Ghats.",
    coverImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/Kollimalai_milagu_Thottam.JPG/1280px-Kollimalai_milagu_Thottam.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    stops: [
      { slug: "kolli-hills", label: "70 hairpin bends", name: "Kolli Hills" },
      { slug: "agaya-gangai-falls", name: "Agaya Gangai Waterfalls" },
    ],
  },
  {
    kind: "road",
    slug: "valparai-40-hairpins",
    title: "Valparai 40 Hairpins",
    badge: "Hill road",
    description:
      "The road from Aliyar up to Valparai climbs through 40 hairpin bends. Valparai is a tea town in the Western Ghats, in Coimbatore district.",
    coverImage: "https://upload.wikimedia.org/wikipedia/commons/f/f5/Aliyar-Dam-TopView.jpg",
    stops: [
      { slug: "aliyar-dam", label: "Foot of the ghat road", name: "Aliyar Dam" },
      { slug: "monkey-falls", name: "Monkey Falls" },
      { slug: "valparai", label: "40 hairpin bends", name: "Valparai" },
      { slug: "sholayar-dam" },
    ],
  },
  {
    kind: "road",
    slug: "coromandel-coastal",
    road: { km: 1217, hours: 17 },
    title: "Coromandel coast drive",
    badge: "Coast road",
    description:
      "Down the Bay of Bengal coast from Chennai to the tip of Pamban Island, past beaches, mangroves and seaside shrines.",
    coverImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Chennai_-_bird%27s-eye_view.jpg/1280px-Chennai_-_bird%27s-eye_view.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    stops: [
      { slug: "marina-beach", name: "Marina Beach" },
      { slug: "mahabalipuram-shore-temple" },
      { slug: "pichavaram-mangrove-forest-boating" },
      { slug: "velankanni-basilica", name: "Velankanni Basilica" },
      { slug: "dhanushkodi", name: "Dhanushkodi" },
    ],
  },
];

/** Old trail addresses. The first one mixed two different hill roads. */
export const MOVED_TRAILS: Record<string, string> = {
  "western-ghats-70-hairpin": "kolli-hills-70-hairpins",
};

/** Trails that can be planned around temple hours. */
export const TEMPLE_TRAILS = ROAD_TRAILS.filter((t) => t.badge === "Temple trail");

/** The trails a place is a stop on, by any of its slugs. */
export const trailsWith = (slugs: string[]) =>
  ROAD_TRAILS.filter((t) => t.stops.some((s) => slugs.includes(s.slug)));

export const getRoadTrail = (slug: string) => ROAD_TRAILS.find((t) => t.slug === slug);
