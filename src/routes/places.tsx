import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, LocateFixed, MapPin, Navigation, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/site/app-shell";
import { SafeImage } from "@/components/ui/safe-image";
import { Button } from "@/components/ui/button";
import { CANONICAL_PLACES } from "@/lib/data/canonical-places";
import { DISTRICT_DETAILS, type DistrictSpot } from "@/lib/data/districts";
import {
  byDistance,
  groupByCategory,
  placesForDestination,
  type Centre,
} from "@/lib/destination-places";
import { findNearbyTown } from "@/lib/nearby-towns";
import { resolveDestination } from "@/lib/planner-engine/destination-resolver";
import { fetchAllDistrictSpotsFromSupabase } from "@/lib/supabase-places-service";
import {
  addStopToTrip,
  clearActiveTrip,
  createNewTrip,
  getActiveTrip,
  removeStopFromTrip,
} from "@/lib/trip-store";
import {
  DEFAULT_USER_LOCATION,
  detectBrowserGPSLocation,
  getStoredUserLocation,
  getUserHomeLocation,
} from "@/lib/user-location-manager";

export const Route = createFileRoute("/places")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = String(search.q ?? "")
      .trim()
      .slice(0, 80);
    return q ? { q } : {};
  },
  head: ({ match }) => {
    const q = match.search.q;
    const title = q
      ? `Places to visit in ${titleCase(q)} — ExploreTN`
      : "Explore places by destination — ExploreTN";
    const description = q
      ? `Waterfalls, viewpoints, lakes and more around ${titleCase(q)}, grouped by category.`
      : "Type a destination and see its waterfalls, viewpoints, lakes, temples and more, grouped by category.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: PlacesPage,
});

const titleCase = (s: string) => s.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase());

/** Name and centre for what the user typed; centre is null for a place we have no coordinates for. */
function findDestination(q: string): { name: string; centre: Centre | null } {
  const n = q.toLowerCase();
  // Districts first: some attractions carry a town's name as their slug or alias (Suruli Waterfalls is "theni").
  const district = DISTRICT_DETAILS.find((d) =>
    [d.name, d.slug, d.hq].some((a) => a.toLowerCase() === n),
  );
  if (district)
    return { name: district.name, centre: { lat: district.coords[0], lng: district.coords[1] } };
  const town = findNearbyTown(q);
  if (town) return town;
  const place = CANONICAL_PLACES.find(
    (p) => p.name.toLowerCase() === n || p.canonicalName.toLowerCase() === n,
  );
  if (place) return { name: place.name, centre: { lat: place.latitude, lng: place.longitude } };
  // Typos and Tamil names. The resolver returns Kodaikanal's coordinates for a name it knows but cannot locate.
  const d = resolveDestination(q).destination;
  if (!d) return { name: titleCase(q), centre: null };
  const unlocated =
    d.latitude === 10.2381 && d.longitude === 77.4892 && d.canonicalName !== "Kodaikanal";
  return {
    name: d.canonicalName,
    centre: unlocated ? null : { lat: d.latitude, lng: d.longitude },
  };
}

function PlacesPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [text, setText] = useState(q ?? "");
  useEffect(() => setText(q ?? ""), [q]);

  const catalogue = useQuery({
    queryKey: ["all-district-places"],
    queryFn: async () => {
      const spots = await fetchAllDistrictSpotsFromSupabase();
      if (!spots.length) throw new Error("The places catalogue did not load");
      return spots;
    },
    staleTime: 10 * 60_000,
  });

  const destination = useMemo(() => (q ? findDestination(q) : null), [q]);
  const groups = useMemo(
    () =>
      q && destination && catalogue.data
        ? groupByCategory(
            placesForDestination(catalogue.data, [q, destination.name], destination.centre),
          )
        : [],
    [q, destination, catalogue.data],
  );
  const total = groups.reduce((n, g) => n + g.places.length, 0);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate({ search: text.trim() ? { q: text.trim() } : {} });
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Explore"
        title="Where do you want to go?"
        description="Type a destination to see its waterfalls, viewpoints, lakes, temples and more, grouped by category."
      />
      <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <form onSubmit={onSearch} role="search" className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={80}
              aria-label="Destination"
              placeholder="Ooty, Munnar, Wayanad, Coorg..."
              className="h-12 w-full rounded-full border border-slate-200 bg-white pl-11 pr-4 text-base text-slate-900 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>
          <Button
            type="submit"
            className="h-12 rounded-full bg-sky-600 px-6 font-bold text-white hover:bg-sky-500"
          >
            Search
          </Button>
        </form>

        {catalogue.isPending ? (
          <p role="status" className="py-16 text-center text-slate-500">
            Loading places...
          </p>
        ) : catalogue.isError ? (
          <div role="alert" className="py-16 text-center text-slate-600">
            <p>The places could not be loaded.</p>
            <Button
              variant="outline"
              className="mt-4 rounded-full"
              onClick={() => catalogue.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : !destination ? (
          <NearbySuggestions spots={catalogue.data} />
        ) : (
          <>
            <div role="status" className="mt-10">
              <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                Places in {destination.name}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {total
                  ? `${total} ${total === 1 ? "place" : "places"} in ${groups.length} ${groups.length === 1 ? "category" : "categories"}`
                  : `We have no places listed for ${destination.name} yet.`}
              </p>
            </div>

            {groups.length > 1 && (
              <nav aria-label="Categories" className="mt-5 flex flex-wrap gap-2">
                {groups.map((g) => (
                  <a
                    key={g.key}
                    href={`#${g.key}`}
                    className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-semibold text-sky-800 hover:bg-sky-100"
                  >
                    {g.label} ({g.places.length})
                  </a>
                ))}
              </nav>
            )}
            {groups.map((g) => (
              <section
                key={g.key}
                id={g.key}
                aria-labelledby={`${g.key}-title`}
                className="scroll-mt-28 pt-10"
              >
                <h3 id={`${g.key}-title`} className="font-display text-xl font-bold text-slate-900">
                  {g.label}
                </h3>
                <PlaceGrid
                  places={g.places}
                  from={destination.centre ? destination.name : undefined}
                  to={
                    destination.centre
                      ? { name: destination.name, centre: destination.centre }
                      : undefined
                  }
                />
              </section>
            ))}

            {!total && destination.centre && (
              <section className="pt-10">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Nearest places we have
                </h3>
                <PlaceGrid
                  places={byDistance(catalogue.data, destination.centre).slice(0, 6)}
                  from={destination.name}
                  to={{ name: destination.name, centre: destination.centre }}
                />
              </section>
            )}
          </>
        )}
      </div>
      <PlanBar />
    </AppShell>
  );
}

/** Suggestions near the saved GPS location, else the home town from settings, else Chennai. */
function NearbySuggestions({ spots }: { spots: DistrictSpot[] }) {
  const [near, setNear] = useState<{ name: string; centre: Centre }>({
    name: "Chennai",
    centre: DEFAULT_USER_LOCATION.coords!,
  });
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const stored = getStoredUserLocation();
    const home = getUserHomeLocation();
    if (stored.coords && stored.city !== DEFAULT_USER_LOCATION.city) {
      setNear({ name: "you", centre: stored.coords });
    } else if (home.isConfigured) {
      const found = findDestination(home.name.split(",")[0].trim());
      if (found.centre) setNear({ name: found.name, centre: found.centre });
    }
  }, []);

  const locate = async () => {
    setLocating(true);
    try {
      setNear({ name: "you", centre: (await detectBrowserGPSLocation()).coords });
    } catch {
      toast.error("Could not get your location. Allow location access and try again.");
    } finally {
      setLocating(false);
    }
  };

  return (
    <section className="pt-10" aria-labelledby="suggestions-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="suggestions-title" className="font-display text-2xl font-bold text-slate-900">
          Suggested places near {near.name}
        </h2>
        <Button
          type="button"
          variant="outline"
          onClick={locate}
          disabled={locating}
          className="rounded-full"
        >
          <LocateFixed className="size-4" aria-hidden />{" "}
          {locating ? "Finding you..." : "Use my location"}
        </Button>
      </div>
      <PlaceGrid
        places={byDistance(spots, near.centre).slice(0, 12)}
        from={near.name}
        to={near.name === "you" ? undefined : near}
      />
    </section>
  );
}

/** The trip plan kept in this browser; the trip planner page opens the same one. */
function usePlan() {
  const [plan, setPlan] = useState<ReturnType<typeof getActiveTrip>>(null);
  useEffect(() => {
    const read = () => setPlan(getActiveTrip());
    read();
    window.addEventListener("etn_trip_updated", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("etn_trip_updated", read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return plan;
}

const stopId = (p: DistrictSpot) => `${p.district}-${p.id}`;

/** Adds the place, starting a plan from the home town (when set) to `to` if there is none yet. */
function addToPlan(p: DistrictSpot, to?: { name: string; centre: Centre }) {
  if (!getActiveTrip()) {
    const home = getUserHomeLocation();
    const origin = home.isConfigured ? findDestination(home.name.split(",")[0].trim()) : null;
    createNewTrip({
      originName: origin?.centre ? origin.name : "",
      originLat: origin?.centre?.lat ?? 0,
      originLng: origin?.centre?.lng ?? 0,
      destinationName: to?.name ?? "",
      destinationLat: to?.centre.lat ?? 0,
      destinationLng: to?.centre.lng ?? 0,
    });
  }
  addStopToTrip({
    id: stopId(p),
    name: p.name,
    latitude: p.latitude,
    longitude: p.longitude,
    district: p.district,
    category: p.category,
    addedAt: new Date().toISOString(),
  });
  // Private browsing or full storage: the store swallows the write error.
  if (!getActiveTrip()?.stops.some((s) => s.id === stopId(p)))
    toast.error("Could not save your plan in this browser.");
}

function PlanBar() {
  const count = usePlan()?.stops.length ?? 0;
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-3 bottom-24 z-40 flex justify-center sm:bottom-6"
    >
      {count > 0 && (
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-sky-100 bg-white py-2 pl-5 pr-2 shadow-xl">
          <span className="text-sm font-bold text-slate-900">
            {count} {count === 1 ? "place" : "places"} in your plan
          </span>
          <Button
            type="button"
            variant="ghost"
            onClick={clearActiveTrip}
            className="rounded-full px-3 text-slate-600"
          >
            Clear
          </Button>
          <Button asChild className="rounded-full bg-sky-600 font-bold text-white hover:bg-sky-500">
            <Link to="/trip-planner">View plan</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function PlaceGrid({
  places,
  from,
  to,
}: {
  places: (DistrictSpot & { distanceKm: number })[];
  from?: string;
  /** Destination for a plan started from this list. */
  to?: { name: string; centre: Centre };
}) {
  const planned = new Set(usePlan()?.stops.map((s) => s.id));
  return (
    <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {places.map((p) => (
        <li
          key={`${p.district}-${p.id}`}
          className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <SafeImage src={p.image} alt={p.name} className="h-44 w-full object-cover" />
          <div className="flex flex-1 flex-col p-4">
            <h4 className="font-bold text-slate-900">{p.name}</h4>
            {from && (
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="size-3.5 text-sky-600" aria-hidden />
                {p.distanceKm < 1 ? "Less than 1 km" : `About ${p.distanceKm} km`} from {from},
                straight line
              </p>
            )}
            <p className="mt-2 line-clamp-3 text-sm text-slate-600">{p.description}</p>
            <div className="mt-auto flex items-center justify-between gap-3 pt-3">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Directions to ${p.name}`}
                className="flex w-fit items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline"
              >
                <Navigation className="size-4" aria-hidden /> Directions
              </a>
              {planned.has(stopId(p)) ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => removeStopFromTrip(stopId(p))}
                  aria-label={`Remove ${p.name} from plan`}
                  className="rounded-full border-emerald-200 bg-emerald-50 font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <Check className="size-4" aria-hidden /> In plan
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => addToPlan(p, to)}
                  aria-label={`Add ${p.name} to plan`}
                  className="rounded-full bg-sky-600 font-bold text-white hover:bg-sky-500"
                >
                  <Plus className="size-4" aria-hidden /> Add to plan
                </Button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
