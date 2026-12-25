import list from "./data/road-km.json";

/**
 * The measured road distance from Chennai, or undefined when we hold none. A place whose pin was corrected
 * since does not count as measured. Refresh the list with scripts/data/run.sh measure-roads.
 */
export function storedRoadKm(
  slug: string,
  latitude: number,
  longitude: number,
): number | undefined {
  const [km, lat, lng] = (list as Record<string, number[]>)[slug] ?? [];
  return lat === latitude && lng === longitude ? km : undefined;
}
