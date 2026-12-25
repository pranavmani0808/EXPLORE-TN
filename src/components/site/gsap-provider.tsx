import React, { useEffect, useState, useRef, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

export function GsapGlobalProvider({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);
    }
  }, []);

  // Smooth Route Change Transition (Post-Hydration Only)
  useEffect(() => {
    if (!mounted || typeof window === "undefined") return;

    const raf = requestAnimationFrame(() => {
      try {
        ScrollTrigger.refresh();
      } catch (e) {
        // Safe fallback
      }
    });

    return () => cancelAnimationFrame(raf);
  }, [pathname, mounted]);

  return (
    <div ref={containerRef} className="gsap-global-root w-full">
      {children}
    </div>
  );
}

/**
 * Scroll reveal / focus animations for the page content. Called from AppShell so it runs after
 * the route has hydrated: running it from the root provider touched the server HTML of the
 * lazily loaded page before React hydrated it, which caused hydration mismatch errors.
 */
export function useScrollAnimations(scopeRef: React.RefObject<HTMLElement | null>) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useGSAP(
    () => {
      let stopFocus: (() => void) | undefined;
      try {
        // Nothing moves for people who asked their device for less motion.
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

        // Each section fades up once as it scrolls into view, then its cards follow one by one.
        // Only opacity and transform change, so nothing on the page shifts.
        gsap.utils.toArray<HTMLElement>(".gsap-section, .gsap-pop").forEach((sec) => {
          const tl = gsap.timeline({
            scrollTrigger: { trigger: sec, start: "top 88%", once: true },
          });
          tl.from(sec, {
            opacity: 0,
            y: 22,
            duration: 0.45,
            ease: "power2.out",
            clearProps: "transform,opacity",
          });
          const cards = [...sec.querySelectorAll<HTMLElement>("ul > li")]
            .filter((li) => li.querySelector("img") && !li.parentElement!.closest("li"))
            .slice(0, 12);
          if (cards.length > 1)
            tl.from(
              cards,
              {
                opacity: 0,
                y: 16,
                duration: 0.35,
                stagger: 0.07,
                ease: "power2.out",
                clearProps: "transform,opacity",
              },
              "-=0.3",
            );
        });

        // Focus mode: the section crossing the middle of the screen gets "is-focused"; styles.css
        // blurs the others. An observer, because late photos move the page after GSAP measures it.
        const middle = new IntersectionObserver(
          (entries) =>
            entries.forEach((e) => e.target.classList.toggle("is-focused", e.isIntersecting)),
          { rootMargin: "-50% 0px -50% 0px" },
        );
        gsap.utils.toArray<HTMLElement>(".gsap-pop").forEach((sec) => middle.observe(sec));
        stopFocus = () => middle.disconnect();

        // Cards Batch Reveal
        ScrollTrigger.batch(".gsap-card, .gsap-stagger-card", {
          onEnter: (batch) => {
            gsap.fromTo(
              batch,
              { opacity: 0, y: 16 },
              {
                opacity: 1,
                y: 0,
                stagger: 0.06,
                duration: 0.4,
                ease: "power2.out",
                overwrite: "auto",
              },
            );
          },
          start: "top 92%",
          once: true,
        });
      } catch (err) {
        console.warn("GSAP ScrollTrigger notice:", err);
      }
      return () => stopFocus?.();
    },
    { scope: scopeRef, dependencies: [pathname] },
  );
}
