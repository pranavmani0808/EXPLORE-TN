import type { AnyRouter } from "@tanstack/react-router";

/**
 * ExploreTN browser error reporting. Sentry's code is downloaded separately so it does not hold up
 * the page; errors that happen before it is ready wait here and are sent afterwards.
 */

type Report = { error: unknown; context: Record<string, unknown> };

let waiting: Report[] = [];
let send: ((error: unknown, context: Record<string, unknown>) => void) | undefined;
let started = false;

export function reportAppError(error: unknown, context: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  console.error("[ExploreTN Error]", error, context);
  if (send) send(error, context);
  else if (waiting.length < 20) waiting.push({ error, context });
}

export function startErrorReporting(router: AnyRouter) {
  if (import.meta.env.SSR || started) return;
  started = true;

  const onError = (event: ErrorEvent) => {
    if (event.error) waiting.push({ error: event.error, context: { early: true } });
  };
  const onRejection = (event: PromiseRejectionEvent) => {
    waiting.push({ error: event.reason, context: { early: true } });
  };
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);

  import("./sentry.browser")
    .then(({ initSentry, captureError }) => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      initSentry(router);
      send = captureError;
      waiting.forEach(({ error, context }) => captureError(error, context));
    })
    .catch(() => {
      // Blocked or offline: the site works the same without error reports.
    })
    .finally(() => {
      waiting = [];
    });
}
