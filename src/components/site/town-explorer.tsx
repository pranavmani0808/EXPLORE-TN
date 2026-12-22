import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Navigation, Search } from "lucide-react";
import heroImg from "@/assets/thanjavur-temple-gateway.jpg";
import { SafeImage } from "@/components/ui/safe-image";
import { useLang, useT } from "@/hooks/use-lang";
import { DISTRICT_DETAILS } from "@/lib/data/districts";
import { placesCatalogue } from "@/lib/supabase-places-service";
import { knownTown, matchTown, placesInTown, QUICK_PICKS, type TownPlace } from "@/lib/town-places";

const DEFAULT_TOWN = "Madurai";
const SHOWN = 8;
const RISE =
  "animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-300 motion-reduce:animate-none";

/** Home page hero: type or pick a town and see the places worth visiting there. */
export function TownExplorer({ town: picked }: { town?: string }) {
  const navigate = useNavigate();
  const { lang } = useLang();
  const t = useT();
  const ta = lang === "ta";
  const [text, setText] = useState(picked ?? "");
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const asked = picked ?? DEFAULT_TOWN;

  useEffect(() => setText(picked ?? ""), [picked]);

  const known = knownTown(asked);
  const match = useQuery({
    queryKey: ["town", asked.toLowerCase()],
    queryFn: () => matchTown(asked),
    enabled: !known,
    staleTime: Infinity,
  });
  const town = known ?? match.data?.town ?? null;
  // The full catalogue is 39 requests, so the first visit shows the built-in places only.
  const catalogue = useQuery({ ...placesCatalogue, enabled: !!picked && !!town });

  const loading = (!known && match.isPending) || (!!picked && !!town && catalogue.isPending);
  const places = town && !loading ? placesInTown(town, catalogue.data) : [];
  const nearest = town && !loading && !places.length ? placesInTown(town, catalogue.data, 80) : [];

  const show = (name: string) => {
    setText(name);
    navigate({ to: "/", search: { town: name }, replace: true, resetScroll: false });
    const results = resultsRef.current;
    if (results && results.getBoundingClientRect().top > window.innerHeight * 0.6)
      results.scrollIntoView({ block: "start" });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const name = text.trim();
    if (name) show(name);
    else inputRef.current?.focus();
  };

  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-10 pt-28 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:pb-14 lg:pt-32">
        <div className={RISE} lang={lang}>
          <h1 className="font-display text-h1 font-extrabold text-balance text-foreground">
            {ta ? "தமிழ்நாட்டில் எங்கே போகிறீர்கள்?" : "Where in Tamil\u00a0Nadu are you going?"}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-foreground/80">
            {ta
              ? "ஊரைச் சொல்லுங்கள். அங்கே பார்க்க வேண்டிய இடங்களைக் காட்டுகிறோம்."
              : "Tell us the town. We show you the areas worth visiting there."}
          </p>
          <p className="mt-2 text-base font-semibold text-primary">
            {ta
              ? "பயன்படுத்த இலவசம். பேக்கேஜ்கள் இல்லை, முன்பதிவுக் கட்டணம் இல்லை."
              : "Free to use. No packages, no booking charges."}
          </p>

          <form
            onSubmit={onSubmit}
            role="search"
            className="mt-6 flex max-w-xl gap-2 max-sm:flex-col"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                ref={inputRef}
                type="search"
                name="town"
                list="hero-towns"
                autoComplete="off"
                maxLength={80}
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label={ta ? "ஊர்" : "Town"}
                placeholder={ta ? "ஊரின் பெயர்" : "Type a town"}
                className="h-13 w-full rounded-xl border border-input bg-white pl-12 pr-4 text-base text-foreground shadow-sm placeholder:text-muted-foreground"
              />
              <datalist id="hero-towns">
                {DISTRICT_DETAILS.map((d) => (
                  <option key={d.slug} value={d.hq} />
                ))}
              </datalist>
            </div>
            <button
              type="submit"
              className="h-13 shrink-0 cursor-pointer rounded-xl bg-gold px-6 text-base font-bold text-gold-foreground shadow-sm transition hover:brightness-95 active:translate-y-px"
            >
              {ta ? "இடங்களைக் காட்டு" : "Show places"}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_PICKS.map((q) => (
              <button
                key={q.town}
                type="button"
                onClick={() => show(q.town)}
                aria-pressed={asked.toLowerCase() === q.town.toLowerCase()}
                className="min-h-11 cursor-pointer rounded-full border border-border bg-white px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-secondary-foreground"
              >
                {ta ? q.ta : q.town}
              </button>
            ))}
          </div>
        </div>

        <figure className={RISE}>
          <img
            src={heroImg}
            alt={t("Carved gateway tower of the Thanjavur Big Temple")}
            width={1600}
            height={1200}
            fetchPriority="high"
            className="aspect-[16/10] w-full rounded-3xl object-cover object-top shadow-[0_24px_60px_rgb(11_27_51/0.18)] lg:aspect-[4/3]"
          />
          <figcaption className="mt-2">
            <Link
              to="/legal/photo-credits"
              className="text-xs text-muted-foreground hover:text-primary hover:underline"
            >
              {t("Thanjavur Big Temple, around 1010 CE · Photo: Sarath1989, CC BY-SA 4.0")}
            </Link>
          </figcaption>
        </figure>
      </section>

      <section
        ref={resultsRef}
        aria-labelledby="town-places-title"
        aria-busy={loading}
        className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-14 sm:px-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <h2
            id="town-places-title"
            aria-live="polite"
            className="font-display text-h2 font-bold text-foreground"
          >
            {town || loading
              ? t("Places to visit in {town}", { town: town ? t(town.name) : asked })
              : t('We could not find "{town}"', { town: asked })}
          </h2>
          {places.length > 0 && (
            <Link
              to="/places"
              search={{ q: town!.name }}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              {t("See more in {town}", { town: t(town!.name) })}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>

        {loading ? (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
            {Array.from({ length: 4 }, (_, i) => (
              <li
                key={i}
                className="h-72 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"
              />
            ))}
          </ul>
        ) : places.length ? (
          <PlaceCards key={town!.name} places={places} town={town!.name} />
        ) : (
          <div className="mt-4">
            <p className="max-w-2xl text-base text-foreground/80">
              {town
                ? nearest.length
                  ? t("We have no places listed within 25 km of {town} yet. These are the nearest ones we have.", { town: t(town.name) })
                  : t("We have no places listed near {town} yet. Try a bigger town nearby.", { town: t(town.name) })
                : t("Check the spelling, or try the nearest bigger town.")}
            </p>
            {!town && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {match.data && "suggestions" in match.data && match.data.suggestions.length
                    ? t("Did you mean")
                    : t("Popular towns")}
                </span>
                {(match.data && "suggestions" in match.data && match.data.suggestions.length
                  ? match.data.suggestions
                  : QUICK_PICKS.map((q) => q.town)
                ).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => show(name)}
                    className="min-h-11 cursor-pointer rounded-full border border-border bg-white px-4 text-sm font-semibold text-primary transition-colors hover:border-primary"
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            {town && nearest.length > 0 && (
              <PlaceCards key={town.name} places={nearest.slice(0, 4)} town={town.name} />
            )}
          </div>
        )}

        {(places.length > 0 || nearest.length > 0) && (
          <p className="mt-5 text-xs text-muted-foreground">
            {t("Photos from Wikimedia Commons.")}{" "}
            <Link to="/legal/photo-credits" className="underline hover:text-primary">
              {t("Photo credits")}
            </Link>
          </p>
        )}
      </section>
    </>
  );
}

function PlaceCards({ places, town }: { places: TownPlace[]; town: string }) {
  const t = useT();
  return (
    <ul className="mt-5 grid gap-5 max-sm:[&>li:nth-child(n+5)]:hidden sm:grid-cols-2 lg:grid-cols-4">
      {places.slice(0, SHOWN).map((p, i) => (
        <li
          key={`${p.name}-${p.latitude}`}
          className={RISE}
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <article className="card-depth relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white">
            <SafeImage src={p.image} category={p.category} alt="" className="aspect-[4/3] w-full object-cover" />
            <div className="flex flex-1 flex-col p-4">
              <h3 className="font-display text-lg font-bold leading-snug text-foreground">
                {p.name}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {p.distanceKm < 1
                  ? t("Less than 1 km from the centre of {town}", { town: t(town) })
                  : t("About {km} km from the centre of {town}", { km: p.distanceKm, town: t(town) })}
              </p>
              <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{p.text}</p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                <Link
                  to="/place/$slug"
                  params={{ slug: p.slug }}
                  aria-label={t("View {name}", { name: p.name })}
                  // The link covers the whole card.
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-primary after:absolute after:inset-0 after:rounded-2xl"
                >
                  {t("View place")}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t("Directions to {name} (opens Google Maps)", { name: p.name })}
                  className="relative z-10 grid size-11 place-items-center rounded-full text-primary hover:bg-secondary"
                >
                  <Navigation className="size-4" aria-hidden />
                </a>
              </div>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
