import { CANONICAL_PLACES, ExplorerPlace } from "@/lib/data/canonical-places";

import { PHOTOS } from "@/lib/data/place-guides/photos";

export type CategoryId =
  | "waterfalls"
  | "temples"
  | "food"
  | "hills"
  | "photography"
  | "camping"
  | "offroad"
  | "beaches"
  | "sunrise"
  | "sunset"
  | "hidden"
  | "spiritual"
  | "treks";

export const categories: {
  id: CategoryId;
  label: string;
  image: string;
  blurb: string;
}[] = [
  { id: "spiritual", label: "Arupadai Veedu", image: PHOTOS["Palani_Murugan_Hill_Temple.jpg"]!.url, blurb: "Six sacred abodes of Lord Murugan" },
  { id: "waterfalls", label: "Waterfalls", image: "", blurb: "Monsoon-fed cascades deep in the Ghats" },
  { id: "temples", label: "Temples", image: "", blurb: "Thousand-year gopurams and quiet shrines" },
  { id: "hills", label: "Hill Stations", image: "", blurb: "Cloud forests, tea slopes, cold mornings" },
  { id: "food", label: "Food Trails", image: "", blurb: "Banana-leaf feasts and roadside legends" },
  { id: "beaches", label: "Coastal Explorer", image: "", blurb: "Empty shores along the Coromandel" },
  { id: "offroad", label: "Scenic & Off-road", image: "", blurb: "Hairpins, ghat roads, forest tracks" },
  { id: "camping", label: "Camping", image: "", blurb: "Above the cloud line, under the stars" },
  { id: "photography", label: "Photography", image: "", blurb: "Golden hour vantage points" },
];

export type Place = {
  slug: string;
  name: string;
  district: string;
  category: CategoryId;
  image: string;
  tagline: string;
  story: string;
  difficulty: "Easy" | "Moderate" | "Hard" | string;
  bestSeason: string;
  roadCondition: string;
  parking: string;
  entryFee: string;
  timings: string;
  safety: string;
  weather: string;
  tips: string[];
  nearbyFood: string[];
  nearbyFuel: string[];
  x: number;
  y: number;
  trailOrder?: number;
  coords: [number, number];
  latitude: number;
  longitude: number;
  /** Missing means Tamil Nadu. */
  state?: string | undefined;
  /** What it is, for getKindLabel. Falls back to `category`. */
  kind?: string | undefined;
  factsSourceUrl?: string | undefined;
  /** Set by hand when someone checked the facts. Never guessed. */
  factsCheckedAt?: string | undefined;
  nameTa?: string | undefined;
  descriptionTa?: string | undefined;
  bestSeasonTa?: string | undefined;
  howToReach?: string | undefined;
  howToReachTa?: string | undefined;
  photoCredit?: { author: string; license: string; source: string } | undefined;
};

// Map CANONICAL_PLACES into legacy Place[] format
// Blank facts (timings, fee, parking...) mean nobody has verified them. Screens must hide them.
export const places: Place[] = CANONICAL_PLACES.map((p, idx) => {
  const cat = p.primaryCategory === "temples" ? "spiritual" : (p.primaryCategory as CategoryId);
  return {
    slug: p.slug,
    name: p.name,
    district: p.district,
    category: cat,
    kind: p.primaryCategory,
    image: p.image,
    tagline: p.tagline,
    story: p.description,
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: p.highlights || [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 50,
    y: 50,
    trailOrder: idx + 1,
    coords: [p.latitude, p.longitude],
    latitude: p.latitude,
    longitude: p.longitude,
    state: p.state,
  };
});

import { getKodaiPoiBySlug } from "@/lib/data/kodaikanal-pois";

export function getPlace(slug: string): Place | undefined {
  if (!slug) return undefined;
  const q = slug.toLowerCase().trim();
  const normalizedSlug = q.replace(/[^a-z0-9]+/g, "-");

  // 1. Direct match in legacy places array
  const foundInPlaces = places.find(
    (p) =>
      p.slug.toLowerCase() === q ||
      p.slug.toLowerCase() === normalizedSlug ||
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === normalizedSlug
  );
  if (foundInPlaces) return foundInPlaces;

  // 2. Direct match in Arupadai Veedu temples
  const foundArupadai = DEFAULT_ARUPADAI_VEEDU_TEMPLES.find(
    (p) =>
      p.slug.toLowerCase() === q ||
      p.slug.toLowerCase() === normalizedSlug ||
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === normalizedSlug
  );
  if (foundArupadai) return foundArupadai;

  // 2b. Direct match in Pancha Bhoota Sthalams
  const foundPanchaBhoota = DEFAULT_PANCHA_BHOOTA_TEMPLES.find(
    (p) =>
      p.slug.toLowerCase() === q ||
      p.slug.toLowerCase() === normalizedSlug ||
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === normalizedSlug
  );
  if (foundPanchaBhoota) return foundPanchaBhoota;

  // 3. Direct match in Kodai POIs
  const kodaiPoi = getKodaiPoiBySlug(q);
  if (kodaiPoi) {
    return {
      slug: kodaiPoi.slug,
      name: kodaiPoi.name,
      district: "Dindigul",
      category: "hills",
      image: kodaiPoi.images[0] || "",
      tagline: kodaiPoi.shortDescription,
      story: kodaiPoi.description,
      difficulty: kodaiPoi.accessibility === "Trek Access Only" ? "Hard" : kodaiPoi.accessibility === "Steep Walk Required" ? "Moderate" : "Easy",
      bestSeason: "",
      roadCondition: "",
      parking: "",
      entryFee: "",
      timings: "",
      safety: "",
      weather: "",
      tips: [],
      nearbyFood: [],
      nearbyFuel: [],
      x: 35,
      y: 70,
      trailOrder: 1,
      coords: [kodaiPoi.latitude, kodaiPoi.longitude],
      latitude: kodaiPoi.latitude,
      longitude: kodaiPoi.longitude,
    };
  }

  // 4. Match against CANONICAL_PLACES (Includes all 146 places, 19 beaches, hill stations, waterfalls, etc.)
  const canonical = CANONICAL_PLACES.find(
    (p) =>
      p.slug.toLowerCase() === q ||
      p.slug.toLowerCase() === normalizedSlug ||
      p.id.toLowerCase() === q ||
      p.name.toLowerCase() === q ||
      p.canonicalName.toLowerCase() === q ||
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === normalizedSlug ||
      (p.aliases && p.aliases.some((a) => a.toLowerCase() === q || a.toLowerCase().replace(/[^a-z0-9]+/g, "-") === normalizedSlug))
  );

  if (canonical) {
    const cat = canonical.primaryCategory === "temples" ? "spiritual" : (canonical.primaryCategory as CategoryId);
    return {
      slug: canonical.slug,
      name: canonical.canonicalName || canonical.name,
      district: canonical.district,
      category: cat || "hills",
      kind: canonical.primaryCategory,
      image: canonical.image || "",
      tagline: canonical.tagline || "",
      story: canonical.description || "",
      difficulty: "Easy",
      bestSeason: "",
      roadCondition: "",
      parking: "",
      entryFee: "",
      timings: "",
      safety: "",
      weather: "",
      tips: canonical.highlights || [],
      nearbyFood: [],
      nearbyFuel: [],
      x: 50,
      y: 50,
      coords: [canonical.latitude, canonical.longitude],
      latitude: canonical.latitude,
      longitude: canonical.longitude,
      state: canonical.state,
    };
  }

  return undefined;
}

export const ARUPADAI_VEEDU_SLUGS = [
  "thiruttani-murugan-temple",
  "swamimalai-murugan-temple",
  "palani-murugan-temple",
  "pazhamudircholai-murugan-temple",
  "thirupparankundram-murugan-temple",
  "tiruchendur-murugan-temple",
];

export const DEFAULT_ARUPADAI_VEEDU_TEMPLES: Place[] = [
  {
    slug: "thiruttani-murugan-temple",
    name: "Thiruttani Murugan Temple",
    district: "Tiruvallur",
    category: "spiritual",
    image: PHOTOS["Thiruthani_Murugan_Temple"]!.url,
    tagline: "Fifth abode atop Tanigaimalai with 365 steps representing days of the year, where Lord Murugan found peace.",
    story: "Perched on a serene hill 84km from Chennai, Thiruttani represents peace and spiritual calm after the battle of Tiruchendur.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 75,
    y: 20,
    trailOrder: 1,
    coords: [13.1783, 79.6074],
    latitude: 13.1783,
    longitude: 79.6074,
  },
  {
    slug: "swamimalai-murugan-temple",
    name: "Swamimalai Murugan Temple",
    district: "Thanjavur",
    category: "spiritual",
    image: "https://upload.wikimedia.org/wikipedia/commons/2/21/Swamimalai_murugan_temple.jpg",
    tagline: "Fourth abode where Lord Murugan expounded the supreme Pranava Mantra (Om) to Lord Shiva.",
    story: "Built on an artificial hillock with 60 steps representing the 60 Tamil years, Swamimalai is renowned for its bronze icon casting heritage.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 65,
    y: 45,
    trailOrder: 2,
    coords: [10.9572, 79.3242],
    latitude: 10.9572,
    longitude: 79.3242,
  },
  {
    slug: "palani-murugan-temple",
    name: "Palani Murugan Temple",
    district: "Dindigul",
    category: "spiritual",
    image: PHOTOS["Palani_Murugan_Hill_Temple.jpg"]!.url,
    tagline: "Third abode atop Sivagiri hill where Lord Dhandayuthapani stands in ascetic wisdom with a staff.",
    story: "One of the most visited pilgrimage sites in India. Home to the legendary Navapashanam deity consecrated by Sage Bogar.",
    difficulty: "Moderate",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 42,
    y: 55,
    trailOrder: 3,
    coords: [10.4503, 77.5204],
    latitude: 10.4503,
    longitude: 77.5204,
  },
  {
    slug: "pazhamudircholai-murugan-temple",
    name: "Pazhamudircholai Murugan Temple",
    district: "Madurai",
    category: "spiritual",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Pazhamuthir_solai_Murugan_1.JPG/1280px-Pazhamuthir_solai_Murugan_1.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    tagline: "Sixth abode nestled in dense forest slopes near Solaimalai where Lord Murugan blessed Avvaiyar.",
    story: "Located amidst green forest hills near Alagar Kovil, 25km north of Madurai. Celebrated for the famous Avvaiyar jamun tree episode.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 50,
    y: 60,
    trailOrder: 4,
    coords: [10.0886, 78.2231],
    latitude: 10.0886,
    longitude: 78.2231,
  },
  {
    slug: "thirupparankundram-murugan-temple",
    name: "Thirupparankundram Murugan Temple",
    district: "Madurai",
    category: "spiritual",
    image: "https://upload.wikimedia.org/wikipedia/commons/0/0f/8th_century_Thirupparankundram_cave_temple%2C_Madurai_district%2C_Tamil_Nadu_India_-_1.jpg",
    tagline: "First abode where Lord Murugan married Goddess Deivayanai in rock-cut cave architecture.",
    story: "Located 8km from Madurai, this ancient cave temple carved out of a granite hill marks the divine wedding site of Lord Murugan and Deivayanai.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 48,
    y: 62,
    trailOrder: 5,
    coords: [9.8789, 78.0722],
    latitude: 9.8789,
    longitude: 78.0722,
  },
  {
    slug: "tiruchendur-murugan-temple",
    name: "Tiruchendur Murugan Temple",
    district: "Thoothukudi",
    category: "spiritual",
    image: PHOTOS["Thiruchendur11"]!.url,
    tagline: "Second abode situated right on the Gulf of Mannar sea shore where Lord Murugan vanquished Surapadman.",
    story: "The only Arupadai Veedu shrine located along the ocean coast. A grand 137ft nine-tier Rajagopuram stands proudly facing the Bay of Bengal.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 52,
    y: 82,
    trailOrder: 6,
    coords: [8.4962, 78.1289],
    latitude: 8.4962,
    longitude: 78.1289,
  }
];

export const arupadaiVeeduTemples: Place[] = DEFAULT_ARUPADAI_VEEDU_TEMPLES;

export const PANCHA_BHOOTA_SLUGS = [
  "ekambareswarar-temple",
  "jambukeswarar-temple",
  "arunachaleswarar-temple",
  "srikalahasteeswara-temple",
  "chidambaram-nataraja-temple",
];

export const DEFAULT_PANCHA_BHOOTA_TEMPLES: (Place & { element: string; elementTamil: string; elementSymbol: string })[] = [
  {
    slug: "ekambareswarar-temple",
    name: "Ekambareswarar Temple",
    district: "Kancheepuram",
    category: "spiritual",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Ekambareswarar5.jpg/1280px-Ekambareswarar5.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    tagline: "Earth (Prithvi) Stalam with 3,500-Year Sacred Mango Tree & Sand Lingam",
    story: "One of the five sacred Pancha Bhoota Sthalams representing the Earth element (Prithvi). Revered for the Prithvi Lingam sculpted from sand by Goddess Parvati beneath a sacred mango tree. Features an imposing 59-meter tall 11-tier Southern Rajagopuram built by King Krishnadevaraya in 1509 CE.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 74,
    y: 22,
    trailOrder: 1,
    coords: [12.8475, 79.6997],
    latitude: 12.8475,
    longitude: 79.6997,
    element: "Earth (Prithvi)",
    elementTamil: "நிலம் (பிருத்வி)",
    elementSymbol: "🌍",
  },
  {
    slug: "jambukeswarar-temple",
    name: "Jambukeswarar Temple",
    district: "Tiruchirappalli",
    category: "spiritual",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Tiruvanaikaval5.jpg/1280px-Tiruvanaikaval5.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    tagline: "Water (Appu) Stalam with Perennial Underground Spring in Sanctum",
    story: "Revered Pancha Bhoota Sthalam representing the Water element (Appu), situated in Thiruvanaikaval between Cauvery and Kollidam rivers. An underground perennial natural spring flows continuously beneath the Shiva Lingam in the inner sanctum, keeping it submerged in holy water throughout the year. Built by Early Chola King Kochengannan over 1,800 years ago.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 58,
    y: 52,
    trailOrder: 2,
    coords: [10.8534, 78.7054],
    latitude: 10.8534,
    longitude: 78.7054,
    element: "Water (Appu)",
    elementTamil: "நீர் (அப்பு)",
    elementSymbol: "💧",
  },
  {
    slug: "arunachaleswarar-temple",
    name: "Arunachaleswarar Temple",
    district: "Tiruvannamalai",
    category: "spiritual",
    image: "https://upload.wikimedia.org/wikipedia/commons/2/26/Arunachalam_temple_from_a_nearby_hill.jpg",
    tagline: "Fire (Agni) Stalam & 14km Arunachala Giri Pradakshina Hill Circuit",
    story: "The magnificent Agni Stalam of the Pancha Bhoota representing the Fire element, standing at the foot of sacred Arunachala Hill. Encompassing 25 acres with four imposing Rajagopurams, including the 217-foot Eastern tower. Famous for the 14-km barefoot Giri Pradakshina circumambulation and the grand Karthigai Deepam festival where a mammoth sacred flame is lit atop Arunachala peak.",
    difficulty: "Easy (Giri Pradakshina Moderate)",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 68,
    y: 35,
    trailOrder: 3,
    coords: [12.2319, 79.0677],
    latitude: 12.2319,
    longitude: 79.0677,
    element: "Fire (Agni)",
    elementTamil: "நெருப்பு (தேயு)",
    elementSymbol: "🔥",
  },
  {
    slug: "srikalahasteeswara-temple",
    name: "Srikalahasteeswara Temple",
    district: "Tirupati",
    category: "spiritual",
    image: "https://upload.wikimedia.org/wikipedia/commons/9/98/Sri_Kala_Hasti.jpg",
    tagline: "Air (Vayu) Stalam with Flickering Sanctum Lamp & Rahu-Ketu Kshetram",
    story: "The ancient Vayu Stalam of the Pancha Bhoota representing the Air element, situated on the banks of the Swarnamukhi River bordering northern Tamil Nadu. Inside the airtight inner sanctum devoid of any wind, the lamp flame continuously flickers, confirming the living presence of the Air Lingam. Renowned worldwide for Rahu-Ketu Sarpa Dosha Nivarana pujas and rich Chola/Vijayanagara stone sculpture.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 75,
    y: 12,
    trailOrder: 4,
    coords: [13.7498, 79.6984],
    latitude: 13.7498,
    longitude: 79.6984,
    element: "Air (Vayu)",
    elementTamil: "காற்று (வாயு)",
    elementSymbol: "💨",
  },
  {
    slug: "chidambaram-nataraja-temple",
    name: "Thillai Nataraja Temple",
    district: "Cuddalore",
    category: "spiritual",
    image: "https://upload.wikimedia.org/wikipedia/commons/4/44/Le_temple_de_Shiva_Nataraja_%28Chidambaram%2C_Inde%29_%2814037020332%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled",
    tagline: "Space (Akasha) Stalam with Gold-Tiled Chit Sabha & Chidambara Rahasyam",
    story: "The supreme Akasha Stalam representing the Space (Ether) element where Lord Shiva is worshipped as Nataraja performing the cosmic dance of creation and dissolution (Ananda Tandava). Famous for the 'Chidambara Rahasyam' (secret of formless divine space behind golden bilva leaves), the 21,600 gold tiles on the sanctum roof representing human breaths, and the 108 classical Bharatanatyam dance postures carved in stone.",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 72,
    y: 42,
    trailOrder: 5,
    coords: [11.3992, 79.6934],
    latitude: 11.3992,
    longitude: 79.6934,
    element: "Space (Akasha)",
    elementTamil: "ஆகாயம் (ஆகாய ஸ்தலம்)",
    elementSymbol: "🌌",
  },
];

export const panchaBhootaTemples: Place[] = DEFAULT_PANCHA_BHOOTA_TEMPLES;


