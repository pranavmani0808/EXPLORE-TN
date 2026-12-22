/** Old /place slugs that named a town or district, and the place they really show. Kept as permanent redirects. */
const MOVED: Record<string, string> = {
  theni: "suruli-waterfalls",
  "suruli-falls": "suruli-waterfalls",
  thanjavur: "brihadisvara-temple",
  kodaikanal: "kodaikanal-lake",
  "meenakshi-temple": "meenakshi-amman-temple",
  "sowcarpet-wholesale-street-food-bazaar": "sowcarpet",
};

/** The current slug of a place. Database rows can still carry the old one. */
export const currentSlug = (slug: string) => MOVED[slug.toLowerCase().trim()] ?? slug;
