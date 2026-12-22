import { cn } from "@/lib/utils";
import { useT } from "@/hooks/use-lang";

/** Marks a place outside Tamil Nadu: "Kerala · near TN border". Shows nothing for Tamil Nadu. */
export function StateTag({ state, className }: { state?: string | undefined; className?: string }) {
  const t = useT();
  if (!state || state.startsWith("Tamil Nadu")) return null;
  return (
    <span
      className={cn(
        "block w-fit rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900",
        className,
      )}
    >
      {t(state)} · {t("near TN border")}
    </span>
  );
}
