import { useT } from "@/hooks/use-lang";
import type { ReactNode } from "react";
import type { GuidePoint, GuideRow } from "@/lib/data/place-guides/types";

/** On phones a list of cards is one row to swipe, so a long page stays short. Wider screens keep the grid. */
export const PHONE_ROW =
  "max-sm:-mx-4 max-sm:flex max-sm:snap-x max-sm:scroll-px-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-3 max-sm:*:w-[72%] max-sm:*:shrink-0 max-sm:*:snap-start max-sm:*:only:w-full";
export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0670B8]";
export const LINK = `text-[#0670B8] underline-offset-4 hover:underline rounded-sm ${FOCUS}`;

export function mapsSearch(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function GuideSection({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-28 border-t border-sky-100 pt-8 first:border-t-0 first:pt-0"
    >
      <h2 id={`${id}-title`} className="text-h2 font-bold text-[#0B1B33]">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-[65ch] text-body text-slate-600">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function RowList({ rows }: { rows: GuideRow[] }) {
  const t = useT();
  return (
    <dl className="divide-y divide-sky-100">
      {rows.map((r) => (
        <div key={r.label} className="py-3 first:pt-0 last:pb-0">
          <dt className="text-sm text-slate-600">{t(r.label)}</dt>
          <dd className="mt-0.5 text-body font-semibold text-[#0B1B33]">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function PointList({ points }: { points: GuidePoint[] }) {
  const t = useT();
  return (
    <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
      {points.map((p) => (
        <div key={p.title}>
          <dt className="text-body font-semibold text-[#0B1B33]">{t(p.title)}</dt>
          <dd className="mt-1 text-body text-slate-700">{t(p.text)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="max-w-[65ch] list-disc space-y-2 pl-5 text-body text-slate-700 marker:text-[#0670B8]">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}
