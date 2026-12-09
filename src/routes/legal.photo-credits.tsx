import { createFileRoute, Link } from "@tanstack/react-router";
import { PHOTO_CREDITS } from "@/lib/data/photo-credits";

export const Route = createFileRoute("/legal/photo-credits")({
  head: () => ({
    meta: [
      { title: "Photo Credits — ExploreTN" },
      { name: "description", content: "Authors and licenses of the photos used across ExploreTN." },
    ],
  }),
  component: PhotoCreditsPage,
});

function PhotoCreditsPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 pt-32 pb-20">
      <h1 className="font-display text-3xl font-bold text-slate-900">Photo credits</h1>
      <p className="mt-2 text-sm text-slate-600">
        Place photos come from Wikimedia Commons under free licenses. Each one is credited to its author below, with a
        link to its source and license.
      </p>
      <ul className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {PHOTO_CREDITS.map((c) => (
          <li key={c.url + c.subject} className="flex items-center gap-4 p-3 text-xs">
            <img src={c.url} alt={c.subject} loading="lazy" className="size-14 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">{c.subject}</p>
              <p className="text-slate-600">
                Photo by {c.author} ·{" "}
                {c.licenseUrl ? (
                  <a href={c.licenseUrl} target="_blank" rel="noreferrer" className="text-sky-600 underline">
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}{" "}
                ·{" "}
                <a href={c.source} target="_blank" rel="noreferrer" className="text-sky-600 underline">
                  Source
                </a>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <Link to="/" className="mt-8 inline-block text-sm font-semibold text-sky-600">
        ← Back to ExploreTN
      </Link>
    </main>
  );
}
