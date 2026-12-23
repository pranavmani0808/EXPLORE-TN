import { useT } from "@/hooks/use-lang";
import { photoShows } from "@/lib/place-photos";
import { cn } from "@/lib/utils";

/** Says what a photo shows when it is of the area or the dish and not of the place. Put it in a `relative` box. */
export function PhotoNote({ image, className }: { image?: string | null; className?: string }) {
  const t = useT();
  const shows = photoShows(image);
  if (!shows) return null;
  return (
    <span
      className={cn(
        "absolute bottom-2 right-2 z-10 max-w-[85%] truncate rounded-full bg-slate-900/75 px-2.5 py-0.5 text-xs font-medium text-white",
        className,
      )}
    >
      {t("Photo: {what}", { what: shows })}
    </span>
  );
}
