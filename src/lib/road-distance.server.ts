import { findPlace } from "./place-page";
import { storedRoadKm } from "./road-km";
import { CHENNAI, fetchRoadLeg } from "./road-route";
import { checkRateLimit } from "./security/rate-limiter";
import { getSupabaseAdminClient } from "./security/server-auth";

/** Used until the road_distances table exists, and when it cannot be reached. */
const memory = new Map<string, number>();

/** Road km from Chennai to a stored place, worked out once and kept in road_distances. */
export async function roadKmFromChennai(slug: string, ip: string): Promise<number | undefined> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return undefined;
  const place = await findPlace(slug).catch(() => undefined);
  if (!place) return undefined;
  const listed = storedRoadKm(place.slug, place.latitude, place.longitude);
  if (listed) return listed;
  const at = { latitude: place.latitude, longitude: place.longitude };
  const key = `${slug}:${at.latitude},${at.longitude}`;
  const cached = memory.get(key);
  if (cached) return cached;

  const table = () => getSupabaseAdminClient().from("road_distances");
  try {
    // The coordinates are part of the lookup: a place whose pin was corrected is measured again.
    const { data } = await table().select("km").eq("slug", slug).match(at).maybeSingle();
    if (data) {
      memory.set(key, data.km);
      return data.km;
    }
  } catch {
    // No server key in this environment: measure it below.
  }
  // The routing service is a free public server.
  const { allowed } = await checkRateLimit(`road-distance:${ip}`, { limit: 30, windowMs: 60_000 });
  const leg = allowed ? await fetchRoadLeg(CHENNAI, [at.latitude, at.longitude]) : undefined;
  if (!leg) return undefined;
  const km = Math.round(leg.km);
  memory.set(key, km);
  try {
    const { error } = await table().upsert({
      slug,
      ...at,
      km,
      measured_at: new Date().toISOString(),
    });
    if (error) console.warn("[road-distance] not stored:", error.message);
  } catch {
    // Kept in memory only.
  }
  return km;
}
