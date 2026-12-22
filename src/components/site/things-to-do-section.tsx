import { useState } from "react";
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

const HUBS = [
  { id: "ooty", title: "Ooty", color: "bg-[#0284c7]", icon: Mountain, district: "the-nilgiris" },
  {
    id: "kodaikanal",
    title: "Kodaikanal",
    color: "bg-[#0ea5e9]",
    icon: FaCloud,
    district: "dindigul",
  },
  { id: "madurai", title: "Madurai", color: "bg-[#3b82f6]", icon: Landmark, district: "madurai" },
  {
    id: "rameswaram",
    title: "Rameswaram",
    color: "bg-[#0284c7]",
    icon: Waves,
    district: "ramanathapuram",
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
  { id: "yelagiri", title: "Yelagiri", color: "bg-[#0284c7]", icon: Trees, district: "tirupathur" },
  {
    id: "courtallam",
    title: "Courtallam",
    color: "bg-[#0ea5e9]",
    icon: Waves,
    district: "tenkasi",
  },
  {
    id: "hogenakkal",
    title: "Hogenakkal",
    color: "bg-[#0284c7]",
    icon: Footprints,
    district: "dharmapuri",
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
  },
];

/** Towns on the right; the nearest places to the picked one, from the database, on the left. */
export function ThingsToDoSection() {
  const t = useT();
  const { lang } = useLang();
  const { data: catalogue } = useQuery(placesCatalogue);
  const [hubId, setHubId] = useState("ooty");
  const hub = HUBS.find((h) => h.id === hubId)!;
  const town = knownTown(hub.title);
  const places = catalogue && town ? placesInTown(town, catalogue).slice(0, 4) : [];
  const districtLink = {
    to: "/districts/$districtSlug",
    params: { districtSlug: hub.district },
  } as const;

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 font-sans sm:px-6">
      <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {t("Things to do wherever you're going")}
      </h2>
      <p className="mb-6 mt-1 text-sm text-slate-600">{t("Pick a town to see places near it.")}</p>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-sky-100 bg-white/80 p-5 shadow-sm sm:p-6 lg:col-span-7">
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
              className="grid min-h-64 grid-cols-1 content-start gap-3.5 sm:grid-cols-2"
            >
              {!catalogue && <p role="status">{t("Loading…")}</p>}
              {places.map((p) => (
                <Link
                  key={p.slug}
                  to="/place/$slug"
                  params={{ slug: currentSlug(p.slug) }}
                  className="group rounded-2xl border border-slate-200/90 bg-white p-3 transition-all duration-300 hover:border-sky-300 hover:shadow-md"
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
                    {p.name}
                  </h4>
                </Link>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="lg:col-span-5">
          <MinimalCarousel
            cards={HUBS.map((h) => ({ ...h, title: t(h.title), value: "" }))}
            activeId={hubId}
            hideExpandedCard
            gridClassName="grid-cols-2 gap-2.5 sm:gap-3"
            cardClassName="h-[96px] sm:h-[104px]"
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
