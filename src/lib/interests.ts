/** The kinds of place a visitor can browse by: /places?interest=<key>. `cats` are places_<district>.category values. */
export const INTERESTS = [
  { key: "temples", en: "Worship", ta: "வழிபாட்டுத் தலங்கள்", cats: ["temple", "church", "mosque"] },
  {
    key: "heritage",
    en: "Heritage and forts",
    ta: "பாரம்பரியம், கோட்டைகள்",
    cats: ["heritage", "fort", "museum", "cave"],
  },
  { key: "hills", en: "Hills and views", ta: "மலைகள், காட்சிமுனைகள்", cats: ["hill", "viewpoint"] },
  { key: "falls", en: "Waterfalls", ta: "அருவிகள்", cats: ["falls"] },
  { key: "beaches", en: "Beaches", ta: "கடற்கரைகள்", cats: ["beach"] },
  {
    key: "nature",
    en: "Forests and lakes",
    ta: "காடுகள், ஏரிகள்",
    cats: ["wildlife", "lake", "park"],
  },
  { key: "food", en: "Food and markets", ta: "உணவு, சந்தைகள்", cats: ["market"] },
] as const;

export type InterestKey = (typeof INTERESTS)[number]["key"];

export const findInterest = (key?: string) => INTERESTS.find((i) => i.key === key);

/** Category ids the old /explore pages and links used. */
const OLD_CATEGORIES: Record<string, InterestKey> = {
  temple: "temples",
  worship: "temples",
  churches: "temples",
  mosques: "temples",
  "heritage-temples": "temples",
  hill: "hills",
  "hill-escapes": "hills",
  trekking: "hills",
  viewpoint: "hills",
  viewpoints: "hills",
  waterfall: "falls",
  waterfalls: "falls",
  coastal: "beaches",
  beach: "beaches",
  culinary: "food",
  lake: "nature",
  lakes: "nature",
  wildlife: "nature",
};

/** Where an old /explore?category= or /explore/<category> address lives now. */
export function exploreTarget(category = "") {
  const c = category.trim().toLowerCase();
  if (c === "arupadai") return { to: "/trails/arupadai-veedu" } as const;
  if (c === "pancha-bhoota" || c === "panchabhoota")
    return { to: "/trails/pancha-bhoota" } as const;
  const interest = findInterest(c)?.key ?? OLD_CATEGORIES[c];
  return { to: "/places", search: interest ? { interest } : {} } as const;
}
