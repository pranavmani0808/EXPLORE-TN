type Pt = { lat: number; lng: number };
const d = (a: Pt, b: Pt) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180)));

/**
 * Visiting order for a one-way trip from `start` (or from the first point): nearest-next, then
 * 2-opt to remove the doubling back that nearest-next leaves. Keeps at most `max` points.
 * shortcut: heuristic, not an exact shortest route; fine for <= ~50 stops.
 */
export function orderStops<T extends Pt>(points: T[], max: number, start?: Pt | null): T[] {
  const rest = [...points];
  const first = rest[0];
  if (!first) return [];
  let cur: Pt = start ?? first;
  const out: T[] = [];
  while (rest.length && out.length < max) {
    let best = 0;
    rest.forEach((p, i) => d(p, cur) < d(rest[best]!, cur) && (best = i));
    const next = rest.splice(best, 1)[0];
    if (!next) break;
    cur = next;
    out.push(next);
  }
  // 2-opt on the open path; `start` (if given) is a fixed anchor before out[0].
  const path: Pt[] = start ? [start, ...out] : out;
  const fixed = start ? 1 : 0;
  for (let improved = true, guard = 0; improved && guard < 50; guard++) {
    improved = false;
    for (let i = fixed; i < path.length - 1; i++) {
      for (let j = i + 1; j < path.length; j++) {
        const before =
          (i > 0 ? d(path[i - 1]!, path[i]!) : 0) +
          (j + 1 < path.length ? d(path[j]!, path[j + 1]!) : 0);
        const after =
          (i > 0 ? d(path[i - 1]!, path[j]!) : 0) +
          (j + 1 < path.length ? d(path[i]!, path[j + 1]!) : 0);
        if (after + 1e-9 < before) {
          path.splice(i, j - i + 1, ...path.slice(i, j + 1).reverse());
          improved = true;
        }
      }
    }
  }
  return path.slice(fixed) as T[];
}

/**
 * Road order for a round trip that leaves `start` and comes back to it, instead of the religious or
 * list order. Up to eight stops are solved exactly; the loop runs in the direction that begins with the
 * nearer of its two ends.
 * shortcut: compares straight lines, not road km; switch to OSRM's trip service if an order looks wrong.
 */
export function orderStopsByRoad<T extends Pt>(stops: T[], start: Pt): T[] {
  if (stops.length < 2) return [...stops];
  let best = orderStops(stops, stops.length, start);
  if (stops.length <= 8) {
    let bestLength = Infinity;
    const walk = (at: Pt, left: T[], path: T[], length: number) => {
      if (length >= bestLength) return;
      if (!left.length) {
        const total = length + d(at, start);
        if (total < bestLength) {
          bestLength = total;
          best = path;
        }
        return;
      }
      left.forEach((p, i) =>
        walk(p, [...left.slice(0, i), ...left.slice(i + 1)], [...path, p], length + d(at, p)),
      );
    };
    walk(start, stops, [], 0);
  }
  return d(best.at(-1)!, start) < d(best[0]!, start) ? [...best].reverse() : best;
}
