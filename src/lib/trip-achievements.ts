import type { SavedTripPlan } from "./user-saved-trips";

export interface TripAchievement {
  id: string;
  title: string;
  detail: string;
  icon: string;
  earned: boolean;
  /** 0–1 progress toward the achievement when not yet earned. */
  progress: number;
}

const HILLS: Array<{ name: string; keys: string[] }> = [
  { name: "Kolli Hills", keys: ["kolli"] },
  { name: "Ooty (Nilgiris)", keys: ["ooty", "nilgiri", "udhagamandalam", "coonoor", "kotagiri"] },
  { name: "Kodaikanal", keys: ["kodaikanal", "kodai"] },
  { name: "Yercaud", keys: ["yercaud"] },
  { name: "Valparai", keys: ["valparai"] },
  { name: "Yelagiri", keys: ["yelagiri"] },
  { name: "Meghamalai", keys: ["meghamalai", "megamalai"] },
  { name: "Javadhu Hills", keys: ["javadhu", "jawadhu"] },
];

const REGIONS: Array<{ id: string; title: string; icon: string; keys: string[] }> = [
  { id: "coast", title: "Coastal Explorer", icon: "🌊", keys: ["kanyakumari", "rameswaram", "mahabalipuram", "mamallapuram", "pondicherry", "puducherry", "velankanni", "dhanushkodi", "marina", "tuticorin", "thoothukudi", "nagapattinam"] },
  { id: "temples", title: "Temple Trail", icon: "🛕", keys: ["madurai", "thanjavur", "srirangam", "kanchipuram", "chidambaram", "tiruvannamalai", "palani", "rameswaram", "kumbakonam"] },
  { id: "falls", title: "Waterfall Chaser", icon: "💦", keys: ["courtallam", "kutralam", "hogenakkal", "agaya gangai", "kiliyur", "suruli", "monkey falls", "catherine", "pykara", "megam"] },
  { id: "wild", title: "Into the Wild", icon: "🐘", keys: ["mudumalai", "anamalai", "topslip", "sathyamangalam", "vedanthangal", "point calimere", "pichavaram", "masinagudi"] },
];

const KM_MILESTONES = [100, 500, 1000, 2500, 5000];

function tripText(t: SavedTripPlan): string {
  const stops = (t.stops || []).map((s: any) => (typeof s === "string" ? s : `${s?.name ?? ""} ${s?.district ?? ""}`));
  return [t.title, t.origin, t.destination, ...stops].join(" ").toLowerCase();
}

export function tripKm(t: SavedTripPlan): number {
  return Math.max(0, Number(t.actualDistanceKm ?? t.totalDistanceKm ?? 0) || 0);
}

export function computeTripAchievements(trips: SavedTripPlan[]) {
  const done = trips.filter((t) => t.status === "completed");
  const totalKm = Math.round(done.reduce((sum, t) => sum + tripKm(t), 0));
  const bikeKm = Math.round(done.filter((t) => t.travelMode === "Bike").reduce((sum, t) => sum + tripKm(t), 0));
  const hillsVisited = HILLS.filter((h) => done.some((t) => h.keys.some((k) => tripText(t).includes(k))));
  const list: TripAchievement[] = [];

  list.push({ id: "first-trip", title: "First Trip Completed", detail: "Finish your first ExploreTN trip", icon: "🎒", earned: done.length >= 1, progress: Math.min(1, done.length) });

  for (const km of KM_MILESTONES) {
    list.push({ id: `km-${km}`, title: `${km.toLocaleString("en-IN")} km Covered`, detail: `Travel ${km.toLocaleString("en-IN")} km across completed trips (${totalKm.toLocaleString("en-IN")} km so far)`, icon: "🛣️", earned: totalKm >= km, progress: Math.min(1, totalKm / km) });
  }

  list.push({ id: "bike-500", title: "Two-Wheel Tamizhan", detail: `Ride 500 km on a bike (${bikeKm} km so far)`, icon: "🏍️", earned: bikeKm >= 500, progress: Math.min(1, bikeKm / 500) });

  for (const h of HILLS) {
    const trip = done.find((t) => h.keys.some((k) => tripText(t).includes(k)));
    const byBike = done.some((t) => t.travelMode === "Bike" && h.keys.some((k) => tripText(t).includes(k)));
    list.push({
      id: `hill-${h.keys[0]}`,
      title: byBike ? `Rode ${h.name} on a Bike` : `Reached ${h.name}`,
      detail: byBike ? `You conquered the ${h.name} ghat road on two wheels` : `Complete a trip to ${h.name}${trip ? "" : " (ride it on a bike for the bike badge)"}`,
      icon: byBike ? "🏍️" : "⛰️",
      earned: Boolean(trip),
      progress: trip ? 1 : 0,
    });
  }

  list.push({ id: "hill-country", title: "Hill Region Covered", detail: `Visit 4 hill stations (${hillsVisited.length} of ${HILLS.length})`, icon: "🏔️", earned: hillsVisited.length >= 4, progress: Math.min(1, hillsVisited.length / 4) });

  for (const r of REGIONS) {
    const hits = r.keys.filter((k) => done.some((t) => tripText(t).includes(k))).length;
    list.push({ id: `region-${r.id}`, title: r.title, detail: `Visit 3 places in this region (${Math.min(hits, 3)} of 3)`, icon: r.icon, earned: hits >= 3, progress: Math.min(1, hits / 3) });
  }

  list.push({ id: "trips-10", title: "Seasoned Traveller", detail: `Complete 10 trips (${done.length} of 10)`, icon: "🧭", earned: done.length >= 10, progress: Math.min(1, done.length / 10) });

  return { achievements: list, totalKm, bikeKm, completedTrips: done.length, hillsVisited: hillsVisited.map((h) => h.name) };
}
