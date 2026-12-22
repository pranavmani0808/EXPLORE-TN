import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { MapPin, Search } from "lucide-react";
import { FOCUS } from "@/components/site/guide-parts";
import { places } from "@/data/places";
import { foldName } from "@/lib/tn-places";

const COMMON = new Set("temple hill hills falls waterfalls beach lake fort park view point".split(" "));

/** Shown at /place/<anything we do not have>. */
export function PlaceNotFound({ slug }: { slug: string }) {
  const navigate = useNavigate();
  const typed = slug.replace(/[-_]+/g, " ").trim().slice(0, 80);
  const [text, setText] = useState(typed);
  // Our own places that share a telling word with the address ("ooty-lake-2" finds Ooty Lake).
  const words = typed
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !COMMON.has(w.toLowerCase()))
    .map(foldName);
  const pages = places
    .filter((p) => words.some((w) => foldName(p.name).includes(w)))
    .slice(0, 4);

  const search = (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    navigate({ to: "/places", search: q ? { q } : {} });
  };

  return (
    <div className="mx-auto min-h-[70vh] max-w-2xl px-4 pb-20 pt-32 font-sans text-[#0B1B33] sm:px-6 sm:pt-40">
      <h1 className="text-h1 font-extrabold tracking-tight">Place not found</h1>
      <p className="mt-3 text-article text-slate-700">
        We do not have a page for this place. Search for a town or a place in Tamil Nadu instead.
      </p>
      <form onSubmit={search} role="search" className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="find-place" className="sr-only">
          Town or place
        </label>
        <input
          id="find-place"
          type="search"
          value={text}
          maxLength={80}
          onChange={(e) => setText(e.target.value)}
          placeholder="Madurai, Ooty, Rameswaram"
          className={`min-h-12 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-body placeholder:text-slate-500 ${FOCUS}`}
        />
        <button
          type="submit"
          className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0670B8] px-6 text-button font-semibold text-white hover:bg-[#055A94] ${FOCUS}`}
        >
          <Search className="size-4" aria-hidden /> Search
        </button>
      </form>
      {pages.length > 0 && (
        <div className="mt-8">
          <h2 className="text-h3 font-bold">Did you mean</h2>
          <ul className="mt-2 divide-y divide-sky-100">
            {pages.map((p) => (
              <li key={p.slug}>
                <Link
                  to="/place/$slug"
                  params={{ slug: p.slug }}
                  className={`flex min-h-12 items-center gap-2 rounded-lg text-body font-semibold text-[#0670B8] hover:underline ${FOCUS}`}
                >
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  {p.name}, {p.district}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
