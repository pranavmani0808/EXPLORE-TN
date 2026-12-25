/** Prints every church and mosque and the sub-category it gets. Everything else filed as a temple stays "temples". */
import { getKindLabel } from "@/lib/categoryLabels";
import { WORSHIP, worshipKind } from "@/lib/worship";
import { loadSpots } from "./load-places";

const spots = (await loadSpots()).filter((s) => (s.state ?? "Tamil Nadu") === "Tamil Nadu");
for (const { kind, en } of WORSHIP) {
  const list = spots.filter(
    (s) => worshipKind({ name: s.name, category: s.dbCategory, description: s.description }) === kind,
  );
  console.log(`\n## ${en} (${list.length})\n`);
  if (kind === "temple") console.log("All other places filed as a temple. Shown as before.");
  else
    for (const s of list)
      console.log(`- ${s.name} (${s.id}, ${s.district}): was "${getKindLabel(s.dbCategory)}"`);
}
