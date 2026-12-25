/**
 * Rows that are whole towns or a whole road, not one place to visit. They keep their pages, but lists of
 * temples, beaches or forts leave them out.
 */
export const AREA_ROWS = new Set([
  "coimbatore",
  "dindigul",
  "ecr",
  "erode",
  "karur",
  "madurai",
  "nagercoil",
  "pollachi",
  "ramanathapuram",
  "salem",
  "sivakasi",
  "sriperumbudur",
  "tenkasi",
  "thanjavur",
  "thoothukudi",
  "tiruchirappalli",
  "tirunelveli",
  "vellore",
  "virudhunagar",
]);

/** Places whose pin is in another district than the table they are stored in. Confirmed 25 December 2026. */
export const DISTRICT_FIX: Record<string, string> = {
  "butt-road-jumma-masjid": "chennai",
  "ganga-jadadisvarar-temple": "ariyalur",
  "kondarangi-hills": "dindigul",
  "kumbakkarai-falls": "theni",
  "masilamaniswara-temple-thirumullaivoyal": "tiruvallur",
  "sri-navaladi-karuppannaswami-temple-mohanur": "namakkal",
  "sri-venkatesa-perumal-temple-melathiruppathi-mondipalayam": "tiruppur",
  "veerateeswarar-temple-thirukovilur": "kallakurichi",
};

/** The database files these under another kind of place, so they stood under the wrong heading. */
export const CATEGORY_FIX: Record<string, string> = {
  // Filed as temples in the database, so they showed under Places of worship. Checked 25 December 2026.
  "agaya-gangai-falls": "falls",
  "ayyanar-falls-rajapalayam-hills": "falls",
  dhimbam: "viewpoint",
  "kolli-hills": "hill",
  "mahabalipuram-beach": "beach",
  "palani-view": "viewpoint",
  pandrimalai: "hill",
  "pilavakkal-dam-foot-hills-falls": "lake",
  "poombarai-terraced-village": "hill",
  "toda-village-tribal-settlement": "heritage",
  "valli-chunai-falls": "falls",
  "besant-nagar-shopping": "market",
  coimbatore: "other",
  dindigul: "other",
  karur: "other",
  kotagiri: "hill",
  mylapore: "heritage",
  "mylapore-shopping": "market",
  nagercoil: "other",
  "poombarai-village": "hill",
  "punjabi-tadka-tiny-restaurants": "market",
  "rock-climbing-gingee-fort": "adventure",
  salem: "other",
  "scuba-diving-rameshwaram": "adventure",
  sivakasi: "other",
  "the-beach-terrace-ecr": "market",
  thoothukudi: "other",
  tiruchirappalli: "other",
  tirunelveli: "other",
  vellore: "other",
};
