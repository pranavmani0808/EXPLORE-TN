import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { haversine } from "./live-navigation";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Nearest-neighbor TSP solver to produce an optimized visiting sequence for 3+ stops.
 * Keeps the starting origin fixed at index 0.
 */
export function optimizeRouteOrder<T extends { latitude: number; longitude: number }>(stops: T[]): T[] {
  const first = stops[0];
  if (!first || stops.length <= 2) return [...stops];

  const unvisited = [...stops.slice(1)];
  const result: T[] = [first];

  while (unvisited.length > 0) {
    const last = result[result.length - 1];
    if (!last) break;
    let nearestIdx = 0;
    let minDistance = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const cand = unvisited[i];
      if (!cand) continue;
      const dist = haversine([last.latitude, last.longitude], [cand.latitude, cand.longitude]);

      if (dist < minDistance) {
        minDistance = dist;
        nearestIdx = i;
      }
    }

    const picked = unvisited.splice(nearestIdx, 1)[0];
    if (picked) result.push(picked);
  }

  return result;
}

