import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useT } from "@/hooks/use-lang";
import { PHOTO_CREDITS } from "@/lib/data/photo-credits";
import { isAiIllustration, photoUrl } from "@/lib/place-photos";
import { placesCatalogue } from "@/lib/supabase-places-service";

export const Route = createFileRoute("/legal/photo-credits")({
  head: () => ({
    meta: [
      { title: "Photo Credits — ExploreTN" },
      { name: "description", content: "Authors and licenses of the photos used across ExploreTN." },
    ],
  }),
  component: PhotoCreditsPage,
});

const fileOf = (source: string) => decodeURIComponent(source.split("/").pop() ?? source);

function PhotoCreditsPage() {
  const t = useT();
  const catalogue = useQuery(placesCatalogue);
  const stored = (catalogue.data ?? []).flatMap((s) =>
    s.photoCredit && s.image && !isAiIllustration(s.image)
      ? [{ ...s.photoCredit, subject: s.name, url: photoUrl(s.image), licenseUrl: undefined }]
      : [],
  );
  // The database comes first. The list in the code still covers photos of places that are not in it.
  const inDatabase = new Set(stored.map((c) => fileOf(c.source).toLowerCase()));
  const rawCredits = [...stored, ...PHOTO_CREDITS.filter((c) => !inDatabase.has(fileOf(c.source).toLowerCase()))];
  const seenCredits = new Set<string>();
  const credits = rawCredits.filter((c) => {
    const k = `${photoUrl(c.url)}::${c.subject}`;
    if (seenCredits.has(k)) return false;
    seenCredits.add(k);
    return true;
  });

  return (
    <main className="mx-auto max-w-5xl px-4 pt-32 pb-20">
      <h1 className="font-display text-3xl font-bold text-slate-900">{t("Photo credits")}</h1>
      <p className="mt-2 text-sm text-slate-600">
        {t("Place photos come from Wikimedia Commons under free licenses. Each one is credited to its author below, with a link to its source and license.")}
      </p>
      <ul className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {credits.map((c) => (
          <li key={`${photoUrl(c.url)}::${c.subject}`} className="flex items-center gap-4 p-3 text-xs">
            <img
              src={photoUrl(c.url)}
              alt=""
              loading="lazy"
              className="size-14 shrink-0 rounded-lg bg-slate-100 object-cover"
            />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">{t(c.subject)}</p>
              <p className="text-slate-600">
                {t("Photo by")} {c.author} ·{" "}
                {c.licenseUrl ? (
                  <a href={c.licenseUrl} target="_blank" rel="noreferrer" className="text-sky-600 underline">
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}{" "}
                ·{" "}
                <a href={c.source} target="_blank" rel="noreferrer" className="text-sky-600 underline">
                  {t("Source")}
                </a>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-display text-xl font-bold text-slate-900">{t("Place and pincode data")}</h2>
      <p className="mt-2 text-sm text-slate-600">
        {t(
          "Pincodes come from India Post's directory on data.gov.in, under the Government Open Data License - India. Towns and villages come from OpenStreetMap contributors.",
        )}
      </p>
      <p className="mt-2 flex flex-wrap gap-4 text-sm">
        <a href="https://www.data.gov.in/resource/all-india-pincode-directory-till-last-month" target="_blank" rel="noreferrer" className="text-sky-600 underline">
          {t("Pincode directory")}
        </a>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="text-sky-600 underline">
          {t("Map data license")}
        </a>
      </p>
      <Link to="/" className="mt-8 inline-block text-sm font-semibold text-sky-600">
        ← {t("Back to ExploreTN")}
      </Link>
    </main>
  );
}
