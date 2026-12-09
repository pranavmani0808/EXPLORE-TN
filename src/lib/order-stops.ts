type Pt = { lat: number; lng: number };
const d = (a: Pt, b: Pt) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180)));

/**
 * Visiting order for a one-way trip from `start` (or from the first point): nearest-next, then
 * 2-opt to remove the doubling back that nearest-next leaves. Keeps at most `max` points.
 * shortcut: heuristic, not an exact shortest route; fine for <= ~50 stops.
 */
export function orderStops<T extends Pt>(points: T[], max: number, start?: Pt | null): T[] {
  const rest = [...points];
  if (rest.length === 0) return [];
  let cur: Pt = start ?? rest[0];
  const out: T[] = [];
  while (rest.length && out.length < max) {
    let best = 0;
    rest.forEach((p, i) => d(p, cur) < d(rest[best], cur) && (best = i));
    cur = rest.splice(best, 1)[0];
    out.push(cur as T);
  }
  // 2-opt on the open path; `start` (if given) is a fixed anchor before out[0].
  const path: Pt[] = start ? [start, ...out] : out;
  const fixed = start ? 1 : 0;
  for (let improved = true, guard = 0; improved && guard < 50; guard++) {
    improved = false;
    for (let i = fixed; i < path.length - 1; i++) {
      for (let j = i + 1; j < path.length; j++) {
        const before = (i > 0 ? d(path[i - 1], path[i]) : 0) + (j + 1 < path.length ? d(path[j], path[j + 1]) : 0);
        const after = (i > 0 ? d(path[i - 1], path[j]) : 0) + (j + 1 < path.length ? d(path[i], path[j + 1]) : 0);
        if (after + 1e-9 < before) {
          path.splice(i, j - i + 1, ...path.slice(i, j + 1).reverse());
          improved = true;
        }
      }
    }
  }
  return path.slice(fixed) as T[];
}
