/** Every city, town and village in Tamil Nadu, from OpenStreetMap (scripts/build-tn-places.mjs). */
type Row = [
  name: string,
  lat: number,
  lng: number,
  kind: number,
  district: number,
  otherNames?: string[],
];

export interface TnPlaceList {
  kinds: string[];
  districts: string[];
  places: Row[];
}

export interface PlaceSuggestion {
  id: string;
  name: string;
  sublabel: string;
  lat: number;
  lng: number;
}

let pending: Promise<TnPlaceList> | undefined;

/** About 340 KB, so it is fetched only when someone starts using a place box. */
export function loadTnPlaces(): Promise<TnPlaceList> {
  pending ??= fetch("/data/tn-places.json")
    .then((res) => {
      if (!res.ok) throw new Error(`Place list: ${res.status}`);
      return res.json() as Promise<TnPlaceList>;
    })
    .catch((err) => {
      pending = undefined; // try again the next time a box is used
      throw err;
    });
  return pending;
}

/** One spelling for the many English spellings of a Tamil name: Thiruvaroor, Tiruvarur. */
export function foldName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "")
    .replace(/zh/g, "l")
    .replace(/([tdksbgp])h/g, "$1")
    .replace(/oo/g, "u")
    .replace(/ee/g, "i")
    .replace(/w/g, "v")
    .replace(/(.)\1+/gu, "$1");
}

/** True when `typed` is at most one letter away from the start of `name`. */
function nearlyStarts(name: string, typed: string): boolean {
  let i = 0;
  while (i < typed.length && typed[i] === name[i]) i++;
  const rest = typed.slice(i + 1);
  return (
    name.startsWith(rest, i + 1) || // wrong letter
    name.startsWith(rest, i) || // extra letter
    name.startsWith(typed.slice(i), i + 1) // missing letter
  );
}

/** 0 same name, 1 starts with it, 2 contains it, 3 one letter off, 4 no match. */
function rank(names: string[], typed: string): number {
  let best = 4;
  for (const name of names) {
    if (name === typed) return 0;
    if (name.startsWith(typed)) best = Math.min(best, 1);
    else if (typed.length > 2 && name.includes(typed)) best = Math.min(best, 2);
    else if (typed.length > 4 && best > 3 && nearlyStarts(name, typed)) best = 3;
  }
  return best;
}

const foldedNames = new WeakMap<Row, string[]>();
function namesOf(row: Row): string[] {
  let names = foldedNames.get(row);
  if (!names) foldedNames.set(row, (names = [row[0], ...(row[5] ?? [])].map(foldName)));
  return names;
}

/** The place whose name, or another spelling of it, is exactly this one: "Udumalpet" is Udumalapettai. */
export function placeNamed(list: TnPlaceList | null, name: string): Row | undefined {
  const typed = foldName(name);
  return typed ? list?.places.find((row) => namesOf(row).includes(typed)) : undefined;
}

const title = (s: string) => (s[0] ? s[0].toUpperCase() + s.slice(1) : "");

/**
 * Best matches first; on a tie the site's own places, then cities, towns and villages.
 * `own` may hold places that match by district or tag only, so those go last.
 */
export function suggestPlaces(
  query: string,
  own: PlaceSuggestion[],
  list: TnPlaceList | null,
  limit = 12,
): PlaceSuggestion[] {
  const typed = foldName(query);
  if (!typed) return [];
  const exact = query.trim().toLowerCase();
  const found = own.map((place) => ({ place, score: rank([foldName(place.name)], typed) * 10 }));
  for (const row of list?.places ?? []) {
    const [name, lat, lng, kind, district] = row;
    const r = rank(namesOf(row), typed);
    if (r === 4) continue;
    // The site already lists this one (0.05 degrees is about 5 km).
    const key = foldName(name);
    if (
      own.some(
        (p) =>
          foldName(p.name) === key && Math.abs(p.lat - lat) < 0.05 && Math.abs(p.lng - lng) < 0.05,
      )
    )
      continue;
    found.push({
      place: {
        id: `osm-${lat},${lng}`,
        name,
        sublabel: `${title(list?.kinds[kind] ?? "")} · ${list?.districts[district] ?? ""} district`,
        lat,
        lng,
      },
      // "T Nagar" and "T.N Nagar" fold to the same letters; the exact spelling wins.
      score:
        r * 10 +
        1 +
        kind +
        ([name, ...(row[5] ?? [])].some((n) => n.toLowerCase() === exact) ? 0 : 0.5),
    });
  }
  return found
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((f) => f.place);
}
