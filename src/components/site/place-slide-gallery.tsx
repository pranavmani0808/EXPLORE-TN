import { useRef, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SafeImage } from "@/components/ui/safe-image";
import { cn } from "@/lib/utils";

export interface GalleryPhoto {
  src: string;
  alt: string;
  /** Short title shown on the slide, e.g. "Sunrise view point". Optional. */
  title?: string;
  /** One line shown under the title on the open slide. Optional. */
  caption?: string;
  /** Photographer / licence line shown in the full-size view. Optional. */
  credit?: string;
}

interface PlaceSlideGalleryProps {
  photos: GalleryPhoto[];
  /** Used for the slide label when a photo has no title. */
  placeName: string;
  category?: string;
  className?: string;
  /** Drop photos whose link fails instead of showing a stand-in picture. */
  hideBroken?: boolean;
  /** Optional heading; it disappears with the gallery when no photo is left. */
  heading?: string;
}

/**
 * Expanding slide gallery: photos sit side by side as tall slides and the
 * active one widens to show the full picture with its title. Hover, focus or
 * tap a slide to open it; the arrow on the open slide shows the photo full size.
 * On phones the slides stack and the active one grows in height instead.
 */
export function PlaceSlideGallery({ photos, placeName, category, className, hideBroken, heading }: PlaceSlideGalleryProps) {
  const [active, setActive] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  // Which slide was open when a tap or click started. Focus fires before click,
  // so without this the first tap on a closed slide would open the photo viewer.
  const openAtPress = useRef<number | null>(null);

  const [broken, setBroken] = useState<Set<string>>(() => new Set());

  const shown = photos.filter((p) => !broken.has(p.src)).slice(0, 6);
  if (shown.length === 0) return null;
  const current = viewer === null ? null : shown[viewer];

  return (
    <>
      {heading && <h2 className="text-2xl font-bold">{heading}</h2>}
      <div
        role="list"
        aria-label={`${placeName} photos`}
        className={cn(
          "flex h-[560px] flex-col gap-2 sm:h-[420px] sm:flex-row sm:gap-3",
          className,
        )}
      >
        {shown.map((photo, i) => {
          const isActive = i === active;
          const label = photo.title || `${placeName} · photo ${i + 1}`;
          return (
            <div
              key={`${photo.src}-${i}`}
              role="listitem"
              className={cn(
                "group relative min-h-0 min-w-0 overflow-hidden rounded-3xl bg-muted",
                "transition-[flex-grow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                isActive ? "grow-[5]" : "grow",
              )}
              style={{ flexBasis: 0 }}
              onMouseEnter={() => setActive(i)}
            >
              <button
                type="button"
                aria-label={isActive ? `View ${label} full size` : `Show ${label}`}
                aria-current={isActive ? "true" : undefined}
                onFocus={() => setActive(i)}
                onPointerDown={() => {
                  openAtPress.current = active;
                }}
                onClick={() => {
                  const wasOpen = (openAtPress.current ?? active) === i;
                  openAtPress.current = null;
                  if (wasOpen) setViewer(i);
                  else setActive(i);
                }}
                className="absolute inset-0 z-10 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              />
              <SafeImage
                src={photo.src}
                alt={photo.alt}
                category={category}
                {...(hideBroken
                  ? { onError: () => setBroken((prev) => new Set(prev).add(photo.src)) }
                  : {})}
                className={cn(
                  "absolute inset-0 h-full w-full object-cover",
                  "transition-transform duration-700 ease-out motion-reduce:transition-none",
                  isActive ? "scale-100" : "scale-110",
                )}
              />
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent transition-opacity duration-700",
                  isActive ? "opacity-90" : "opacity-100",
                )}
              />

              {/* Arrow on the open slide: opens the full-size view */}
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-orange-500 text-white shadow-lg",
                  "transition-all duration-500",
                  isActive ? "scale-100 opacity-100" : "scale-50 opacity-0",
                )}
              >
                <ArrowUpRight className="size-5" />
              </span>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <span className="text-sm font-bold text-orange-400">{String(i + 1).padStart(2, "0")}</span>
                {(isActive || photo.title) && (
                  <p
                    className={cn(
                      "mt-1 font-bold leading-tight text-white transition-all duration-500",
                      isActive ? "text-xl sm:text-2xl" : "hidden text-base sm:line-clamp-3 sm:block",
                    )}
                  >
                    {label}
                  </p>
                )}
                {photo.caption && (
                  <p
                    className={cn(
                      "mt-2 max-w-xl text-sm text-white/80 transition-opacity duration-500",
                      isActive ? "line-clamp-2 opacity-100 delay-200" : "hidden",
                    )}
                  >
                    {photo.caption}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={viewer !== null} onOpenChange={(open) => !open && setViewer(null)}>
        <DialogContent className="max-w-5xl overflow-hidden border-none bg-black p-0 [&>button]:hidden">
          {current && (
            <>
              <DialogTitle className="sr-only">{current.title || `${placeName} photo ${viewer! + 1}`}</DialogTitle>
              <div className="relative">
                <SafeImage
                  src={current.src}
                  alt={current.alt}
                  category={category}
                  loading="eager"
                  className="max-h-[80vh] w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => setViewer(null)}
                  aria-label="Close photo"
                  className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  <X className="size-5" />
                </button>
              </div>
              {(current.title || current.caption || current.credit) && (
                <div className="space-y-1 px-5 py-4 text-white">
                  {current.title && <p className="font-bold">{current.title}</p>}
                  {current.caption && <p className="text-sm text-white/80">{current.caption}</p>}
                  {current.credit && <p className="text-xs text-white/60">{current.credit}</p>}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
