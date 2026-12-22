import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Building2,
  Car,
  ChevronDown,
  Clock,
  Landmark,
  Loader2,
  MapPin,
  Mountain,
  Navigation,
  PartyPopper,
  Search,
  Sun,
  Trees,
  UtensilsCrossed,
  Umbrella,
  Waves,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  PRIMARY_HUB_ORIGINS,
  SUPPORTED_ORIGINS,
  type TravelOriginCity,
} from "@/lib/data/travel-origins";
import {
  AROUND_BANDS,
  dayPlans,
  driveTime,
  fetchRoadTable,
  HUB_KINDS,
  hubPlaces,
  shortName,
  withRoads,
  type DayPlan,
  type HubKind,
  type HubPlace,
} from "@/lib/hub-places";
import { encodeStops } from "@/lib/live-navigation";
import { placesCatalogue } from "@/lib/supabase-places-service";
import { getUserHomeLocation } from "@/lib/user-location-manager";
import { cn } from "@/lib/utils";

const KIND_ICON: Record<HubKind, LucideIcon> = {
  temples: Landmark,
  heritage: Building2,
  water: Waves,
  hills: Mountain,
  nature: Trees,
  beaches: Umbrella,
  food: UtensilsCrossed,
  fun: PartyPopper,
};
const CITY_FIRST = 24;
const BAND_FIRST = 8;
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-sky-500";

const isHub = (o: TravelOriginCity) => o.id in PRIMARY_HUB_ORIGINS;
const isDistrict = (o: TravelOriginCity) => !isHub(o) && o.canonicalName.includes("District");
const ORIGIN_TABS = [
  { key: "all", label: "All", test: () => true },
  { key: "hubs", label: "Main cities", test: isHub },
  { key: "districts", label: "Districts", test: isDistrict },
  {
    key: "towns",
    label: "Towns & places",
    test: (o: TravelOriginCity) => !isHub(o) && !isDistrict(o),
  },
] as const;

function startingHub(): string {
  const home = getUserHomeLocation().name?.toLowerCase();
  const match = Object.values(SUPPORTED_ORIGINS).find(
    (o) => o.name.toLowerCase() === home || o.id === home,
  );
  return match?.id ?? "madurai";
}

const roadText = (p: HubPlace) => `${p.measured ? "" : "about "}${Math.max(1, p.km)} km`;
const driveSearch = (origin: TravelOriginCity, stops: HubPlace[], back = false) => {
  const hub = { name: origin.name, lat: origin.latitude, lng: origin.longitude };
  const path = stops.map((p) => ({ name: p.name, lat: p.latitude, lng: p.longitude }));
  return {
    stops: encodeStops([hub, ...path, ...(back ? [hub] : [])]),
    mode: "driving" as const,
    sim: undefined,
  };
};

/** Pick a city: what is in it, what is around it and how far, and what fits in one day. */
export function RegionalTravelDiscovery({ onLeave }: { onLeave?: (() => void) | undefined }) {
  const [hubId, setHubId] = useState(startingHub);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<HubKind | "all">("all");
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState<HubPlace | null>(null);
  const cityRef = useRef<HTMLElement>(null);
  const aroundRef = useRef<HTMLElement>(null);
  const plansRef = useRef<HTMLElement>(null);

  const hub = SUPPORTED_ORIGINS[hubId] ?? PRIMARY_HUB_ORIGINS["madurai"]!;
  const hubName = shortName(hub.name);

  const catalogue = useQuery({ ...placesCatalogue, retry: 1 });
  const estimated = useMemo(() => hubPlaces(hub, catalogue.data), [hub, catalogue.data]);
  const roads = useQuery({
    queryKey: ["hub-roads", hub.id, estimated.length],
    queryFn: () => fetchRoadTable(hub, estimated),
    enabled: !catalogue.isPending,
    staleTime: Infinity,
    retry: 1,
  });
  const places = useMemo(() => withRoads(estimated, roads.data), [estimated, roads.data]);
  const plansReady = !catalogue.isPending && !roads.isPending;
  const plans = useMemo(
    () => (plansReady ? dayPlans(hub, places, roads.data) : []),
    [plansReady, hub, places, roads.data],
  );

  const q = query.trim().toLowerCase();
  const shown = places.filter(
    (p) =>
      (kind === "all" || p.kind === kind) &&
      (!q || `${p.name} ${p.area} ${p.description}`.toLowerCase().includes(q)),
  );
  const city = shown.filter((p) => p.inCity);
  const around = shown.filter((p) => !p.inCity);
  const bands = AROUND_BANDS.map((to, i) => {
    const from = i ? AROUND_BANDS[i - 1]! : 0;
    const last = i === AROUND_BANDS.length - 1;
    return {
      title: last
        ? `More than ${from} km away`
        : from
          ? `${from} to ${to} km away`
          : `Within ${to} km`,
      places: around.filter((p) => p.km > from || !from).filter((p) => last || p.km <= to),
    };
  }).filter((b) => b.places.length);
  const kinds = HUB_KINDS.filter(([k]) => places.some((p) => p.kind === k));

  const choose = (id: string) => {
    setHubId(id);
    setKind("all");
    setQuery("");
    setPicking(false);
  };
  const jump = (ref: typeof cityRef) =>
    ref.current?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  const card = (p: HubPlace) => <PlaceCard key={p.id} place={p} onOpen={() => setOpen(p)} />;

  return (
    <div className="mx-auto max-w-[1500px] space-y-8 pb-24 sm:pb-10 text-slate-800">
      <header className="rounded-3xl border border-sky-100 bg-gradient-to-b from-sky-50 to-white p-4 sm:p-6">
        <p className="text-sm font-semibold text-sky-700">Where are you going?</p>
        <button
          type="button"
          onClick={() => setPicking(true)}
          className={cn(
            "mt-1 inline-flex max-w-full items-center gap-2 rounded-xl text-left font-display text-2xl font-extrabold text-slate-900 hover:text-sky-700",
            FOCUS,
          )}
          aria-label={`${hubName}. Change city`}
        >
          <MapPin className="size-6 shrink-0 text-sky-600" aria-hidden="true" />
          <span className="truncate">{hubName}</span>
          <span className="flex shrink-0 items-center gap-1 rounded-full border border-sky-200 bg-white px-3 py-1 font-sans text-sm font-semibold text-sky-700">
            Change <ChevronDown className="size-4" aria-hidden="true" />
          </span>
        </button>
        <p className="mt-1 max-w-3xl text-base text-slate-600">{hub.tagline}</p>

        <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
          {Object.values(PRIMARY_HUB_ORIGINS).map((o) => (
            <Chip key={o.id} active={o.id === hub.id} onClick={() => choose(o.id)}>
              {o.name}
            </Chip>
          ))}
          <Chip onClick={() => setPicking(true)}>More places</Chip>
        </div>

        <nav aria-label="Sections" className="mt-4 grid gap-2 sm:grid-cols-3">
          <JumpTile
            icon={MapPin}
            title={`In ${hubName}`}
            text={`${city.length} places inside the city`}
            onClick={() => jump(cityRef)}
          />
          <JumpTile
            icon={Navigation}
            title={`Around ${hubName}`}
            text={`${around.length} places outside, with km`}
            onClick={() => jump(aroundRef)}
          />
          <JumpTile
            icon={Sun}
            title="One-day plans"
            text={plansReady ? `${plans.length} ready to follow` : "Working out drive times…"}
            onClick={() => jump(plansRef)}
          />
        </nav>
      </header>

      <div className="space-y-3">
        <div className="relative">
          <Search
            className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={`Search places in and around ${hubName}`}
            placeholder={`Search in and around ${hubName}`}
            className="h-12 w-full rounded-full border border-slate-200 bg-white pl-11 pr-4 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-200"
          />
        </div>
        <div
          role="group"
          aria-label="Kind of place"
          className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]"
        >
          <Chip active={kind === "all"} onClick={() => setKind("all")}>
            Everything
          </Chip>
          {kinds.map(([k, label]) => {
            const Icon = KIND_ICON[k];
            return (
              <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
                <Icon className="size-4" aria-hidden="true" /> {label}
              </Chip>
            );
          })}
        </div>
        {catalogue.isPending && (
          <p role="status" className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading more places…
          </p>
        )}
        {catalogue.isError && (
          <p role="alert" className="text-sm text-slate-600">
            Some places did not load.{" "}
            <button
              type="button"
              onClick={() => catalogue.refetch()}
              className={cn("font-semibold text-sky-700 underline", FOCUS)}
            >
              Try again
            </button>
          </p>
        )}
      </div>

      <section ref={cityRef} aria-labelledby="hub-city" className="scroll-mt-4">
        <SectionTitle
          id="hub-city"
          title={`In ${hubName}`}
          count={city.length}
          text="Inside the city and close by. Nearest to the centre first."
        />
        {city.length ? (
          <MoreGrid
            key={`${hub.id}-${kind}`}
            places={city}
            first={CITY_FIRST}
            all={!!q}
            card={card}
          />
        ) : (
          <Empty>
            {q || kind !== "all"
              ? `Nothing in ${hubName} matches. Look around ${hubName} below, or clear the filter.`
              : `We have no places inside ${hubName} yet. See what is around it below.`}
          </Empty>
        )}
      </section>

      <section ref={aroundRef} aria-labelledby="hub-around" className="scroll-mt-4">
        <SectionTitle
          id="hub-around"
          title={`Around ${hubName}`}
          count={around.length}
          text={`Outside the city. Distances are by road from the centre of ${hubName}.`}
        />
        {bands.length ? (
          <div className="space-y-7">
            {bands.map((b) => (
              <div key={`${hub.id}-${kind}-${b.title}`}>
                <h4 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                  <Car className="size-5 text-sky-600" aria-hidden="true" />
                  {b.title}
                  <span className="text-sm font-semibold text-slate-500">{b.places.length}</span>
                </h4>
                <MoreGrid places={b.places} first={BAND_FIRST} all={false} card={card} />
              </div>
            ))}
          </div>
        ) : (
          <Empty>Nothing around {hubName} matches. Try another word or kind of place.</Empty>
        )}
      </section>

      <section ref={plansRef} aria-labelledby="hub-plans" className="scroll-mt-4">
        <SectionTitle
          id="hub-plans"
          title="What you can see in one day"
          text={`Each plan starts and ends in ${hubName}. Drive time is without stops or traffic. Many temples close from about noon to 4 PM, so check before you go.`}
        />
        {!plansReady ? (
          <div
            role="status"
            aria-label="Working out drive times"
            className="grid gap-4 lg:grid-cols-2"
          >
            {[0, 1].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-sky-50" />
            ))}
          </div>
        ) : plans.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                hub={hub}
                exact={!!roads.data}
                onOpen={setOpen}
                onLeave={onLeave}
              />
            ))}
          </div>
        ) : (
          <Empty>We do not have enough places near {hubName} for a one-day plan yet.</Empty>
        )}
      </section>

      {picking && (
        <HubPicker current={hub.id} onChoose={choose} onClose={() => setPicking(false)} />
      )}
      {open && (
        <PlaceDialog place={open} hub={hub} onClose={() => setOpen(null)} onLeave={onLeave} />
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors",
        FOCUS,
        active
          ? "border-sky-700 bg-sky-700 text-white"
          : "border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50",
      )}
    >
      {children}
    </button>
  );
}

function JumpTile({
  icon: Icon,
  title,
  text,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-sky-100 bg-white p-3 text-left transition-colors hover:border-sky-300 hover:bg-sky-50",
        FOCUS,
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-700">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-base font-bold text-slate-900">{title}</span>
        <span className="block text-sm text-slate-600">{text}</span>
      </span>
    </button>
  );
}

function SectionTitle({
  id,
  title,
  count,
  text,
}: {
  id: string;
  title: string;
  count?: number;
  text: string;
}) {
  return (
    <div className="mb-4">
      <h3 id={id} className="font-display text-h3 font-extrabold text-slate-900">
        {title}
        {count !== undefined && (
          <span className="ml-2 rounded-full bg-sky-100 px-2.5 py-0.5 align-middle font-sans text-sm font-bold text-sky-800">
            {count}
          </span>
        )}
      </h3>
      <p className="mt-1 max-w-3xl text-sm text-slate-600">{text}</p>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-sky-200 bg-sky-50/60 p-6 text-base text-slate-600">
      {children}
    </p>
  );
}

function MoreGrid({
  places,
  first,
  all,
  card,
}: {
  places: HubPlace[];
  first: number;
  all: boolean;
  card: (p: HubPlace) => ReactNode;
}) {
  const [more, setMore] = useState(false);
  const visible = more || all ? places : places.slice(0, first);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map(card)}
      </div>
      {visible.length < places.length && (
        <button
          type="button"
          onClick={() => setMore(true)}
          className={cn(
            "mt-4 min-h-11 rounded-full border border-sky-200 bg-white px-5 text-sm font-bold text-sky-700 hover:bg-sky-50",
            FOCUS,
          )}
        >
          Show all {places.length}
        </button>
      )}
    </>
  );
}

/** The place's own photo, or a plain tile when there is none or it fails to load. */
function PlacePhoto({ place, className }: { place: HubPlace; className?: string }) {
  const [failed, setFailed] = useState(false);
  const Icon = KIND_ICON[place.kind];
  if (!place.photo || failed)
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-1 bg-gradient-to-b from-sky-100 to-sky-50 text-sky-700",
          className,
        )}
      >
        <Icon className="size-8" aria-hidden="true" />
        <span className="px-1 text-center text-caption font-semibold">Photo coming soon</span>
      </div>
    );
  return (
    <img
      src={place.photo}
      alt={place.name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}

function PlaceCard({ place, onOpen }: { place: HubPlace; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group flex overflow-hidden rounded-2xl border border-slate-200 sm:flex-col bg-white text-left transition hover:border-sky-300 hover:shadow-md",
        FOCUS,
      )}
    >
      <PlacePhoto
        key={place.photo}
        place={place}
        className="min-h-28 w-28 shrink-0 sm:aspect-[16/10] sm:min-h-0 sm:w-full"
      />
      <span className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <span className="line-clamp-2 text-base font-bold leading-snug text-slate-900 group-hover:text-sky-700">
          {place.name}
        </span>
        <span className="mt-1 text-sm text-slate-500">{place.area}</span>
        <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-sky-800">
          <span className="flex items-center gap-1.5">
            <Navigation className="size-4" aria-hidden="true" /> {roadText(place)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden="true" /> {driveTime(place.minutes)}
          </span>
        </span>
      </span>
    </button>
  );
}

function PlanCard({
  plan,
  hub,
  exact,
  onOpen,
  onLeave,
}: {
  plan: DayPlan;
  hub: TravelOriginCity;
  exact: boolean;
  onOpen: (p: HubPlace) => void;
  onLeave?: (() => void) | undefined;
}) {
  return (
    <article className="flex flex-col rounded-2xl border border-sky-100 bg-white p-4 sm:p-5">
      <h4 className="text-lg font-bold text-slate-900">{plan.title}</h4>
      <p className="mt-1 text-sm font-semibold text-sky-800">
        {exact ? "" : "About "}
        {plan.totalKm} km in all, {driveTime(plan.driveMinutes)} of driving
      </p>
      <ol className="mt-4 flex-1 space-y-3">
        {plan.stops.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onOpen(p)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-xl text-left hover:bg-sky-50",
                FOCUS,
              )}
            >
              <PlacePhoto key={p.photo} place={p} className="h-16 w-24 shrink-0 rounded-xl" />
              <span className="min-w-0">
                <span className="line-clamp-2 text-base font-semibold leading-snug text-slate-900 group-hover:text-sky-700">
                  {i + 1}. {p.name}
                </span>
                <span className="text-sm text-slate-500">
                  {roadText(p)} from {shortName(hub.name)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <Link
        to="/drive"
        search={driveSearch(hub, plan.stops, true)}
        onClick={onLeave}
        className={cn(
          "mt-5 flex min-h-11 items-center justify-center gap-2 rounded-full bg-sky-700 px-5 text-sm font-bold text-white hover:bg-sky-800",
          FOCUS,
        )}
      >
        <Car className="size-4" aria-hidden="true" /> See this route on the map
      </Link>
    </article>
  );
}

/** Closes on Escape without closing the popup underneath, and takes the focus while open. */
function Dialog({
  label,
  onClose,
  className,
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    (box.current?.querySelector<HTMLElement>("input") ?? box.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close.current();
      }
      if (e.key !== "Tab" || !box.current) return;
      const items = [...box.current.querySelectorAll<HTMLElement>("button, a[href], input")];
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      const inside = box.current.contains(document.activeElement);
      e.stopPropagation(); // the popup underneath has its own Tab loop
      if (!inside || document.activeElement === edge || document.activeElement === box.current) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0])?.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      before?.focus();
    };
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:rounded-3xl",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

function CloseButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-700",
        FOCUS,
        className,
      )}
    >
      <X className="size-5" aria-hidden="true" />
    </button>
  );
}

function HubPicker({
  current,
  onChoose,
  onClose,
}: {
  current: string;
  onChoose: (id: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<(typeof ORIGIN_TABS)[number]["key"]>("all");
  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const test = ORIGIN_TABS.find((t) => t.key === tab)!.test;
    return Object.values(SUPPORTED_ORIGINS)
      .filter(
        (o) =>
          test(o) &&
          (!q || `${o.name} ${o.canonicalName} ${o.popularRegions[0]}`.toLowerCase().includes(q)),
      )
      .sort((a, b) => Number(isHub(b)) - Number(isHub(a)) || a.name.localeCompare(b.name));
  }, [search, tab]);

  return (
    <Dialog label="Choose a city" onClose={onClose} className="max-w-xl">
      <div className="space-y-3 border-b border-sky-100 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-h3 font-extrabold text-slate-900">
            Where are you going?
          </h3>
          <CloseButton onClick={onClose} />
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search a city, district or town"
          placeholder="Search a city, district or town"
          className="h-12 w-full rounded-full border border-slate-200 bg-white px-5 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-200"
        />
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
          {ORIGIN_TABS.map((t) => (
            <Chip key={t.key} active={tab === t.key} onClick={() => setTab(t.key)}>
              {t.label}
            </Chip>
          ))}
        </div>
      </div>
      <ul className="flex-1 overflow-y-auto p-2 sm:p-3">
        {list.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              onClick={() => onChoose(o.id)}
              aria-current={o.id === current || undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-sky-50",
                FOCUS,
                o.id === current && "bg-sky-100",
              )}
            >
              <MapPin className="size-5 shrink-0 text-sky-600" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate text-base font-semibold text-slate-900">
                  {o.name}
                </span>
                <span className="block truncate text-sm text-slate-500">{o.tagline}</span>
              </span>
            </button>
          </li>
        ))}
        {!list.length && (
          <li className="p-6 text-center text-base text-slate-600">
            No place matches "{search}". Try a bigger town nearby.
          </li>
        )}
      </ul>
    </Dialog>
  );
}

function PlaceDialog({
  place,
  hub,
  onClose,
  onLeave,
}: {
  place: HubPlace;
  hub: TravelOriginCity;
  onClose: () => void;
  onLeave?: (() => void) | undefined;
}) {
  return (
    <Dialog label={place.name} onClose={onClose} className="max-w-xl">
      <CloseButton onClick={onClose} className="absolute right-3 top-3 z-10" />
      <div className="overflow-y-auto">
        <PlacePhoto place={place} className="aspect-[16/9] w-full" />
        <div className="space-y-3 p-5 sm:p-6">
          <div>
            <h3 className="font-display text-h3 font-extrabold text-slate-900">{place.name}</h3>
            <p className="text-sm text-slate-500">{place.area}</p>
          </div>
          <p className="text-base font-semibold text-sky-800">
            {roadText(place)} from the centre of {shortName(hub.name)}, {driveTime(place.minutes)}{" "}
            by car
          </p>
          {place.description && <p className="text-base text-slate-700">{place.description}</p>}
          <Link
            to="/drive"
            search={driveSearch(hub, [place])}
            onClick={onLeave}
            className={cn(
              "flex min-h-11 items-center justify-center gap-2 rounded-full bg-sky-700 px-5 text-sm font-bold text-white hover:bg-sky-800",
              FOCUS,
            )}
          >
            <Navigation className="size-4" aria-hidden="true" /> Directions from{" "}
            {shortName(hub.name)}
          </Link>
        </div>
      </div>
    </Dialog>
  );
}
