import { useMemo, useState, type ElementType } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ChevronRight,
  Church,
  Footprints,
  Landmark,
  MapPin,
  Mountain,
  Palmtree,
  Sun,
  Trees,
  Waves,
} from "lucide-react";
import { BsBookmarkStarFill } from "react-icons/bs";
import { FaCloud } from "react-icons/fa";
import { VscSparkleFilled } from "react-icons/vsc";
import { MinimalCarousel } from "@/components/ui/minimal-carousel";
import { SafeImage } from "@/components/ui/safe-image";
import { useLang, useT } from "@/hooks/use-lang";
import { getKindLabel } from "@/lib/categoryLabels";
import { currentSlug } from "@/lib/place-redirects";
import { placesCatalogue } from "@/lib/supabase-places-service";
import { knownTown, placesInTown } from "@/lib/town-places";
import { HeroWordReelSection } from "./hero-word-reel";

export interface IconicAttraction {
  id: string;
  title: string;
  district: string;
  image: string;
  category: string;
  slug?: string;
  /** Set instead of slug when the site has a trail page but no place page. */
  trail?: string;
}

export const ICONIC_ATTRACTIONS: IconicAttraction[] = [
  {
    id: "meenakshi",
    title: "Meenakshi Amman Temple",
    district: "Madurai",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/An_aerial_view_of_Madurai_city_from_atop_of_Meenakshi_Amman_temple.jpg/1280px-An_aerial_view_of_Madurai_city_from_atop_of_Meenakshi_Amman_temple.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    category: "Temples",
    slug: "meenakshi-amman-temple",
  },
  {
    id: "brihadisvara",
    title: "Brihadisvara Big Temple",
    district: "Thanjavur",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg/1280px-Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    category: "Heritage",
    slug: "brihadisvara-temple",
  },
  {
    id: "dhanushkodi",
    title: "Dhanushkodi Ghost Town",
    district: "Rameswaram",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Road_to_Arichal_Munai.jpg/1280px-Road_to_Arichal_Munai.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    category: "Beaches",
    slug: "dhanushkodi",
  },
  {
    id: "nilgiri-railway",
    title: "Nilgiri Mountain Railway",
    district: "Ooty",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/NMR_train_at_Ketti_05-02-26_75.jpeg/1280px-NMR_train_at_Ketti_05-02-26_75.jpeg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    category: "Hills",
    trail: "nilgiri-mountain-railway",
  },
  {
    id: "hogenakkal",
    title: "Hogenakkal Falls",
    district: "Dharmapuri",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/Hogenakkal_Falls_4.jpg/1280px-Hogenakkal_Falls_4.jpg",
    category: "Waterfalls",
    slug: "hogenakkal-falls",
  },
  {
    id: "shore-temple",
    title: "Shore Temple & Pancha Rathas",
    district: "Mahabalipuram",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Shore_Temple_-Mamallapuram_-Tamil_Nadu_-N-TN-C55.jpg/1280px-Shore_Temple_-Mamallapuram_-Tamil_Nadu_-N-TN-C55.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    category: "Heritage",
    slug: "mahabalipuram",
  },
];

interface Hub {
  id: string;
  title: string;
  color: string;
  icon: ElementType;
  district: string;
  /** For towns knownTown() has no position for. From public/data's Tamil Nadu place list. */
  centre?: { lat: number; lng: number };
}

const HUBS: Hub[] = [
  { id: "ooty", title: "Ooty", color: "bg-[#0284c7]", icon: Mountain, district: "the-nilgiris" },
  {
    id: "kodaikanal",
    title: "Kodaikanal",
    color: "bg-[#0ea5e9]",
    icon: FaCloud,
    district: "dindigul",
    centre: { lat: 10.2337, lng: 77.492 },
  },
  { id: "madurai", title: "Madurai", color: "bg-[#3b82f6]", icon: Landmark, district: "madurai" },
  {
    id: "rameswaram",
    title: "Rameswaram",
    color: "bg-[#0284c7]",
    icon: Waves,
    district: "ramanathapuram",
    centre: { lat: 9.2845, lng: 79.3126 },
  },
  {
    id: "kanniyakumari",
    title: "Kanniyakumari",
    color: "bg-[#0284c7]",
    icon: Sun,
    district: "kanniyakumari",
  },
  {
    id: "mahabalipuram",
    title: "Mahabalipuram",
    color: "bg-[#0369a1]",
    icon: VscSparkleFilled,
    district: "chengalpattu",
  },
  {
    id: "thanjavur",
    title: "Thanjavur",
    color: "bg-[#1d4ed8]",
    icon: BsBookmarkStarFill,
    district: "thanjavur",
  },
  {
    id: "yelagiri",
    title: "Yelagiri",
    color: "bg-[#0284c7]",
    icon: Trees,
    district: "tirupathur",
    centre: { lat: 12.5893, lng: 78.6324 },
  },
  {
    id: "courtallam",
    title: "Courtallam",
    color: "bg-[#0ea5e9]",
    icon: Waves,
    district: "tenkasi",
    centre: { lat: 8.9329, lng: 77.2715 },
  },
  {
    id: "hogenakkal",
    title: "Hogenakkal",
    color: "bg-[#0284c7]",
    icon: Footprints,
    district: "dharmapuri",
    centre: { lat: 12.1214, lng: 77.7777 },
  },
  {
    id: "valparai",
    title: "Valparai",
    color: "bg-[#0369a1]",
    icon: Palmtree,
    district: "coimbatore",
  },
  {
    id: "velankanni",
    title: "Velankanni",
    color: "bg-[#1d4ed8]",
    icon: Church,
    district: "nagapattinam",
    centre: { lat: 10.6819, lng: 79.8497 },
  },
];

/**
 * The nearest places to the picked town, from the database. Wide screens have the towns on the right;
 * below that they are a swipe row above the places, so both stay in view.
 */
export function ThingsToDoSection() {
  const t = useT();
  const { lang } = useLang();
  const { data: catalogue } = useQuery(placesCatalogue);
  const [hubId, setHubId] = useState("ooty");
  const hub = HUBS.find((h) => h.id === hubId)!;
  const near = useMemo(
    () =>
      catalogue &&
      Object.fromEntries(
        HUBS.map((h) => {
          const town = h.centre ? { name: h.title, centre: h.centre } : knownTown(h.title);
          return [h.id, town ? placesInTown(town, catalogue) : []];
        }),
      ),
    [catalogue],
  );
  const places = near?.[hubId]?.slice(0, 4) ?? [];
  const districtLink = {
    to: "/districts/$districtSlug",
    params: { districtSlug: hub.district },
  } as const;

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 font-sans sm:px-6">
      <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {t("Things to do wherever you're going")}
      </h2>
      <div className="mb-6 mt-1 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">{t("Pick a town to see places near it.")}</p>
        <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
          {t("Showing: {town}", { town: t(hub.title) })}
        </span>
      </div>

      <div
        role="group"
        aria-label={t("Towns (tap to switch)")}
        className="relative -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden"
      >
        {HUBS.map(({ id, title, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === hubId}
            onClick={(e) => {
              setHubId(id);
              const chip = e.currentTarget;
              const row = chip.parentElement!;
              row.scrollTo({
                left: chip.offsetLeft - (row.clientWidth - chip.clientWidth) / 2,
                behavior: "smooth",
              });
            }}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-sky-200 bg-white px-4 text-sm font-bold text-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 aria-pressed:border-sky-800 aria-pressed:bg-sky-800 aria-pressed:text-white"
          >
            <Icon className="size-4" aria-hidden />
            {t(title)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-3xl border border-sky-100 bg-white/80 p-5 shadow-sm sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 sm:text-lg">
              <span className="grid size-6 place-items-center rounded-lg bg-sky-100 text-sky-600">
                <MapPin className="size-3.5" aria-hidden />
              </span>
              {t("Places to visit in {town}", { town: t(hub.title) })}
            </h3>
            <Link
              {...districtLink}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-700 hover:bg-sky-100"
            >
              {t("View district")}
              <ChevronRight className="size-3.5" aria-hidden />
            </Link>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={hubId}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="-mx-5 flex min-h-64 snap-x scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:content-start sm:overflow-visible sm:p-0"
            >
              {!catalogue && <p role="status">{t("Loading…")}</p>}
              {places.map((p) => (
                <Link
                  key={p.slug}
                  to="/place/$slug"
                  params={{ slug: currentSlug(p.slug) }}
                  className="group w-[75%] shrink-0 snap-start rounded-2xl border border-slate-200/90 bg-white p-3 transition-all duration-300 hover:border-sky-300 hover:shadow-md sm:w-auto"
                >
                  <div className="mb-2.5 aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
                    <SafeImage
                      src={p.image}
                      alt=""
                      category={p.category}
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <span className="text-xs font-bold text-sky-700">
                    {getKindLabel(p.category, lang)}
                  </span>
                  <h4 className="mt-0.5 line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-sky-700">
                    {t(p.name)}
                  </h4>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{t(p.text)}</p>
                </Link>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="hidden lg:col-span-5 lg:block">
          <div className="mb-2 flex justify-between px-2 text-xs font-bold text-slate-600">
            <span>{t("Towns (tap to switch)")}</span>
            <span className="text-sky-700">{t("{n} towns", { n: HUBS.length })}</span>
          </div>
          <MinimalCarousel
            cards={HUBS.map((h) => ({
              ...h,
              title: t(h.title),
              value: near ? t("{n} places nearby", { n: near[h.id]!.length }) : "",
            }))}
            activeId={hubId}
            hideExpandedCard
            gridClassName="grid-cols-2 gap-2.5 sm:gap-3"
            cardClassName="h-[108px] sm:h-[116px]"
            onCardSelect={(id) => id && setHubId(id)}
          />
        </div>
      </div>
    </section>
  );
}

export function AttractionsYouCantMissSection() {
  return <HeroWordReelSection attractions={ICONIC_ATTRACTIONS} />;
}
