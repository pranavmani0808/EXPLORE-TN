import { useEffect, useState } from "react";
import { useT } from "@/hooks/use-lang";
import type { GuideRow } from "@/lib/data/place-guides/types";
import { clockText, indiaNow, openStatus, type OpenStatus } from "@/lib/open-hours";
import { cn } from "@/lib/utils";

/** Open or closed right now by the published hours. Shows nothing when no hours are known. */
export function OpenBadge({ rows, className }: { rows: GuideRow[]; className?: string }) {
  const t = useT();
  // Set after the page loads: the server's minute is not the visitor's.
  const [status, setStatus] = useState<OpenStatus>();
  useEffect(() => {
    const update = () => {
      const { day, minute } = indiaNow();
      setStatus(openStatus(rows, day, minute));
    };
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [rows]);
  if (!status) return null;
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold",
        status.open ? "bg-sky-100 text-sky-900" : "bg-slate-100 text-slate-700",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-2 rounded-full", status.open ? "bg-sky-600" : "bg-slate-400")}
      />
      {status.open
        ? t("Open now, closes {time}", { time: clockText(status.until) })
        : status.inDays === 0
          ? t("Closed now, opens {time}", { time: clockText(status.opens) })
          : status.inDays === 1
            ? t("Closed now, opens tomorrow {time}", { time: clockText(status.opens) })
            : t("Closed today")}
    </p>
  );
}
