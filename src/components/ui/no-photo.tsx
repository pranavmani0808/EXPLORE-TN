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

const ICONS: [RegExp, LucideIcon][] = [
  [/temple|spiritual|heritage|fort|palace|museum|festival|church|mosque|dargah/, Landmark],
  [/fall|lake|river|dam|reservoir/, Droplets],
  [/beach|coast/, Waves],
  [/hill|mountain|trek|view|offroad|camp|cave/, Mountain],
  [/food|restaurant|culinary/, UtensilsCrossed],
  [/market|shop|thrift|street/, ShoppingBag],
  [/wild|park|nature|forest/, Trees],
];

/** The one stand-in used wherever a place has no photo of its own. Never a stock picture. */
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
  const Icon = ICONS.find(([re]) => re.test((category ?? "").toLowerCase()))?.[1] ?? MapPin;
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
