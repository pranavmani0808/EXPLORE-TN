import { useQueries } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUp, Shuffle, X } from "lucide-react";
import {
  Map,
  MapControls,
  MapMarker,
  MapRoute,
  MarkerContent,
  MarkerTooltip,
} from "@/components/ui/map";
import { useT } from "@/hooks/use-lang";
import type { ExploreSpot } from "@/lib/explore-spots";
import { encodeStops, formatDuration } from "@/lib/live-navigation";
import { orderStops } from "@/lib/order-stops";
import { fetchRoadLeg } from "@/lib/road-route";

const at = (s: ExploreSpot): [number, number] => [s.latitude, s.longitude];

/** The places added on the Map Explorer, with the real road between them. */
export function ExploreTripPanel({
  stops,
  onChange,
}: {
  stops: ExploreSpot[];
  onChange: (stops: ExploreSpot[]) => void;
}) {
  const t = useT();
  const legs = useQueries({
    queries: stops.slice(1).map((to, i) => ({
      queryKey: ["road-leg", at(stops[i]!), at(to)],
      queryFn: async () => (await fetchRoadLeg(at(stops[i]!), at(to))) ?? null,
      staleTime: Infinity,
    })),
  });
  const roads = legs.map((l) => l.data);
  // A total with a missing leg in it is not a real distance.
  const total = roads.every((r) => !!r)
    ? roads.reduce((sum, r) => ({ km: sum.km + r!.km, minutes: sum.minutes + r!.minutes }), {
        km: 0,
        minutes: 0,
      })
    : undefined;
  const road = (r: { km: number; minutes: number }) =>
    `${t("{n} km", { n: Math.round(r.km).toLocaleString("en-IN") })} · ${formatDuration(r.minutes * 60)}`;

  const shorten = () => {
    const [first, ...rest] = stops.map((s) => ({ ...s, lat: s.latitude, lng: s.longitude }));
    onChange([first!, ...orderStops(rest, rest.length, first)]);
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm">
      <div className="flex items-center gap-3 px-5 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-sky-200 bg-sky-50 text-sm font-bold text-sky-700">
          {stops.length}
        </span>
        <h2 className="flex-1 font-display text-lg font-bold text-slate-900">{t("Your trip")}</h2>
        <button
          type="button"
          onClick={() => onChange([])}
          className="min-h-11 cursor-pointer rounded-full px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
        >
          {t("Clear")}
        </button>
      </div>
      <div className="h-72">
        <Map
          fitPoints={stops.map(at)}
          fitKey={stops.length}
          style="dark"
          className="size-full rounded-none border-x-0"
        >
          <MapControls position="top-right" />
          {roads.map(
            (r, i) => r && <MapRoute key={i} coordinates={r.coords} color="#0369A1" weight={4} />,
          )}
          {stops.map((s, i) => (
            <MapMarker key={s.slug} latitude={s.latitude} longitude={s.longitude}>
              <MarkerContent>
                <span className="flex size-8 items-center justify-center rounded-full bg-sky-700 text-sm font-bold text-white shadow-md ring-2 ring-white">
                  {i + 1}
                </span>
              </MarkerContent>
              <MarkerTooltip>{t(s.name)}</MarkerTooltip>
            </MapMarker>
          ))}
        </Map>
      </div>
      <div className="space-y-4 p-5">
        <ol>
          {stops.map((s, i) => (
            <li key={s.slug}>
              {i > 0 && (
                <p className="ml-4 border-l-2 border-sky-200 py-1.5 pl-6 text-xs font-semibold text-sky-700">
                  {roads[i - 1]
                    ? road(roads[i - 1]!)
                    : legs[i - 1]?.isPending
                      ? t("Finding the road…")
                      : t("Road distance not available")}
                </p>
              )}
              <div className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sky-500 text-sm font-bold text-white">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{t(s.name)}</p>
                  <p className="text-xs text-slate-600">{t(s.area)}</p>
                </div>
                {i > 0 && (
                  <button
                    type="button"
                    aria-label={t("Move {name} up", { name: s.name })}
                    onClick={() =>
                      onChange([...stops.slice(0, i - 1), s, stops[i - 1]!, ...stops.slice(i + 1)])
                    }
                    className="grid size-11 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-sky-50 hover:text-sky-700"
                  >
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  aria-label={t("Remove {name}", { name: s.name })}
                  onClick={() => onChange(stops.filter((x) => x !== s))}
                  className="grid size-11 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ol>
        {stops.length === 1 ? (
          <p className="rounded-2xl border border-sky-200 bg-sky-50 p-3 text-sm text-slate-700">
            {t("Add a second place to see the road distance and driving time.")}
          </p>
        ) : (
          total && (
            <p className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold text-slate-900">
              {t("Whole trip:")} {road(total)}
            </p>
          )
        )}
        {stops.length > 3 && (
          <button
            type="button"
            onClick={shorten}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 text-sm font-bold text-amber-900 hover:bg-amber-100"
          >
            <Shuffle className="size-4" aria-hidden /> {t("Put the stops in a shorter order")}
          </button>
        )}
        <Link
          to="/map"
          search={
            stops.length > 1
              ? {
                  stops: encodeStops(
                    stops.map((s) => ({ name: s.name, lat: s.latitude, lng: s.longitude })),
                  ),
                }
              : { place: stops[0]!.slug }
          }
          className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"
        >
          {t("Plan route")} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
