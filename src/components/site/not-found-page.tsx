import { useT } from "@/hooks/use-lang";
import { Link } from "@tanstack/react-router";
import { Map as MapIcon, MapPin, Search } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";

/** The friendly 404 used by the whole site. `title` names what was missing, e.g. "Place not found". */
export function NotFoundPage({ title = "Page not found" }: { title?: string }) {
  const t = useT();
  return (
    <AppShell>
      <div className="mx-auto max-w-xl px-4 pb-24 pt-36 text-center">
        <p className="text-sm font-semibold text-slate-600">404</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">{t(title)}</h1>
        <p className="mt-3 text-slate-600">
          {t(
            "We don't have a page here. It may be spelled differently, or we haven't added it yet.",
          )}
        </p>
        <form action="/places" method="get" role="search" className="mt-6 flex gap-2">
          <label htmlFor="nf-search" className="sr-only">
            {t("Search for a town or place")}
          </label>
          <input
            id="nf-search"
            name="q"
            type="search"
            required
            maxLength={80}
            placeholder={t("Search for a town or place")}
            className="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          />
          <button
            type="submit"
            aria-label={t("Search")}
            className="grid size-12 shrink-0 place-items-center rounded-xl bg-sky-700 text-white hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            <Search className="size-5" aria-hidden />
          </button>
        </form>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            to="/places"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 px-5 font-semibold text-sky-800 hover:bg-sky-50"
          >
            <MapPin className="size-4" aria-hidden /> {t("Places")}
          </Link>
          <Link
            to="/map"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 px-5 font-semibold text-sky-800 hover:bg-sky-50"
          >
            <MapIcon className="size-4" aria-hidden /> {t("Map")}
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

/** Head for a missing page, so the tab and search engines both see it as not found. */
export const notFoundHead = (title: string) => ({
  meta: [{ title: `${title} — ExploreTN` }, { name: "robots", content: "noindex" }],
});
