import { Link } from "@tanstack/react-router";
import { BedDouble, Bus, Route as RouteIcon, TrainFront } from "lucide-react";
import { GuideSection, LINK } from "@/components/site/guide-parts";
import { SaveOffline } from "@/components/site/save-offline";
import type { Place } from "@/data/places";
import { useLang, useT } from "@/hooks/use-lang";
import type { publishedHours } from "@/lib/published-hours";
import type { NearStation } from "@/lib/rail-station";

export type VisitFacts = {
  hours: ReturnType<typeof publishedHours>;
  station: NearStation | undefined;
  trails: { slug: string; title: string }[];
};

/** Bus, train and stays for a place. Times and prices are left to the services that run them. */
export function GettingThere({ place, visit }: { place: Place; visit: VisitFacts }) {
  const t = useT();
  const { lang } = useLang();
  const { station, trails } = visit;
  const at = `${place.latitude},${place.longitude}`;
  const out = (href: string, text: string) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex min-h-11 items-center font-semibold ${LINK}`}
    >
      {t(text)}
    </a>
  );
  return (
    <GuideSection id="getting-there" title={t("Bus, train and stays")}>
      <ul className="grid gap-5 sm:grid-cols-3">
        {station && (
          <li>
            <p className="flex items-center gap-2 font-semibold">
              <TrainFront className="size-5 text-[#0670B8]" aria-hidden /> {t("Nearest station")}
            </p>
            <p className="mt-1 text-slate-700">
              {(lang === "ta" && station.nameTa) || station.name} ({station.code}) ·{" "}
              {station.km < 1
                ? t("Less than 1 km")
                : t("{km} km in a straight line", { km: Math.round(station.km) })}
            </p>
            {out("https://www.irctc.co.in/", "Book a train (IRCTC)")}
          </li>
        )}
        <li>
          <p className="flex items-center gap-2 font-semibold">
            <Bus className="size-5 text-[#0670B8]" aria-hidden /> {t("By bus")}
          </p>
          <p className="mt-1 text-slate-700">
            {t("See the next buses and trains from where you are.")}
          </p>
          <p className="flex flex-wrap gap-x-4">
            {out(
              `https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=${at}`,
              "Bus and train times",
            )}
            {out("https://www.tnstc.in/", "Book a bus (TNSTC)")}
          </p>
        </li>
        <li>
          <p className="flex items-center gap-2 font-semibold">
            <BedDouble className="size-5 text-[#0670B8]" aria-hidden /> {t("Stays nearby")}
          </p>
          <p className="mt-1 text-slate-700">
            {t("Hotels and lodges on the map. We take no commission.")}
          </p>
          {out(
            `https://www.google.com/maps/search/${encodeURIComponent("hotels and lodges")}/@${at},14z`,
            "See stays on the map",
          )}
        </li>
      </ul>
      {trails.length > 0 && (
        <ul className="mt-5 space-y-1">
          {trails.map((x) => (
            <li key={x.slug}>
              <Link
                to="/trails/$slug"
                params={{ slug: x.slug }}
                className={`inline-flex min-h-11 items-center gap-2 font-semibold ${LINK}`}
              >
                <RouteIcon className="size-4" aria-hidden />
                {t("Part of: {trail}", { trail: x.title })}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <SaveOffline className="mt-4" />
    </GuideSection>
  );
}
