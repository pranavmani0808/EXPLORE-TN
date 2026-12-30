import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

// Scrollable panels, modals and maps keep their own native wheel/touch scrolling.
const NATIVE_SCROLL_SELECTOR =
  "[data-lenis-prevent], [role=dialog], .overflow-y-auto, .overflow-auto, .overflow-y-scroll, .gm-style, .mapboxgl-map, .maplibregl-map";
// Leaflet maps are left out: the ones that zoom on wheel stop the event themselves.

let lenisInstance: { scrollTo: (target: number, opts?: { immediate?: boolean }) => void; destroy: () => void } | null = null;

/** Lenis smooth page scrolling, loaded after hydration so it stays out of the initial JS payload. */
export function SmoothScroll() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = true;
    let teardown = () => {};

    Promise.all([
      import("lenis"),
      import("lenis/dist/lenis.css"),
      import("gsap"),
      import("gsap/ScrollTrigger"),
    ])
      .then(([{ default: Lenis }, , { gsap }, { ScrollTrigger }]) => {
        if (!active) return;
        gsap.registerPlugin(ScrollTrigger);
        const instance = new Lenis({
          lerp: 0.1,
          smoothWheel: true,
          prevent: (node) => !!node.closest?.(NATIVE_SCROLL_SELECTOR),
        });
        lenisInstance = instance;
        instance.on("scroll", ScrollTrigger.update);
        const tick = (time: number) => instance.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        teardown = () => {
          gsap.ticker.remove(tick);
          instance.destroy();
          lenisInstance = null;
        };
      })
      .catch(() => {});

    return () => {
      active = false;
      teardown();
    };
  }, []);

  // New page starts at the top without a smooth glide from the old position.
  useEffect(() => {
    lenisInstance?.scrollTo(0, { immediate: true });
  }, [pathname]);

  return null;
}
