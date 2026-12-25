export const CATEGORY_LABEL_MAP: Record<string, string> = {
  all: "All",
  spiritual: "Spiritual",
  temples: "Temples & Shrines",
  "heritage-temples": "Heritage & Temples",
  "tourist-spots": "Tourist Spots",
  "tourist-places": "Tourist Places",
  waterfalls: "Waterfalls",
  falls: "Waterfalls",
  hills: "Hill Escapes",
  "hill-escapes": "Hill Escapes",
  mountains: "Mountains & Peaks",
  beaches: "Coastal & Beaches",
  coastal: "Coastal Journeys",
  food: "Culinary Trails",
  "food-spots": "Culinary Spots",
  culinary: "Culinary Trails",
  "thrift-streets": "Thrift Streets",
  offroad: "Off-road & Scenic",
  camping: "Camping & Outdoors",
  photography: "Photography",
  sunrise: "Sunrise Points",
  sunset: "Sunset Views",
  hidden: "Hidden Gems",
  treks: "Trekking Trails",
  trekking: "Forest & Wildlife",
  wildlife: "Forest & Wildlife",
  dams: "Dams & Reservoirs",
  rivers: "Rivers & Lakes",
  museums: "Museums & Culture",
  heritage: "Heritage Sites",
};

export const CATEGORY_LABEL_MAP_TA: Record<string, string> = {
  all: "அனைத்தும்",
  spiritual: "ஆன்மீகம்",
  temples: "கோவில்கள்",
  "heritage-temples": "பாரம்பரியம் & கோவில்கள்",
  "tourist-spots": "சுற்றுலா தலங்கள்",
  "tourist-places": "சுற்றுலா இடங்கள்",
  waterfalls: "நீர்வீழ்ச்சிகள்",
  falls: "நீர்வீழ்ச்சிகள்",
  hills: "மலை ஓய்விடங்கள்",
  "hill-escapes": "மலை ஓய்விடங்கள்",
  mountains: "மலைகள் & சிகரங்கள்",
  beaches: "கடற்கரைகள்",
  coastal: "கடற்கரை பயணங்கள்",
  food: "உணவுப் பாதைகள்",
  "food-spots": "உணவு மையங்கள்",
  culinary: "உணவுப் பாதைகள்",
  "thrift-streets": "சந்தை வீதிகள்",
  offroad: "இயற்கைப் பாதைகள்",
  camping: "முகாம் & வெளிப்புறம்",
  photography: "புகைப்படம்",
  sunrise: "சூரியோதய முனைகள்",
  sunset: "சூரிய அஸ்தமனக் காட்சிகள்",
  hidden: "மறைக்கப்பட்ட இடங்கள்",
  treks: "மலைப்பயணங்கள்",
  trekking: "காடு & வனவிலங்குகள்",
  wildlife: "காடு & வனவிலங்குகள்",
  dams: "அணைகள் & நீர்த்தேக்கங்கள்",
  rivers: "ஆறுகள் & ஏரிகள்",
  museums: "அருங்காட்சியகங்கள்",
  heritage: "பாரம்பரிய இடங்கள்",
};

/**
 * Returns a human-readable display label for a category or tag slug.
 * Supports English and Tamil fallback.
 */
export function getCategoryLabel(slug?: string, lang?: "en" | "ta"): string {
  if (!slug) return "";
  const key = slug.toLowerCase().trim();
  if (lang === "ta" && CATEGORY_LABEL_MAP_TA[key]) {
    return CATEGORY_LABEL_MAP_TA[key];
  }
  if (CATEGORY_LABEL_MAP[key]) {
    return CATEGORY_LABEL_MAP[key];
  }
  return slug
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/** One place of each kind: database categories and the site's own category ids. */
const KIND: Record<string, [en: string, ta: string]> = {
  temple: ["Temple", "கோவில்"],
  temples: ["Temple", "கோவில்"],
  spiritual: ["Temple", "கோவில்"],
  "heritage-temples": ["Temple", "கோவில்"],
  heritage: ["Historical place", "வரலாற்று இடம்"],
  church: ["Church", "தேவாலயம்"],
  mosque: ["Mosque", "பள்ளிவாசல்"],
  fort: ["Fort", "கோட்டை"],
  museum: ["Museum", "அருங்காட்சியகம்"],
  museums: ["Museum", "அருங்காட்சியகம்"],
  lake: ["Lake", "ஏரி"],
  rivers: ["River", "ஆறு"],
  dams: ["Dam", "அணை"],
  falls: ["Waterfall", "நீர்வீழ்ச்சி"],
  waterfalls: ["Waterfall", "நீர்வீழ்ச்சி"],
  hill: ["Hill", "மலை"],
  hills: ["Hill", "மலை"],
  "hill-escapes": ["Hill", "மலை"],
  mountains: ["Mountain", "மலை"],
  viewpoint: ["Viewpoint", "காட்சி முனை"],
  beach: ["Beach", "கடற்கரை"],
  beaches: ["Beach", "கடற்கரை"],
  coastal: ["Coast", "கடலோரம்"],
  wildlife: ["Wildlife", "வனவிலங்கு"],
  nature: ["Nature", "இயற்கை"],
  park: ["Park", "பூங்கா"],
  market: ["Market", "சந்தை"],
  shopping: ["Market", "சந்தை"],
  "thrift-streets": ["Market", "சந்தை"],
  food: ["Food", "உணவு"],
  "food-spots": ["Food", "உணவு"],
  cave: ["Cave", "குகை"],
  adventure: ["Adventure", "சாகசம்"],
  trekking: ["Trek", "மலையேற்றம்"],
  treks: ["Trek", "மலையேற்றம்"],
  offroad: ["Scenic road", "இயற்கைச் சாலை"],
};

/** What a single place is, in words: "Waterfall", never the raw "falls" or "waterfalls". */
export function getKindLabel(kind?: string | null, lang: "en" | "ta" = "en"): string {
  const hit = KIND[(kind ?? "").toLowerCase().trim()];
  if (hit) return hit[lang === "ta" ? 1 : 0];
  return lang === "ta" ? "இடம்" : "Place";
}
