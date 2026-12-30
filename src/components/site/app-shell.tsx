import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useScrollAnimations } from "@/components/site/gsap-provider";
import { FloatingNav, MobileTabBar } from "@/components/site/floating-nav";
import { cn } from "@/lib/utils";

import { SiteFooter } from "@/components/site/site-footer";

const SearchPanel = lazy(() =>
  import("@/components/site/search-panel").then((m) => ({ default: m.SearchPanel })),
);
const SpotsWindow = lazy(() => import("@/components/site/spots-window"));

export function AppShell({
  children,
  className,
  hideFooter = false,
}: {
  children: ReactNode;
  className?: string;
  hideFooter?: boolean;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [spotsOpen, setSpotsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollAnimations(rootRef);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      ref={rootRef}
      className={cn(
        "min-h-screen bg-background overflow-x-clip",
        // Room for the fixed bottom bar, footer included. Full-screen pages manage their own.
        !hideFooter && "pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0",
        className,
      )}
    >
      <FloatingNav onSearch={() => setSearchOpen(true)} onSpots={() => setSpotsOpen(true)} />
      {searchOpen && (
        <Suspense>
          <SearchPanel open={searchOpen} onOpenChange={setSearchOpen} />
        </Suspense>
      )}
      {spotsOpen && (
        <Suspense>
          <SpotsWindow onClose={() => setSpotsOpen(false)} />
        </Suspense>
      )}
      <main>{children}</main>
      {!hideFooter && <SiteFooter />}
      <MobileTabBar onSpots={() => setSpotsOpen(true)} />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="gsap-section mx-auto max-w-6xl px-4 pb-8 pt-28 sm:px-6 sm:pt-36">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
      <h1 className="gsap-heading mt-3 text-4xl font-black sm:text-6xl tracking-tight">{title}</h1>
      <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">{description}</p>
    </header>
  );
}
