import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import type * as Leaflet from "leaflet";
import type { Map as LeafletMap } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { Clock, Flag, Loader2, LocateFixed, MapPin, Navigation } from "lucide-react";
import { getLiveShare, type LiveShareView } from "@/lib/live-share";
import { formatDuration, formatMetres } from "@/lib/live-navigation";
import { mapTiles } from "@/lib/map-tiles";

// Family view of a live location shared from /drive: the car on a map, the destination, the
// distance left and the expected arrival time. It checks for a new position every 10 seconds.
export const Route = createFileRoute("/follow/$id")({
  head: () => ({
    meta: [
      { title: "Live trip location — ExploreTN" },
      { name: "description", content: "Follow a trip live on ExploreTN." },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#0670B8" },
    ],
  }),
  ssr: false,
  component: FollowPage,
});

const POLL_MS = 10_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ago(iso: string | null, now: number): string {
  if (!iso) return "";
  const secs = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (secs < 15) return "just now";
  if (secs < 60) return `${secs} seconds ago`;
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  return `${Math.round(mins / 60)} hr ago`;
}

function FollowPage() {
  const t = useT();
  const { id } = Route.useParams();
  const [data, setData] = useState<LiveShareView | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing" | "error">("loading");
  const [now, setNow] = useState(() => Date.now());
  const [following, setFollowing] = useState(true);

  useEffect(() => {
    if (!UUID.test(id)) {
      setState("missing");
      return;
    }
    let stop = false;
    let timer: number | undefined;
    const tick = async () => {
      try {
        const row = await getLiveShare(id);
        if (stop) return;
        if (!row) setState("missing");
        else {
          setData(row);
          setState("ok");
        }
      } catch {
        if (!stop) setState((s) => (s === "ok" ? "ok" : "error"));
      }
      if (!stop) timer = window.setTimeout(tick, POLL_MS);
    };
    tick();
    const clock = window.setInterval(() => setNow(Date.now()), 5000);
    return () => {
      stop = true;
      window.clearTimeout(timer);
      window.clearInterval(clock);
    };
  }, [id]);

  const ended = !!data?.ended_at || (data ? new Date(data.expires_at).getTime() < now : false);
  const arrived = data?.remaining_m === 0;
  const hasFix = data?.lat != null && data?.lng != null;

  // ── Map ──
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const Lref = useRef<typeof Leaflet | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const layers = useRef<Record<string, any>>({});
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("leaflet");
      const L = ((mod as { default?: typeof Leaflet }).default ?? mod) as typeof Leaflet;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !mapEl.current || mapRef.current) return;
      Lref.current = L;
      const map = L.map(mapEl.current, { zoomControl: false }).setView([11.1, 78.6], 7);
      mapRef.current = map;
      L.tileLayer(...mapTiles()).addTo(map);
      map.on("dragstart", () => setFollowing(false));
      setMapReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  const fittedRef = useRef(false);
  useEffect(() => {
    const L = Lref.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map || !data) return;
    if (data.dest_lat != null && data.dest_lng != null && !layers.current["dest"]) {
      layers.current["dest"] = L.marker([data.dest_lat, data.dest_lng], {
        icon: L.divIcon({
          className: "",
          iconSize: [0, 0],
          html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center"><div style="background:#dc2626;color:#fff;font:800 12px system-ui;width:26px;height:26px;border-radius:13px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)">🏁</div><div style="width:2px;height:8px;background:#dc2626"></div></div>`,
        }),
        title: data.destination ?? "Destination",
      }).addTo(map);
    }
    if (data.lat == null || data.lng == null) return;
    const here: [number, number] = [data.lat, data.lng];
    const html = `<div style="transform:translate(-50%,-50%) rotate(${data.heading ?? 0}deg);width:44px;height:44px;display:flex;align-items:center;justify-content:center">
      <svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="rgba(59,130,246,.18)"/>
      <path d="M22 6 L33 34 L22 28 L11 34 Z" fill="#2563eb" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg></div>`;
    if (!layers.current["car"]) {
      layers.current["car"] = L.marker(here, {
        icon: L.divIcon({ className: "", html, iconSize: [0, 0] }),
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      layers.current["car"].setLatLng(here);
      layers.current["car"].setIcon(L.divIcon({ className: "", html, iconSize: [0, 0] }));
    }
    if (!fittedRef.current && data.dest_lat != null && data.dest_lng != null) {
      fittedRef.current = true;
      map.fitBounds(L.latLngBounds([here, [data.dest_lat, data.dest_lng]]), {
        paddingTopLeft: [40, 130],
        paddingBottomRight: [40, 230],
        maxZoom: 15,
      });
    } else if (following) {
      map.setView(here, Math.max(map.getZoom(), 13), { animate: true });
    }
  }, [mapReady, data, following]);

  const name = data?.traveller_name || "Your traveller";
  const speedKmh = data?.speed != null && data.speed >= 0 ? Math.round(data.speed * 3.6) : null;
  const stale = data?.updated_at ? now - new Date(data.updated_at).getTime() > 3 * 60_000 : false;

  return (
    <div className="fixed inset-0 bg-slate-100 text-slate-900" data-testid="follow-page">
      <div ref={mapEl} className="absolute inset-0 z-0" aria-label={t("Live location map")} />

      <div className="absolute top-0 inset-x-0 z-[500] p-3 pointer-events-none">
        <div className="max-w-xl mx-auto pointer-events-auto rounded-2xl bg-[#0670B8] text-white shadow-2xl p-4">
          <p className="text-xs font-bold uppercase tracking-wide opacity-80 flex items-center gap-1.5">
            {!ended && state === "ok" && (
              <span className="relative flex w-2 h-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-300 opacity-75" />
                <span className="relative inline-flex rounded-full w-2 h-2 bg-sky-300" />
              </span>
            )}
            {ended ? t("Sharing ended") : t("Live location")}
          </p>
          <p className="text-lg font-extrabold leading-snug mt-0.5" data-testid="follow-title">
            {state === "loading"
              ? t("Loading…")
              : state === "missing"
                ? t("This link isn't active")
                : state === "error" && !data
                  ? t("Couldn't load the location")
                  : arrived
                    ? t("{name} has arrived{destination}", {
                        name,
                        destination: data?.destination ? ` at ${data.destination}` : "",
                      })
                    : t("{name} is on the way{destination}", {
                        name,
                        destination: data?.destination ? ` to ${data.destination}` : "",
                      })}
          </p>
          {state === "missing" && (
            <p className="text-sm opacity-90 mt-1">
              {t("The link may be mistyped, or the trip ended more than a day ago.")}
            </p>
          )}
        </div>
      </div>

      {data && (
        <div className="absolute bottom-0 inset-x-0 z-[500] pointer-events-none">
          {!following && hasFix && (
            <div className="px-3 mb-3">
              <button
                type="button"
                onClick={() => setFollowing(true)}
                className="pointer-events-auto px-4 h-11 rounded-full bg-white shadow-xl flex items-center gap-2 font-bold text-sm text-sky-700"
              >
                <LocateFixed className="w-5 h-5" /> {t("Follow")} {name.split(" ")[0]}
              </button>
            </div>
          )}
          <div className="pointer-events-auto max-w-xl mx-auto bg-white rounded-t-3xl shadow-[0_-8px_30px_rgba(0,0,0,.25)] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {!hasFix ? (
              <p className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> {t("Waiting for the first location…")}
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs font-bold text-slate-500 flex items-center justify-center gap-1">
                    <Clock className="w-3 h-3" /> {t("Arrives")}
                  </p>
                  <p
                    className="text-lg font-extrabold text-sky-700 tabular-nums"
                    data-testid="follow-eta"
                  >
                    {arrived
                      ? t("Arrived")
                      : data.eta_at
                        ? new Date(data.eta_at).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })
                        : "—"}
                  </p>
                  {!arrived && data.eta_at && (
                    <p className="text-xs text-slate-500">
                      {t("in")} {formatDuration((new Date(data.eta_at).getTime() - now) / 1000)}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 flex items-center justify-center gap-1">
                    <Flag className="w-3 h-3" /> {t("Distance left")}
                  </p>
                  <p className="text-lg font-extrabold tabular-nums">
                    {data.remaining_m != null
                      ? formatMetres(data.remaining_m).replace("Now", "0 km")
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 flex items-center justify-center gap-1">
                    <Navigation className="w-3 h-3" /> {t("Speed")}
                  </p>
                  <p className="text-lg font-extrabold tabular-nums">
                    {speedKmh != null && !ended ? `${speedKmh} km/h` : "—"}
                  </p>
                </div>
              </div>
            )}
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span className={stale && !ended ? "text-amber-700 font-semibold" : ""}>
                {data.updated_at ? t("Updated {now}", { now: ago(data.updated_at, now) }) : ""}
                {stale && !ended ? t(" · their phone may have lost signal") : ""}
              </span>
              {hasFix && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${data.lat},${data.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-sky-700 flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3" /> {t("Google Maps")}
                </a>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-400 text-center">
              {t("Shared from")}{" "}
              <Link to="/" className="underline">
                ExploreTN
              </Link>{" "}
              {t("live navigation")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
