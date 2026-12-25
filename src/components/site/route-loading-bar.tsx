import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

/** Waits this long before showing, so quick page changes do not flash the bar. */
const SHOW_AFTER_MS = 150;

/**
 * A thin bar along the top while the next page loads. It creeps towards 90%, fills when the page is ready,
 * then fades. Only transform and opacity change, and it stays still for people who turn motion off.
 */
export function RouteLoadingBar() {
  const isLoading = useRouterState({ select: (s) => s.status === "pending" || s.isLoading });
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const shown = useRef(false);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let creep: ReturnType<typeof setInterval> | undefined;
    if (isLoading) {
      timers.push(
        setTimeout(() => {
          shown.current = true;
          setVisible(true);
          setProgress(0.2);
          creep = setInterval(() => setProgress((p) => (p >= 0.9 ? p : p + (0.9 - p) * 0.12)), 200);
        }, SHOW_AFTER_MS),
      );
    } else if (shown.current) {
      setProgress(1);
      timers.push(setTimeout(() => setVisible(false), 250));
      timers.push(
        setTimeout(() => {
          shown.current = false;
          setProgress(0);
        }, 600),
      );
    }
    return () => {
      timers.forEach(clearTimeout);
      if (creep) clearInterval(creep);
    };
  }, [isLoading]);

  if (!progress) return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className={`pointer-events-none fixed inset-x-0 top-0 z-[99999] h-[3px] transition-opacity duration-300 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-sky-500 via-sky-400 to-amber-400 shadow-[0_0_10px_rgba(14,165,233,0.6)] transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
