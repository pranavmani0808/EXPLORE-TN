import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import * as NavigationMenu from "@radix-ui/react-navigation-menu";
import {
  ArrowRight,
  ChevronDown,
  Compass,
  Home,
  Landmark,
  Languages,
  Map,
  Navigation,
  Route,
  Search,
  Settings,
  Shield,
  User,
  Users,
  BookOpen,
  Bookmark,
  CalendarDays,
  Ellipsis,
} from "lucide-react";
import { ProfileMenu } from "@/components/site/profile-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useLang, useT } from "@/hooks/use-lang";
import { useShowStories } from "@/lib/site-counts";
import { INTERESTS } from "@/lib/interests";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { cn } from "@/lib/utils";

const DISTRICTS = [
  { slug: "madurai", en: "Madurai", ta: "மதுரை" },
  { slug: "the-nilgiris", en: "The Nilgiris (Ooty)", ta: "நீலகிரி (ஊட்டி)" },
  { slug: "ramanathapuram", en: "Ramanathapuram (Rameswaram)", ta: "இராமநாதபுரம் (இராமேஸ்வரம்)" },
  { slug: "thanjavur", en: "Thanjavur", ta: "தஞ்சாவூர்" },
  { slug: "dindigul", en: "Dindigul (Kodaikanal)", ta: "திண்டுக்கல் (கொடைக்கானல்)" },
  { slug: "chennai", en: "Chennai", ta: "சென்னை" },
  { slug: "kanniyakumari", en: "Kanniyakumari", ta: "கன்னியாகுமரி" },
];

const isPlacesPath = (path: string) =>
  /^\/(places|explore|districts|place|madurai|theni|hills-of-tn|western-ghats|coastal-heritage|hill-escapes)(\/|$)/.test(
    path,
  );

const NAV_LINK =
  "inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold whitespace-nowrap transition-colors xl:px-3";
const NAV_IDLE = "text-slate-700 hover:bg-white/70 hover:text-slate-900";
const NAV_ACTIVE = "bg-primary text-primary-foreground shadow-sm";
const MENU_LINK =
  "flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/70 hover:text-primary";
const ICON_BUTTON =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-white/50 bg-white/50 text-slate-700 shadow-sm transition-colors hover:bg-white hover:text-primary";

export function FloatingNav({ onSearch, onSpots }: { onSearch?: () => void; onSpots: () => void }) {
  const t = useT();
  const { pathname } = useLocation();
  const { lang, toggleLang } = useLang();
  const { user } = useAuthGuard();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState("");
  const showStories = useShowStories();
  const ta = lang === "ta";
  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    // Clear any previous dark mode preference: the site is light only.
    localStorage.removeItem("etn-theme");
    document.documentElement.classList.remove("dark");
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenu(""), [pathname]);

  if (isAdminRoute) {
    return (
      <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-7 sm:pt-5 font-sans">
        <nav
          className="mx-auto flex h-[70px] max-w-[1400px] items-center justify-between gap-5 rounded-full px-6 transition-all duration-300 backdrop-blur-[24px] bg-white/95 border border-sky-100 shadow-[0_12px_40px_rgba(15,23,42,0.1)]"
          aria-label={t("Admin Navigation")}
        >
          {/* Left: Brand Logo & Admin Badge */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/admin"
              className="flex items-center gap-2.5"
              aria-label={t("ExploreTN Admin Home")}
            >
              <span className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground font-black shadow-md shadow-sky-500/25">
                <Shield className="size-6 text-white" aria-hidden />
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">
                {t("Explore")}
                <span className="text-sky-600">{t("TN")}</span>
              </span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-mono font-bold text-sky-700">
              <span className="size-2 rounded-full bg-sky-400 animate-pulse" />
              {t("ADMIN CONTROL CENTER")}
            </span>
          </div>

          {/* Center: Admin Control Badge */}
          <div className="hidden md:flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-4 py-1.5 text-xs font-mono text-zinc-400">
            <span className="text-sky-400 font-bold">{t("Role:")}</span>
            <span className="text-white font-semibold">{t("SUPER_ADMIN")}</span>
            <span className="text-zinc-700">•</span>
            <span className="text-zinc-300">{t("Geospatial Operations Center")}</span>
          </div>

          {/* Right: Exit to Public Site & Settings */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-4 py-2 text-xs font-extrabold text-zinc-300 hover:text-white hover:border-zinc-700 hover:bg-zinc-800 transition"
              title={t("Return to Visitor Site")}
            >
              <Compass className="size-4 text-sky-400" />
              <span>{t("Public Site")}</span>
              <ArrowRight className="size-3.5 text-zinc-400" />
            </Link>
            <Link
              to="/settings"
              className="flex items-center justify-center size-9 rounded-full border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-zinc-700 transition shrink-0"
              title={t("Settings & Controls")}
            >
              <Settings className="size-4" />
            </Link>
          </div>
        </nav>
      </header>
    );
  }

  const links = [
    { to: "/places", label: ta ? "ஆராயுங்கள்" : "Explore", icon: Compass },
    { to: "/explore", label: ta ? "வரைபட உலா" : "Map Explorer", icon: Map },
    { to: "/map", label: ta ? "வரைபடம்" : "Map", icon: Navigation },
    ...(showStories
      ? [{ to: "/community" as const, label: ta ? "பயணக் கதைகள்" : "Travel Guides", icon: Users }]
      : []),
    { to: "/events", label: ta ? "நிகழ்வுகள்" : "Events", icon: CalendarDays },
  ] as const;
  // The icons make room first when the bar gets narrow.
  const iconSize = cn("size-4", showStories ? "max-2xl:hidden" : "max-xl:hidden");
  const inDestinations = isPlacesPath(pathname) && !/^\/(places|explore)(\/|$)/.test(pathname);

  return (
    <header
      // The strip around the bar lets clicks through to the page.
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 font-sans sm:px-4"
    >
      <div
        className={cn(
          "pointer-events-auto mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 rounded-full border px-3 backdrop-blur-xl transition-colors duration-300 motion-reduce:transition-none sm:px-4",
          scrolled || pathname !== "/"
            ? "border-sky-200/80 bg-white/95 shadow-[0_12px_40px_rgba(2,132,199,0.1)]"
            : "border-white/50 bg-white/40 shadow-sm",
        )}
      >
        <div className="flex items-center gap-2 xl:gap-6">
          <Link
            to="/"
            className="flex min-h-11 shrink-0 items-center gap-2.5"
            aria-label={t("ExploreTN home")}
          >
            <span className="grid size-9 place-items-center rounded-full bg-sky-500 text-white shadow-md shadow-sky-500/25">
              <Compass className="size-5" aria-hidden />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-foreground">
              {t("Explore")}
              <span className="text-primary">{t("TN")}</span>
            </span>
          </Link>

          <NavigationMenu.Root
            value={menu}
            onValueChange={setMenu}
            aria-label={t("Main Navigation")}
            className="hidden lg:block"
          >
            <NavigationMenu.List className="flex items-center gap-0.5 rounded-full border border-white/60 bg-white/60 p-1">
              <NavigationMenu.Item value="places" className="relative">
                <NavigationMenu.Trigger
                  // Hover shows the menu; a click opens the full-screen window.
                  onClick={(e) => {
                    e.preventDefault();
                    setMenu("");
                    onSpots();
                  }}
                  className={cn(
                    NAV_LINK,
                    "group cursor-pointer",
                    inDestinations ? NAV_ACTIVE : NAV_IDLE,
                  )}
                >
                  <Landmark className={iconSize} aria-hidden />
                  {ta ? "மாவட்டங்கள்" : t("Destinations")}
                  <ChevronDown
                    className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
                    aria-hidden
                  />
                </NavigationMenu.Trigger>
                <NavigationMenu.Content className="absolute left-0 top-full mt-2 w-[34rem] rounded-3xl border border-border bg-white p-4 shadow-[0_20px_50px_rgb(11_27_51/0.16)] duration-200 animate-in fade-in slide-in-from-top-2 motion-reduce:animate-none">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p
                        id="nav-by-district"
                        className="px-3 pb-1 font-display text-sm font-bold text-foreground"
                      >
                        {ta ? "மாவட்டம் வாரியாக" : t("By district")}
                      </p>
                      <ul aria-labelledby="nav-by-district">
                        {DISTRICTS.map((d) => (
                          <li key={d.slug}>
                            <NavigationMenu.Link asChild>
                              <Link
                                to="/districts/$districtSlug"
                                params={{ districtSlug: d.slug }}
                                className={MENU_LINK}
                              >
                                {ta ? d.ta : d.en}
                              </Link>
                            </NavigationMenu.Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p
                        id="nav-by-interest"
                        className="px-3 pb-1 font-display text-sm font-bold text-foreground"
                      >
                        {ta ? "விருப்பம் வாரியாக" : t("By interest")}
                      </p>
                      <ul aria-labelledby="nav-by-interest">
                        {INTERESTS.map((i) => (
                          <li key={i.key}>
                            <NavigationMenu.Link asChild>
                              <Link to="/places" search={{ interest: i.key }} className={MENU_LINK}>
                                {ta ? i.ta : i.en}
                              </Link>
                            </NavigationMenu.Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-4 border-t border-border pt-3">
                    <NavigationMenu.Link asChild>
                      <Link
                        to="/districts"
                        className={cn(MENU_LINK, "justify-between text-primary")}
                      >
                        {ta ? "38 மாவட்டங்கள்" : t("All 38 districts")}
                        <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    </NavigationMenu.Link>
                    <NavigationMenu.Link asChild>
                      <Link to="/places" className={cn(MENU_LINK, "justify-between text-primary")}>
                        {ta ? "ஊரைத் தேடுக" : t("Search by town")}
                        <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    </NavigationMenu.Link>
                  </div>
                </NavigationMenu.Content>
              </NavigationMenu.Item>
              {links.map((l) => {
                const active = pathname === l.to || pathname.startsWith(`${l.to}/`);
                return (
                  <NavigationMenu.Item key={l.to}>
                    <NavigationMenu.Link asChild active={active}>
                      <Link to={l.to} className={cn(NAV_LINK, active ? NAV_ACTIVE : NAV_IDLE)}>
                        <l.icon className={iconSize} aria-hidden />
                        {t(l.label)}
                      </Link>
                    </NavigationMenu.Link>
                  </NavigationMenu.Item>
                );
              })}
            </NavigationMenu.List>
          </NavigationMenu.Root>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onSearch}
            aria-label={ta ? "தேடுக" : t("Search")}
            title={ta ? "தேடுக" : t("Search")}
            className={ICON_BUTTON}
          >
            <Search className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={toggleLang}
            lang={ta ? "en" : "ta"}
            aria-label={ta ? t("Show menus in English") : "மெனுவைத் தமிழில் காட்டு"}
            className="flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/50 bg-white/50 px-3 text-sm font-semibold text-sky-800 shadow-sm transition-colors hover:border-primary hover:text-primary"
          >
            <Languages className="size-4" aria-hidden />
            {ta ? t("English") : "தமிழ்"}
          </button>
          <Link
            to="/planner"
            className="hidden h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold whitespace-nowrap text-primary-foreground shadow-sm transition hover:bg-primary/90 lg:inline-flex"
          >
            <Route className="size-4" aria-hidden />
            <span className="lg:max-xl:sr-only">
              {ta ? "அடுத்த பயணம்" : t("Plan Your Next Route")}
            </span>
          </Link>
          <Link
            to="/saved"
            aria-label={ta ? "சேமித்தவை" : t("Saved places")}
            title={ta ? "சேமித்தவை" : t("Saved places")}
            className={cn(ICON_BUTTON, "max-lg:hidden")}
          >
            <Bookmark className="size-5" aria-hidden />
          </Link>
          <div className="hidden lg:block">
            <ProfileMenu>
              <button
                type="button"
                aria-label={ta ? "சுயவிவரமும் அமைப்புகளும்" : t("Profile and settings")}
                title={ta ? "சுயவிவரமும் அமைப்புகளும்" : t("Profile and settings")}
                className={ICON_BUTTON}
              >
                {user?.name ? (
                  <span className="text-sm font-bold" aria-hidden>
                    {user.name.trim().charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <Settings className="size-5" aria-hidden />
                )}
              </button>
            </ProfileMenu>
          </div>
        </div>
      </div>
    </header>
  );
}

const TAB =
  "flex min-h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 px-1 text-xs font-semibold whitespace-nowrap transition-colors";

/** Fixed bottom bar on phones and tablets. AppShell adds the matching space under the page. */
export function MobileTabBar({ onSpots }: { onSpots: () => void }) {
  const t = useT();
  const { pathname } = useLocation();
  const { lang } = useLang();
  const ta = lang === "ta";

  if (pathname.startsWith("/admin")) return null;

  const tabs = [
    { to: "/", label: ta ? "முகப்பு" : "Home", icon: Home, active: pathname === "/" },
    {
      to: "/places",
      label: ta ? "ஆராயுங்கள்" : "Explore",
      icon: Landmark,
      active: isPlacesPath(pathname),
    },
    { to: "/map", label: ta ? "வரைபடம்" : "Map", icon: Map, active: pathname === "/map" },
    {
      to: "/planner",
      label: ta ? "திட்டம்" : "Plan",
      icon: Route,
      active: pathname === "/planner",
    },
  ] as const;
  const moreActive = /^\/(events|community|saved|settings|profile)(\/|$)/.test(pathname);

  return (
    <nav
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 rounded-2xl border border-sky-100 bg-white/95 shadow-xl backdrop-blur-xl lg:hidden"
      aria-label={t("Mobile Bottom Bar")}
    >
      <div className="mx-auto flex h-16 max-w-xl items-center">
        {tabs.map(({ to, label, icon: Icon, active }) => (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={cn(TAB, active ? "text-primary" : "text-muted-foreground")}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        ))}
        <MoreMenu active={moreActive} onSpots={onSpots} />
      </div>
    </nav>
  );
}

/** Everything that does not fit in the bottom bar. */
function MoreMenu({ active, onSpots }: { active: boolean; onSpots: () => void }) {
  const t = useT();
  const { pathname } = useLocation();
  const { lang, toggleLang } = useLang();
  const { user, openAuthModal } = useAuthGuard();
  const showStories = useShowStories();
  const [open, setOpen] = useState(false);
  const ta = lang === "ta";
  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { to: "/explore", label: ta ? "வரைபட உலா" : "Map Explorer", icon: Map },
    { to: "/events", label: ta ? "நிகழ்வுகள்" : "Events", icon: CalendarDays },
    ...(showStories
      ? [{ to: "/community" as const, label: ta ? "பயணக் கதைகள்" : "Travel Guides", icon: BookOpen }]
      : []),
    { to: "/saved", label: ta ? "சேமித்தவை" : "Saved", icon: Bookmark },
    { to: "/settings", label: ta ? "அமைப்புகள்" : "Settings", icon: Settings },
  ] as const;
  const row =
    "flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-base font-semibold text-foreground hover:bg-secondary/70";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className={cn(TAB, active ? "text-primary" : "text-muted-foreground")}
        >
          <Ellipsis className="size-5" aria-hidden />
          {ta ? "மேலும்" : t("More")}
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="rounded-t-3xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      >
        <SheetTitle>{ta ? "மேலும்" : t("More")}</SheetTitle>
        <SheetDescription className="sr-only">
          {ta ? "மற்ற பக்கங்கள், சுயவிவரம், மொழி" : t("Other pages, profile and language")}
        </SheetDescription>
        <div className="mt-3">
          <button
            type="button"
            className={row}
            onClick={() => {
              setOpen(false);
              onSpots();
            }}
          >
            <Landmark className="size-5 text-primary" aria-hidden />
            {ta ? "அனைத்து இடங்கள்" : t("All places")}
          </button>
          {links.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={row}>
              <Icon className="size-5 text-primary" aria-hidden />
              {label}
            </Link>
          ))}
          {user ? (
            <Link to="/profile" className={row}>
              <User className="size-5 text-primary" aria-hidden />
              {ta ? "சுயவிவரம்" : t("Profile")}
            </Link>
          ) : (
            <button
              type="button"
              className={row}
              onClick={() => {
                setOpen(false);
                openAuthModal();
              }}
            >
              <User className="size-5 text-primary" aria-hidden />
              {ta ? "உள்நுழை" : t("Sign in")}
            </button>
          )}
          <button type="button" lang={ta ? "en" : "ta"} onClick={toggleLang} className={row}>
            <Languages className="size-5 text-primary" aria-hidden />
            {ta ? t("English") : "தமிழ் மெனு"}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
