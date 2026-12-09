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
      try {
        // Section Entrance Reveal (Play once, unbind scroll listener for maximum FPS)
        const sections = gsap.utils.toArray<HTMLElement>(".gsap-section");
        sections.forEach((sec) => {
          gsap.from(sec, {
            scrollTrigger: {
              trigger: sec,
              start: "top 90%",
              once: true,
            },
            opacity: 0,
            y: 20,
            duration: 0.45,
            ease: "power2.out",
          });
        });

        // Home page sections pop up as they scroll into view: the block rises and settles,
        // then its heading and cards follow. Skipped for reduced motion.
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          gsap.utils.toArray<HTMLElement>(".gsap-pop").forEach((sec) => {
            const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: "top 85%", once: true } });
            tl.from(sec, { opacity: 0, y: 70, scale: 0.96, duration: 0.8, ease: "power3.out" });
            const heading = sec.querySelector("h2");
            if (heading) tl.from(heading, { opacity: 0, y: 24, duration: 0.5, ease: "power2.out" }, "-=0.55");
          });

          // Focus mode: the section crossing the middle of the screen gets "is-focused";
          // styles.css blurs the other home sections while one is focused.
          gsap.utils.toArray<HTMLElement>(".gsap-pop").forEach((sec) => {
            ScrollTrigger.create({
              trigger: sec,
              start: "top 55%",
              end: "bottom 45%",
              toggleClass: { targets: sec, className: "is-focused" },
            });
          });
        }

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
              }
            );
          },
          start: "top 92%",
          once: true,
        });
      } catch (err) {
        console.warn("GSAP ScrollTrigger notice:", err);
      }
    },
    { scope: scopeRef, dependencies: [pathname] }
  );
}
