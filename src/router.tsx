import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { langFromCookie } from "./hooks/use-lang";
import { loadTamil } from "./lib/ta-dict";
import { startErrorReporting } from "./lib/app-error-reporting";

export const getRouter = async () => {
  // The words must be there before the first render, or the page would start in English.
  if (typeof document === "undefined" || langFromCookie(document.cookie) === "ta") {
    await loadTamil().catch(() => {});
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent", // Preload route code & data in background on hover/touch
    defaultPreloadDelay: 50,  // Trigger preload after 50ms hover
    defaultPreloadStaleTime: 30_000, // Preloaded routes stay fresh for 30s
  });

  startErrorReporting(router);

  return router;
};
