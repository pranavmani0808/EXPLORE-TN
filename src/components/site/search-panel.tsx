import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Command as CommandPrimitive } from "cmdk";
import { Building2, Landmark, MapPin, Search, X } from "lucide-react";
import { useLang, useT } from "@/hooks/use-lang";
import { INTERESTS } from "@/lib/interests";
import { findPincode, readPincode } from "@/lib/pincodes";
import { placesCatalogue } from "@/lib/supabase-places-service";
import { foldName, loadTnPlaces, suggestPlaces, type PlaceSuggestion } from "@/lib/tn-places";
import { knownTown, QUICK_PICKS, SIGHTS } from "@/lib/town-places";

const GROUP =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-sm [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-foreground";
const ITEM =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-base text-foreground data-[selected=true]:bg-secondary data-[selected=true]:text-secondary-foreground";

const OWN_PLACES = SIGHTS.map((p) => ({
  id: p.slug,
  name: p.name,
  sublabel: p.district,
  lat: p.latitude,
  lng: p.longitude,
}));

/** Places with the typed letters in their name, best match first. */
const placesNamed = (typed: string, places: PlaceSuggestion[]) =>
  suggestPlaces(
    typed,
    places.filter((p) => foldName(p.name).includes(foldName(typed))),
    null,
    5,
  );

/** Site search: type a town or a place, or start from a popular town or an interest. */
export function SearchPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-foreground/50 duration-200 animate-in fade-in-0 motion-reduce:animate-none" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-x-3 top-3 z-50 mx-auto max-w-xl overflow-hidden rounded-2xl border border-border bg-white shadow-[0_24px_60px_rgb(11_27_51/0.3)] duration-200 animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none sm:top-24"
        >
          <SearchBox close={() => onOpenChange(false)} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function SearchBox({ close }: { close: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  const { lang } = useLang();
  const ta = lang === "ta";
  const [text, setText] = useState("");
  const typed = text.trim();
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSettled(typed), 200);
    return () => clearTimeout(t);
  }, [typed]);

  const list = useQuery({
    queryKey: ["tn-places"],
    queryFn: loadTnPlaces,
    enabled: !!typed,
    staleTime: Infinity,
  });
  const pincode = readPincode(settled);
  const pinArea = useQuery({
    queryKey: ["pincode", pincode],
    queryFn: () => findPincode(pincode!),
    enabled: !!pincode,
    staleTime: Infinity,
  });
  const known = settled ? knownTown(settled) : null;
  const pages = pincode ? [] : placesNamed(settled, OWN_PLACES);
  // A town opens by name, so only the biggest of several with one name is listed.
  const towns = suggestPlaces(pincode ? "" : settled, [], list.data ?? null, 12)
    .filter((t, i, all) => all.findIndex((o) => foldName(o.name) === foldName(t.name)) === i)
    .slice(0, 5);
  if (known && !towns.some((t) => foldName(t.name) === foldName(known.name)))
    towns.unshift({ id: "known", name: known.name, sublabel: "", ...known.centre });
  if (pinArea.data) towns.unshift(pinArea.data);

  // The full catalogue is 39 requests, so it is only read when nothing else matched.
  const nothing =
    !!settled &&
    !list.isPending &&
    !(pincode && pinArea.isPending) &&
    !pages.length &&
    !towns.length;
  const catalogue = useQuery({
    ...placesCatalogue,
    enabled: nothing && !pincode && settled.length > 2,
  });
  const others = nothing
    ? placesNamed(
        settled,
        (catalogue.data ?? []).map((s) => ({
          id: `${s.district}-${s.id}`,
          name: s.name,
          sublabel: "",
          lat: s.latitude,
          lng: s.longitude,
        })),
      )
    : [];
  const searching =
    typed !== settled ||
    (!!settled && list.isPending) ||
    (!!pincode && pinArea.isPending) ||
    (nothing && !pincode && settled.length > 2 && catalogue.isPending);

  // Results come after the typing stops, so the first one is marked then, ready for Enter.
  const first = towns[0]?.id ?? pages[0]?.id ?? others[0]?.id ?? "";
  const [marked, setMarked] = useState("");
  useEffect(() => setMarked(first), [first, settled]);

  const openTown = (q: string) => {
    close();
    navigate({ to: "/places", search: { q } });
  };

  const popular = (
    <CommandPrimitive.Group heading={ta ? "பிரபலமான ஊர்கள்" : t("Popular towns")} className={GROUP}>
      {QUICK_PICKS.map((p) => (
        <CommandPrimitive.Item
          key={p.town}
          value={`town-${p.town}`}
          onSelect={() => openTown(p.town)}
          className={ITEM}
        >
          <MapPin className="size-5 shrink-0 text-primary" aria-hidden />
          {ta ? p.ta : t(p.town)}
        </CommandPrimitive.Item>
      ))}
    </CommandPrimitive.Group>
  );

  return (
    <CommandPrimitive
      shouldFilter={false}
      value={marked}
      onValueChange={setMarked}
      label={ta ? "தேடல்" : t("Search")}
      loop
      lang={lang}
    >
      <DialogPrimitive.Title className="sr-only">
        {ta ? "ஊர் அல்லது இடத்தைத் தேடுக" : t("Search for a town or place")}
      </DialogPrimitive.Title>
      <div className="flex items-center gap-2 border-b border-border py-2 pl-4 pr-2">
        <Search className="size-5 shrink-0 text-primary" aria-hidden />
        <CommandPrimitive.Input
          autoFocus
          value={text}
          onValueChange={setText}
          maxLength={80}
          placeholder={ta ? "ஊர், இடம் அல்லது பின்கோடு" : t("Type a town, place or pincode")}
          className="h-12 min-w-0 flex-1 bg-transparent px-1 text-base text-foreground outline-none placeholder:text-muted-foreground"
        />
        <DialogPrimitive.Close
          aria-label={ta ? "தேடலை மூடு" : t("Close search")}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-foreground hover:bg-secondary"
        >
          <X className="size-5" aria-hidden />
        </DialogPrimitive.Close>
      </div>

      <CommandPrimitive.List className="max-h-[min(65dvh,30rem)] overflow-y-auto overscroll-contain p-2">
        {!typed ? (
          <>
            {popular}
            <CommandPrimitive.Group
              heading={ta ? "விருப்பம் வாரியாக" : t("By interest")}
              className={`${GROUP} [&_[cmdk-group-items]]:grid [&_[cmdk-group-items]]:sm:grid-cols-2`}
            >
              {INTERESTS.map((i) => (
                <CommandPrimitive.Item
                  key={i.key}
                  value={`interest-${i.key}`}
                  onSelect={() => {
                    close();
                    navigate({ to: "/places", search: { interest: i.key } });
                  }}
                  className={ITEM}
                >
                  {ta ? i.ta : i.en}
                </CommandPrimitive.Item>
              ))}
            </CommandPrimitive.Group>
          </>
        ) : searching && !pages.length && !towns.length ? (
          <p role="status" className="px-3 py-6 text-base text-muted-foreground">
            {ta ? "தேடுகிறோம்..." : t("Searching...")}
          </p>
        ) : (
          <>
            {towns.length > 0 && (
              <CommandPrimitive.Group heading={ta ? "ஊர்கள்" : t("Towns")} className={GROUP}>
                {towns.map((t) => (
                  <Result
                    key={t.id}
                    item={t}
                    icon={Building2}
                    onSelect={() => openTown(t === pinArea.data ? pincode! : t.name)}
                  />
                ))}
              </CommandPrimitive.Group>
            )}
            {pages.length > 0 && (
              <CommandPrimitive.Group
                heading={ta ? "இடங்கள்" : t("Places to visit")}
                className={GROUP}
              >
                {pages.map((p) => (
                  <Result
                    key={p.id}
                    item={p}
                    icon={Landmark}
                    onSelect={() => {
                      close();
                      navigate({ to: "/place/$slug", params: { slug: p.id } });
                    }}
                  />
                ))}
              </CommandPrimitive.Group>
            )}
            {others.length > 0 && (
              <CommandPrimitive.Group
                heading={ta ? "இடங்கள்" : t("Places to visit")}
                className={GROUP}
              >
                {others.map((p) => (
                  <Result key={p.id} item={p} icon={Landmark} onSelect={() => openTown(p.name)} />
                ))}
              </CommandPrimitive.Group>
            )}
            {nothing && !others.length && (
              <>
                <p role="status" className="px-3 pt-4 text-base text-foreground">
                  {pincode
                    ? ta
                      ? `${pincode} என்ற பின்கோடு எங்களிடம் இல்லை. ஊரின் பெயரை முயலவும்.`
                      : t(
                          "We do not have the pincode {pincode}. Try the name of the town instead.",
                          { pincode },
                        )
                    : ta
                      ? `"${settled}" கிடைக்கவில்லை. எழுத்தைச் சரிபார்க்கவும், அல்லது அருகிலுள்ள பெரிய ஊரை முயலவும்.`
                      : t(
                          'We could not find "{settled}". Check the spelling, or try the nearest bigger town.',
                          { settled },
                        )}
                </p>
                {popular}
              </>
            )}
          </>
        )}
      </CommandPrimitive.List>
    </CommandPrimitive>
  );
}

function Result({
  item,
  icon: Icon,
  onSelect,
}: {
  item: { id: string; name: string; sublabel: string };
  icon: typeof MapPin;
  onSelect: () => void;
}) {
  const t = useT();
  return (
    <CommandPrimitive.Item value={item.id} onSelect={onSelect} className={ITEM}>
      <Icon className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0">
        <span className="block font-semibold">{t(item.name)}</span>
        {item.sublabel && (
          <span className="block text-sm text-muted-foreground">{t(item.sublabel)}</span>
        )}
      </span>
    </CommandPrimitive.Item>
  );
}
