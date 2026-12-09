import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Scrollable panels, modals and maps keep their own native wheel/touch scrolling.
const NATIVE_SCROLL_SELECTOR =
  "[data-lenis-prevent], [role=dialog], .overflow-y-auto, .overflow-auto, .overflow-y-scroll, .gm-style, .mapboxgl-map, .maplibregl-map";
// Leaflet maps are left out: the ones that zoom on wheel stop the event themselves.

let lenis: Lenis | null = null;

/** Lenis smooth page scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync. */
export function SmoothScroll() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const instance = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      prevent: (node) => !!node.closest?.(NATIVE_SCROLL_SELECTOR),
    });
    lenis = instance;
    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      lenis = null;
    };
  }, []);

  // New page starts at the top without a smooth glide from the old position.
  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true });
  }, [pathname]);

  return null;
}
