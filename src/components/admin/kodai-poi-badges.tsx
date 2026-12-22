import { ShieldCheck } from "lucide-react";
import type { KodaiPoiCategory, VerificationStatus } from "@/lib/data/kodaikanal-pois";

// Category metadata helper
export const KODAI_CATEGORY_META: Record<
  KodaiPoiCategory | "all",
  { label: string; icon: string; bg: string; border: string; text: string }
> = {
  all: {
    label: "All POIs",
    icon: "✨",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
    text: "text-sky-700",
  },
  lakes: {
    label: "Lakes & Water",
    icon: "🌊",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    text: "text-blue-700",
  },
  waterfalls: {
    label: "Waterfalls",
    icon: "💦",
    bg: "bg-cyan-500/10",
    border: "border-cyan-500/30",
    text: "text-cyan-700",
  },
  viewpoints: {
    label: "Viewpoints",
    icon: "🌄",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    text: "text-amber-700",
  },
  parks: {
    label: "Parks & Gardens",
    icon: "🌳",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
    text: "text-sky-700",
  },
  caves: {
    label: "Caves & Rocks",
    icon: "🪨",
    bg: "bg-stone-500/10",
    border: "border-stone-500/30",
    text: "text-stone-400",
  },
  forest: {
    label: "Forest & Nature",
    icon: "🌲",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
    text: "text-sky-700",
  },
  temples: {
    label: "Temples & Heritage",
    icon: "🛕",
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
    text: "text-orange-700",
  },
  museums: {
    label: "Museums & Info",
    icon: "🏛️",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
    text: "text-sky-700",
  },
  villages: {
    label: "Villages & Countryside",
    icon: "🏘️",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
    text: "text-sky-700",
  },
  trekking: {
    label: "Trekking & Trails",
    icon: "🥾",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
    text: "text-sky-700",
  },
};

// Verification status badge renderer
export function VerificationStatusBadge({ status }: { status: VerificationStatus }) {
  const configs: Record<
    VerificationStatus,
    { label: string; bg: string; text: string; border: string }
  > = {
    verified: {
      label: "Verified On-Ground",
      bg: "bg-sky-500/20",
      text: "text-sky-700",
      border: "border-sky-500/40",
    },
    official: {
      label: "Official Govt Record",
      bg: "bg-blue-500/20",
      text: "text-blue-700",
      border: "border-blue-500/40",
    },
    community: {
      label: "Community Verified",
      bg: "bg-amber-500/20",
      text: "text-amber-700",
      border: "border-amber-500/40",
    },
    estimated: {
      label: "Estimated Data",
      bg: "bg-slate-500/20",
      text: "text-slate-700",
      border: "border-slate-500/40",
    },
    outdated: {
      label: "Needs Verification Update",
      bg: "bg-rose-500/20",
      text: "text-rose-700",
      border: "border-rose-500/40",
    },
  };
  const cfg = configs[status] || configs.estimated;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <ShieldCheck className="w-3.5 h-3.5" />
      {cfg.label}
    </span>
  );
}
