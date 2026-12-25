import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { FOCUS } from "@/components/site/guide-parts";
import { PhotoNote } from "@/components/ui/photo-note";
import { SafeImage } from "@/components/ui/safe-image";
import { useLang, useT } from "@/hooks/use-lang";
import { getKindLabel } from "@/lib/categoryLabels";
import type { Tile } from "@/lib/place-tiles";
import { cn } from "@/lib/utils";

/** The small place card of the district, hill station, city and category pages. */
export function PlaceTile({
  tile,
  note,
  text,
  className,
}: {
  tile: Tile;
  /** Second line, such as a distance. The kind of place when left out. */
  note?: ReactNode;
  text?: string | undefined;
  className?: string;
}) {
  const t = useT();
  const { lang } = useLang();
  return (
    <li
      className={cn("card-depth min-w-0 rounded-3xl border border-sky-100 bg-white p-3", className)}
    >
      <Link
        to="/place/$slug"
        params={{ slug: tile.slug }}
        className={`group block rounded-2xl ${FOCUS}`}
      >
        <span className="relative block">
          <SafeImage
            src={tile.image}
            alt=""
            category={tile.kind}
            width={640}
            height={427}
            loading="lazy"
            className="aspect-[3/2] w-full rounded-2xl bg-sky-100 object-cover"
          />
          <PhotoNote image={tile.image} />
        </span>
        <span className="mt-3 block text-body font-bold text-[#0670B8] group-hover:underline">
          {(lang === "ta" && tile.nameTa) || t(tile.name)}
        </span>
        <span className="mt-0.5 block text-sm text-slate-600">
          {note ?? getKindLabel(tile.kind, lang)}
        </span>
      </Link>
      {text && <p className="mt-1 line-clamp-3 text-sm text-slate-700">{text}</p>}
    </li>
  );
}
