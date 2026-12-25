import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Bus,
  CalendarCheck,
  Crown,
  MapPinned,
  Plane,
  Sparkles,
  TrainFront,
} from "lucide-react";
import { FOCUS, LINK } from "@/components/site/guide-parts";
import { useLang, useT } from "@/hooks/use-lang";
import type { DistrictFacts } from "@/lib/data/district-facts";
import type { DistrictIntro as Intro } from "@/lib/data/district-intros";
import { pleasantMonths } from "@/lib/pleasant-months";

const CARD = "rounded-3xl border border-sky-100 p-5 sm:p-6";

/** What comes before the places on a district page. Parts without a source are not shown. */
export function DistrictIntro({
  name,
  facts,
  intro,
  city,
}: {
  name: string;
  facts: DistrictFacts;
  intro: Intro | undefined;
  /** Slug of the city guide for this district's main city, when there is one. */
  city: string | undefined;
}) {
  const t = useT();
  const { lang } = useLang();
  const month = (i: number) =>
    new Date(2026, i, 1).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { month: "long" });
  const good = facts.climate ? pleasantMonths(facts.climate) : [];
  const reach = [
    [TrainFront, "By train", intro?.reach?.rail],
    [Plane, "By air", intro?.reach?.air],
    [Bus, "By road", intro?.reach?.road],
  ] as const;
  const famous = [...new Set([...facts.famousFor, ...(intro?.famousFor ?? [])])];
  const sources = [
    { label: `Wikipedia: ${name} district`, url: facts.source },
    ...(intro?.sources ?? []).filter((s) => s.url !== facts.source),
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-6">
      <Part icon={<Crown />} title={t("History")} className={`${CARD} bg-sky-50/70 lg:col-span-4`}>
        <p className="max-w-[70ch] text-article text-slate-700">{facts.history}</p>
        {intro?.rulers && (
          <>
            <h4 className="mt-5 text-sm font-bold text-[#0670B8]">{t("Who ruled here")}</h4>
            <p className="mt-1 max-w-[70ch] text-body text-slate-700">{intro.rulers}</p>
          </>
        )}
        {facts.formed && (
          <p className="mt-5 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-sky-200">
            {t("District formed in {year}", { year: String(facts.formed) })}
          </p>
        )}
      </Part>
      <Part icon={<Sparkles />} title={t("Famous for")} className={`${CARD} lg:col-span-2`}>
        <ul className="divide-y divide-sky-100">
          {famous.map((f) => (
            <li key={f} className="py-2.5 text-body font-semibold first:pt-0">
              {f}
            </li>
          ))}
        </ul>
      </Part>
      {intro?.towns && (
        <Part icon={<MapPinned />} title={t("Main towns")} className={`${CARD} lg:col-span-2`}>
          <ul className="flex flex-wrap gap-2">
            {intro.towns.map((town) => (
              <li key={town} className="rounded-full bg-sky-50 px-3 py-1.5 text-sm font-semibold">
                {t(town)}
              </li>
            ))}
          </ul>
        </Part>
      )}
      {good.length > 0 && (
        <Part icon={<CalendarCheck />} title={t("Best season")} className={`${CARD} lg:col-span-2`}>
          <p className="text-body font-semibold">{good.map(month).join(", ")}</p>
          <p className="mt-1 text-sm text-slate-600">
            {t("These months are dry with days below 33°C.")}{" "}
            <a href="#season" className={LINK}>
              {t("Month by month")}
            </a>
          </p>
        </Part>
      )}
      {intro?.reach && (
        <Part
          icon={<Bus />}
          title={t("How to reach")}
          className={`${CARD} ${intro.towns && good.length ? "lg:col-span-2" : "lg:col-span-4"}`}
        >
          <dl className="space-y-3">
            {reach.map(
              ([Icon, label, text]) =>
                text && (
                  <div key={label}>
                    <dt className="flex items-center gap-2 text-sm font-bold text-[#0670B8]">
                      <Icon className="size-4" aria-hidden /> {t(label)}
                    </dt>
                    <dd className="mt-0.5 text-sm text-slate-700">{text}</dd>
                  </div>
                ),
            )}
          </dl>
        </Part>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 lg:col-span-6">
        {city && (
          <Link
            to="/city/$slug"
            params={{ slug: city }}
            className={`mr-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-button font-bold text-primary-foreground hover:bg-primary/90 ${FOCUS}`}
          >
            {t("Open the city guide")} <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
        <span className="text-caption text-slate-600">{t("Sources")}:</span>
        {sources.map((s) => (
          <a
            key={s.url}
            href={s.url}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex min-h-11 items-center gap-1 text-caption ${LINK}`}
          >
            {t(s.label)} <ArrowUpRight className="size-3" aria-hidden />
          </a>
        ))}
      </div>
    </div>
  );
}

function Part({
  icon,
  title,
  className,
  children,
}: {
  icon: ReactNode;
  title: string;
  className: string;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <section className={className}>
      <h3 className="mb-3 flex items-center gap-2 text-h3 font-bold [&_svg]:size-5 [&_svg]:text-[#0670B8]">
        {icon} {t(title)}
      </h3>
      {children}
    </section>
  );
}
