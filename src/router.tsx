import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { routeTree } from "./routeTree.gen";
import { langFromCookie } from "./hooks/use-lang";
import { loadTamil } from "./lib/ta-dict";
import { startErrorReporting } from "./lib/app-error-reporting";

// src/server.ts makes one nonce per request; only scripts carrying it may run inline.
// In the browser the router reads it back from the csp-nonce meta tag by itself.
const cspNonce = createIsomorphicFn()
  .server(() => getRequestHeader("x-csp-nonce"))
  .client(() => document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content);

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

  const nonce = cspNonce();
  const router = createRouter({
    ...(nonce && { ssr: { nonce } }),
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
