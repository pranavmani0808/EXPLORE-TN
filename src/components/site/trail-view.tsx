import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Route as RouteIcon } from "lucide-react";
import { StateTag } from "@/components/site/state-tag";
import { Button } from "@/components/ui/button";
import {
  Map,
  MapControls,
  MapMarker,
  MapRoute,
  MarkerContent,
  MarkerTooltip,
} from "@/components/ui/map";
import { SafeImage } from "@/components/ui/safe-image";
import { useLang, useT } from "@/hooks/use-lang";
import type { Trail } from "@/lib/data/trails";
import { encodeStops } from "@/lib/live-navigation";
import { CHENNAI } from "@/lib/road-route";
import { fetchTrailRoadRoute } from "@/lib/trail-road-route";

export interface TrailViewStop {
  slug: string | undefined;
  label?: string | undefined;
  name: string;
  nameTa?: string | undefined;
  district: string;
  state?: string | undefined;
  latitude: number;
  longitude: number;
  tagline?: string | undefined;
  image: string;
}

/** One layout for every trail: stops in the order you travel, on the map and as a list. */
export function TrailView({ trail, stops }: { trail: Trail; stops: TrailViewStop[] }) {
  const { lang } = useLang();
  const t = useT();
  const road = trail.kind === "road";
  const points = stops.map((s): [number, number] => [s.latitude, s.longitude]);
  const route = useQuery({
    queryKey: ["trail-road", trail.slug, points],
    queryFn: () => fetchTrailRoadRoute([CHENNAI, ...points, CHENNAI]),
    enabled: road && points.length > 0,
    staleTime: Infinity,
  });
  const nameOf = (s: TrailViewStop) => (lang === "ta" && s.nameTa) || s.name;
  const chennai = { name: "Chennai", lat: CHENNAI[0], lng: CHENNAI[1] };
  const line = road ? route.data?.coords : points;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 pb-16 pt-28 text-slate-900 sm:px-6">
      <header className="space-y-4">
        <p className="text-sm font-semibold text-sky-800">{t(trail.badge)}</p>
        <h1 className="max-w-3xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
          {t(trail.title)}
        </h1>
        <p className="max-w-2xl text-base text-slate-700">{t(trail.description)}</p>
        <p className="text-sm font-semibold text-slate-700" role="status">
          {t(road ? "{n} stops" : "{n} stations", { n: stops.length })}
          {route.data?.km !== undefined &&
            ` · ${t("{km} km by road, from Chennai and back", { km: route.data.km })}`}
        </p>
        {road && stops.length > 0 && (
          <Button
            asChild
            className="h-12 rounded-full bg-sky-800 px-6 text-base font-bold text-white hover:bg-sky-900"
          >
            <Link
              to="/map"
              search={{
                stops: encodeStops([
                  chennai,
                  ...stops.map((s) => ({ name: s.name, lat: s.latitude, lng: s.longitude })),
                  chennai,
                ]),
              }}
            >
              <RouteIcon className="size-5" aria-hidden /> {t("Plan this trail on the map")}
            </Link>
          </Button>
        )}
      </header>

      {points.length > 0 && (
        <div className="h-[440px] overflow-hidden rounded-3xl border border-slate-200">
          <Map
            center={points[0]!}
            zoom={8}
            fitPoints={road ? [CHENNAI, ...points] : points}
            style="outdoors"
            className="size-full"
          >
            <MapControls position="top-right" />
            {line && line.length > 1 && <MapRoute coordinates={line} color="#075985" weight={4} />}
            {stops.map((s, i) => (
              <MapMarker key={s.name} latitude={s.latitude} longitude={s.longitude}>
                <MarkerContent>
                  <span className="flex size-8 items-center justify-center rounded-full bg-sky-800 text-sm font-bold text-white shadow-md ring-2 ring-white">
                    {i + 1}
                  </span>
                </MarkerContent>
                <MarkerTooltip>{nameOf(s)}</MarkerTooltip>
              </MapMarker>
            ))}
          </Map>
        </div>
      )}

      <section aria-labelledby="trail-stops">
        <h2 id="trail-stops" className="font-display text-2xl font-bold">
          {road ? t("Road order") : t("Stations in order")}
        </h2>
        {road && (
          <p className="mt-1 text-slate-700">
            {t("A loop from Chennai and back, ordered so you do not double back.")}
          </p>
        )}
        <ol className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {stops.map((s, i) => (
            <li
              key={s.name}
              className="relative flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white focus-within:ring-2 focus-within:ring-sky-700 hover:border-sky-400"
            >
              {road && (
                <SafeImage src={s.image} alt={nameOf(s)} className="h-48 w-full object-cover" />
              )}
              <div className="flex-1 space-y-1.5 p-5">
                <p className="text-sm font-semibold text-sky-800">
                  {i + 1}
                  {s.label && ` · ${s.label}`}
                </p>
                <h3 className="text-lg font-bold leading-snug">
                  {s.slug ? (
                    <Link
                      to="/place/$slug"
                      params={{ slug: s.slug }}
                      className="after:absolute after:inset-0 focus-visible:outline-none"
                    >
                      {nameOf(s)}
                    </Link>
                  ) : (
                    nameOf(s)
                  )}
                </h3>
                <StateTag state={s.state} />
                {s.district && (
                  <p className="flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="size-4" aria-hidden /> {s.district}
                  </p>
                )}
                {s.tagline && <p className="line-clamp-2 text-sm text-slate-700">{s.tagline}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {trail.kind === "road" && trail.order && (
        <section aria-labelledby="trail-order">
          <h2 id="trail-order" className="font-display text-2xl font-bold">
            {t(trail.order.title)}
          </h2>
          <p className="mt-1 text-slate-700">{t(trail.order.text)}</p>
          <ol className="mt-4 list-decimal space-y-1 pl-6 text-slate-800">
            {trail.stops.flatMap(({ slug, label }) => {
              const s = stops.find((x) => x.slug === slug);
              return s
                ? [
                    <li key={slug}>
                      {label}: {nameOf(s)}
                    </li>,
                  ]
                : [];
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
