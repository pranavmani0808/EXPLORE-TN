/** Prints the SQL that stores the sub-category of every place of worship. */
import { getDistrictTableName } from "@/lib/supabase-places-service";
import { currentSlug } from "@/lib/place-redirects";
import { findWorship, worshipKind } from "@/lib/worship";
import { loadSpots } from "./load-places";

const spots = await loadSpots();
const table = (s: { district?: string }) =>
  s.district === "around" ? "places_around" : getDistrictTableName(s.district!);
const byTable = new Map<string, { churches: string[]; mosques: string[] }>();
for (const s of spots) {
  const kind = worshipKind({ name: s.name, category: s.dbCategory, description: s.description });
  if (kind !== "church" && kind !== "mosque") continue;
  const t = byTable.get(table(s)) ?? { churches: [], mosques: [] };
  t[kind === "church" ? "churches" : "mosques"].push(currentSlug(s.id));
  byTable.set(table(s), t);
}
const quote = (l: string[]) =>
  l
    .sort()
    .map((x) => `'${x}'`)
    .join(", ");
for (const [t, sets] of [...byTable].sort())
  for (const key of ["churches", "mosques"] as const)
    if (sets[key].length && findWorship(key))
      console.log(
        `update public.${t} set category = 'temple', sub_category = '${key}' where slug in (${quote(sets[key])});`,
      );
