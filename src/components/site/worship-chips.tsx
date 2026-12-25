import { useLang, useT } from "@/hooks/use-lang";
import { WORSHIP, type WorshipKey } from "@/lib/worship";

/** All, Temples, Churches and Mosques. Shown only after someone picks Worship. */
export function WorshipChips({
  value,
  onChange,
  className = "",
}: {
  value: WorshipKey | undefined;
  onChange: (key: WorshipKey | undefined) => void;
  className?: string;
}) {
  const t = useT();
  const { lang } = useLang();
  return (
    <div
      role="group"
      aria-label={t("Places of worship")}
      className={`flex flex-wrap gap-1.5 ${className}`}
    >
      {[undefined, ...WORSHIP].map((w) => (
        <button
          key={w?.key ?? "all"}
          type="button"
          aria-pressed={value === w?.key}
          onClick={() => onChange(w?.key)}
          className="min-h-10 rounded-full border border-sky-200 bg-white px-3.5 text-sm font-semibold text-sky-800 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 aria-pressed:border-sky-800 aria-pressed:bg-sky-800 aria-pressed:text-white"
        >
          {w ? w[lang] : t("All")}
        </button>
      ))}
    </div>
  );
}
