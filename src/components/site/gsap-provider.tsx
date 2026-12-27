import React, { useEffect, useRef, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

export function GsapGlobalProvider({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = true;
    const raf = requestAnimationFrame(() => {
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
        .then(([{ gsap }, { ScrollTrigger }]) => {
          if (!active) return;
          gsap.registerPlugin(ScrollTrigger);
          ScrollTrigger.refresh();
        })
        .catch(() => {});
    });
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return (
    <div ref={containerRef} className="gsap-global-root w-full">
      {children}
    </div>
  );
}

/**
 * Scroll reveal / focus animations for the page content. Called from AppShell so it runs after
 * the route has hydrated and loads GSAP lazily without holding up initial render.
 */
export function useScrollAnimations(scopeRef: React.RefObject<HTMLElement | null>) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let stopFocus: (() => void) | undefined;
    let revertCtx: (() => void) | undefined;

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled || !scopeRef.current) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          try {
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

            const middle = new IntersectionObserver(
              (entries) =>
                entries.forEach((e) => e.target.classList.toggle("is-focused", e.isIntersecting)),
              { rootMargin: "-50% 0px -50% 0px" },
            );
            gsap.utils.toArray<HTMLElement>(".gsap-pop").forEach((sec) => middle.observe(sec));
            stopFocus = () => middle.disconnect();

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
        }, scopeRef);
        revertCtx = () => ctx.revert();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      stopFocus?.();
      revertCtx?.();
    };
  }, [pathname, scopeRef]);
}
