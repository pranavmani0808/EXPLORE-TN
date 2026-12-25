import { useState } from "react";
import {
  Droplets,
  Landmark,
  MapPin,
  Mountain,
  ShoppingBag,
  Trees,
  UtensilsCrossed,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORIES: [RegExp, LucideIcon, string][] = [
  [
    /temple|spiritual|heritage|fort|palace|museum|festival|church|mosque|dargah/,
    Landmark,
    "/illustrations/temple.webp",
  ],
  [/fall|lake|river|dam|reservoir/, Droplets, "/illustrations/falls.webp"],
  [/beach|coast/, Waves, "/illustrations/beach.webp"],
  [/hill|mountain|trek|view|offroad|camp|cave/, Mountain, "/illustrations/hills.webp"],
  [/food|restaurant|culinary/, UtensilsCrossed, "/illustrations/food.webp"],
  [/market|shop|thrift|street/, ShoppingBag, "/illustrations/market.webp"],
  [/wild|park|nature|forest/, Trees, "/illustrations/nature.webp"],
];

/** The copyright-free category illustration used wherever a place has no photo of its own. Never a stock picture. */
export function NoPhoto({
  category,
  className,
  decorative,
}: {
  category?: string | undefined;
  className?: string | undefined;
  /** True when the name is already next to it, so screen readers can skip it. */
  decorative?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const match = CATEGORIES.find(([re]) => re.test((category ?? "").toLowerCase()));
  const Icon = match?.[1] ?? MapPin;
  const illustration = match?.[2] ?? "/illustrations/landmark.webp";

  if (broken) {
    return (
      <span
        {...(decorative
          ? { "aria-hidden": true }
          : { role: "img" as const, "aria-label": "No photo yet" })}
        className={cn(
          "grid place-items-center bg-gradient-to-br from-sky-100 to-sky-50 text-sky-700",
          className,
        )}
      >
        <Icon className="size-8 max-h-1/2 max-w-1/2 opacity-70" aria-hidden />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "block overflow-hidden bg-gradient-to-br from-sky-100 to-sky-50 text-sky-700",
        className,
      )}
    >
      <img
        src={illustration}
        alt={decorative ? "" : "Category illustration — no photo yet"}
        loading="lazy"
        decoding="async"
        onError={() => setBroken(true)}
        className="block size-full object-cover"
      />
    </span>
  );
}
