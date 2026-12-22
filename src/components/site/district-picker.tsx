import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { useT } from "@/hooks/use-lang";
import { DISTRICT_DETAILS, getDistrictBySlug, shortDistrictName } from "@/lib/data/districts";

/** All 38 districts; each opens its own page. */
export function DistrictPicker() {
  const t = useT();
  const [text, setText] = useState("");
  const q = text.trim().toLowerCase();
  const found = DISTRICT_DETAILS.filter((d) =>
    [d.name, t(shortDistrictName(d.name)), d.hq].some((name) => name.toLowerCase().includes(q)),
  ).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section aria-labelledby="by-district">
      <h3 id="by-district" className="font-display text-h2 font-bold text-slate-900">
        {t("Explore by district")}
      </h3>
      <p className="mt-1 text-body text-slate-600">
        {t("Pick a district to see its history, places, map, season and festivals.")}
      </p>
      <div className="relative mt-4 max-w-sm">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500"
          aria-hidden
        />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={t("Search districts")}
          placeholder={t("Search districts")}
          className="h-11 w-full rounded-full border border-slate-300 bg-white pl-10 pr-3 text-base"
        />
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {found.map((d) => (
          <li key={d.slug}>
            <Link
              to="/districts/$districtSlug"
              params={{ districtSlug: d.slug }}
              className="card-depth group relative flex h-36 items-end overflow-hidden rounded-2xl bg-slate-900 sm:h-44"
            >
              <SafeImage
                src={getDistrictBySlug(d.slug)?.heroImage}
                alt=""
                category="heritage"
                className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-slate-950/85 to-transparent" />
              <span className="relative p-3 text-base font-bold text-white">
                {t(shortDistrictName(d.name))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!found.length && (
        <p className="py-10">{t("No place matches. Try another word or district.")}</p>
      )}
    </section>
  );
}
