import type { Tile } from "./place-tiles";

/** /category/<slug>: the kinds of place, each grouped by region. `cats` are the database's categories. */
export interface CategoryPage {
  slug: string;
  title: string;
  intro: string;
  cats: readonly string[];
  regions: Region[];
}

type Region = [name: string, districts: string[]];

// Every list runs from north to south. A district is in one region of a list only.
const GENERAL: Region[] = [
  ["Chennai and around", ["tiruvallur", "chennai", "kancheepuram", "chengalpattu"]],
  [
    "Vellore, Tiruvannamalai and Hosur side",
    ["vellore", "ranipet", "krishnagiri", "tirupathur", "tiruvannamalai", "dharmapuri"],
  ],
  ["Viluppuram and Cuddalore", ["viluppuram", "kallakurichi", "cuddalore"]],
  ["Salem, Erode and Karur", ["salem", "namakkal", "erode", "karur"]],
  ["Nilgiris", ["the-nilgiris"]],
  ["Coimbatore and Tiruppur", ["coimbatore", "tiruppur"]],
  [
    "Tiruchirappalli and the Kaveri delta",
    [
      "perambalur",
      "ariyalur",
      "mayiladuthurai",
      "tiruchirappalli",
      "thanjavur",
      "tiruvarur",
      "nagapattinam",
      "pudukkottai",
    ],
  ],
  ["Kodaikanal and Theni", ["dindigul", "theni"]],
  ["Madurai and Chettinad", ["madurai", "sivaganga", "virudhunagar"]],
  ["Rameswaram and Thoothukudi", ["ramanathapuram", "thoothukudi"]],
  ["Tenkasi and Tirunelveli", ["tenkasi", "tirunelveli"]],
  ["Kanniyakumari", ["kanniyakumari"]],
];

const COAST: Region[] = [
  ["Chennai", ["tiruvallur", "chennai"]],
  ["ECR", ["kancheepuram", "chengalpattu", "viluppuram"]],
  [
    "Cuddalore and the delta coast",
    [
      "cuddalore",
      "mayiladuthurai",
      "nagapattinam",
      "tiruvarur",
      "thanjavur",
      "pudukkottai",
    ],
  ],
  ["South coast", ["ramanathapuram", "thoothukudi", "tirunelveli", "kanniyakumari"]],
];

const HILLS: Region[] = [
  ["Chennai", ["chennai"]],
  [
    "Eastern Ghats",
    [
      "vellore",
      "ranipet",
      "krishnagiri",
      "tirupathur",
      "tiruvannamalai",
      "dharmapuri",
      "kallakurichi",
      "salem",
      "erode",
      "namakkal",
      "perambalur",
      "tiruchirappalli",
    ],
  ],
  ["Nilgiris", ["the-nilgiris"]],
  [
    "Western Ghats south",
    [
      "coimbatore",
      "tiruppur",
      "dindigul",
      "theni",
      "virudhunagar",
      "tenkasi",
      "tirunelveli",
      "kanniyakumari",
    ],
  ],
  ["Madurai and Chettinad", ["madurai", "sivaganga"]],
];

export const CATEGORY_PAGES: CategoryPage[] = [
  {
    slug: "beaches",
    title: "Beaches",
    intro: "City beaches, quiet sands and fishing harbours along the Tamil Nadu coast.",
    cats: ["beach"],
    regions: COAST,
  },
  {
    slug: "hill-stations",
    title: "Hill stations",
    intro: "Hill towns, peaks and hill ranges. The hill stations with a full guide come first.",
    cats: ["hill"],
    regions: HILLS,
  },
  {
    slug: "waterfalls",
    title: "Waterfalls",
    intro: "Falls in the Western and Eastern Ghats.",
    cats: ["falls"],
    regions: GENERAL,
  },
  {
    slug: "worship",
    title: "Places of worship",
    intro: "Temples, churches and mosques across Tamil Nadu.",
    cats: ["temple", "church", "mosque"],
    regions: GENERAL,
  },
  {
    slug: "forts",
    title: "Forts",
    intro: "Hill forts, sea forts and city forts.",
    cats: ["fort"],
    regions: GENERAL,
  },
  {
    slug: "heritage",
    title: "Heritage",
    intro: "Palaces, memorials, rock-cut sites and old towns.",
    cats: ["heritage", "cave"],
    regions: GENERAL,
  },
  {
    slug: "museums",
    title: "Museums",
    intro: "Museums and galleries across the state.",
    cats: ["museum"],
    regions: GENERAL,
  },
  {
    slug: "viewpoints",
    title: "Viewpoints",
    intro: "Places to stop for the view.",
    cats: ["viewpoint"],
    regions: HILLS,
  },
  {
    slug: "lakes",
    title: "Lakes and dams",
    intro: "Lakes, dams and reservoirs.",
    cats: ["lake"],
    regions: GENERAL,
  },
  {
    slug: "wildlife",
    title: "Wildlife and forests",
    intro: "Bird sanctuaries, tiger reserves and forests.",
    cats: ["wildlife"],
    regions: GENERAL,
  },
  {
    slug: "parks",
    title: "Parks and gardens",
    intro: "Parks and botanical gardens.",
    cats: ["park"],
    regions: GENERAL,
  },
  {
    slug: "markets",
    title: "Markets and food",
    intro: "Markets, shopping streets and well-known places to eat.",
    cats: ["market"],
    regions: GENERAL,
  },
  {
    slug: "adventure",
    title: "Adventure",
    intro: "Paragliding, surfing, climbing and camping.",
    cats: ["adventure"],
    regions: GENERAL,
  },
];

/** Other words people and old links use. */
const ALIAS: Record<string, string> = {
  beach: "beaches",
  hill: "hill-stations",
  hills: "hill-stations",
  hillstations: "hill-stations",
  falls: "waterfalls",
  waterfall: "waterfalls",
  temples: "worship",
  temple: "worship",
  churches: "worship",
  mosques: "worship",
  fort: "forts",
  museum: "museums",
  viewpoint: "viewpoints",
  lake: "lakes",
  nature: "wildlife",
  food: "markets",
};

export function findCategoryPage(slug: string): CategoryPage | undefined {
  const s = slug.toLowerCase().trim();
  return CATEGORY_PAGES.find((c) => c.slug === (ALIAS[s] ?? s));
}

export interface RegionGroup {
  region: string;
  tiles: Tile[];
}

/** The page's places under their region, north to south. The neighbouring states come after Tamil Nadu. */
export function groupByRegion(page: CategoryPage, tiles: Tile[]): RegionGroup[] {
  const known = new Set(page.regions.flatMap(([, d]) => d));
  const groups = page.regions.map(([region, districts]) => ({
    region,
    tiles: tiles.filter((t) => districts.includes(t.district)),
  }));
  groups.push({
    region: "Elsewhere in Tamil Nadu",
    tiles: tiles.filter((t) => !t.state && !known.has(t.district)),
  });
  for (const state of ["Andhra Pradesh", "Karnataka", "Puducherry", "Kerala"])
    groups.push({ region: state, tiles: tiles.filter((t) => t.state === state) });
  return groups.filter((g) => g.tiles.length > 0);
}
