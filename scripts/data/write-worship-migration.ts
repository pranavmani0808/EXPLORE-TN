/** Prints the SQL that stores the sub-category of every place of worship. */
import { currentSlug } from "@/lib/place-redirects";
import { findWorship, worshipKind } from "@/lib/worship";
import { loadSpots } from "./load-places";

const spots = await loadSpots();
const sets: Record<"churches" | "mosques", string[]> = { churches: [], mosques: [] };
for (const s of spots) {
  const kind = worshipKind({ name: s.name, category: s.dbCategory, description: s.description });
  if (kind === "church") sets.churches.push(currentSlug(s.id));
  if (kind === "mosque") sets.mosques.push(currentSlug(s.id));
}
const quote = (l: string[]) =>
  l
    .sort()
    .map((x) => `'${x}'`)
    .join(", ");
for (const key of ["churches", "mosques"] as const)
  if (sets[key].length && findWorship(key))
    console.log(
      `update public.places set category = 'temple', sub_category = '${key}' where slug in (${quote(sets[key])});`,
    );
