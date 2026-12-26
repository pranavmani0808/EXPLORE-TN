import { useT } from "@/hooks/use-lang";
import { ClerkProvider } from "@clerk/tanstack-react-start";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

import appCss from "../styles.css?url";
import { reportAppError } from "../lib/app-error-reporting";
import { AuthGuardProvider } from "../lib/auth-guard-context";
import { Toaster } from "sonner";
// Not named "cookie-banner": Safari content blockers block that path, which stops the whole app in dev.
import { CookieBanner } from "../components/site/site-preferences-prompt";
import { UxStateListeners } from "../components/site/ux-state-listeners";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { GsapGlobalProvider } from "../components/site/gsap-provider";
import { RouteLoadingBar } from "../components/site/route-loading-bar";
import { NotFoundPage } from "../components/site/not-found-page";
import { LangProvider, langFromCookie } from "../hooks/use-lang";
import { SITE_URL } from "../lib/site-url";
import { SeoStructuredData } from "../components/site/seo-structured-data";

function ErrorComponent({ error, reset }: { error: unknown; reset?: () => void }) {
  const t = useT();
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportAppError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-800 font-sans">
      <div className="max-w-md w-full bg-white p-8 sm:p-10 rounded-3xl border border-sky-100 shadow-xl text-center space-y-4">
        <div className="size-16 mx-auto rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shadow-sm">
          <span className="text-3xl">🗺️</span>
        </div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          {t("Route Loading Interrupted")}
        </h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          {t("We encountered a temporary hiccup loading this page. You can retry refreshing or return to the main map.")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset?.();
            }}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-all hover:bg-primary/90 shadow-md shadow-sky-600/20 cursor-pointer"
          >
            {t("Try Again")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            {t("Go Home")}
          </a>
        </div>
      </div>
    </div>
  );
}

// Palani temple by Spsarvana, CC BY-SA 4.0 (credited on /place/palani-murugan-temple).
const SHARE_PHOTO =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Palani_Murugan_Hill_Temple.jpg/1280px-Palani_Murugan_Hill_Temple.jpg";

const readLang = createIsomorphicFn()
  .server(() => langFromCookie(getRequestHeader("cookie")))
  .client(() => langFromCookie(document.cookie));

/** Personal, staff and error pages. They stay out of search results. */
const PRIVATE_PAGES =
  /^\/(admin|ops|profile|saved|settings|onboarding|login|sign-in|sign-up|drive|follow|trip|403|500|maintenance)(\/|$)/;

/**
 * The one address search engines should keep for a page. Links like /planner?destination=Ooty or
 * /map?stops=… open the same page, so the query is dropped. Only the /places interest lists differ.
 */
function canonicalUrl(match: { pathname: string; search: unknown } | undefined): string {
  const path = match?.pathname.replace(/\/+$/, "") || "/";
  const interest = path === "/places" && (match?.search as { interest?: string }).interest;
  return SITE_URL + path + (interest ? `?interest=${encodeURIComponent(interest)}` : "");
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: () => ({ lang: readLang() }),
  head: ({ matches }) => {
    const url = canonicalUrl(matches.at(-1));
    return {
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ExploreTN — Discover Tamil Nadu Trails, Temples & Ghats" },
      {
        name: "description",
        content:
          "ExploreTN helps you discover heritage temples, Western Ghats waterfalls, coastal road routes, and custom itineraries across all 38 districts.",
      },
      {
        name: "robots",
        content: PRIVATE_PAGES.test(matches.at(-1)?.pathname ?? "")
          ? "noindex"
          : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { property: "og:site_name", content: "ExploreTN" },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:url", content: url },
      { property: "og:title", content: "ExploreTN — Discover Tamil Nadu Trails, Temples & Ghats" },
      {
        property: "og:description",
        content:
          "ExploreTN helps you discover heritage temples, Western Ghats waterfalls, coastal road routes, and custom itineraries across all 38 districts.",
      },
      {
        property: "og:image",
        content:
          SHARE_PHOTO,
      },
      ...(import.meta.env["VITE_GOOGLE_SITE_VERIFICATION"]
        ? [{ name: "google-site-verification", content: import.meta.env["VITE_GOOGLE_SITE_VERIFICATION"] }]
        : []),
      { name: "twitter:card", content: "summary_large_image" },
      // X reads the og: title, text and photo of each page when it has no twitter: ones.
    ],
    links: [
      { rel: "canonical", href: url },
      { rel: "alternate", type: "application/rss+xml", href: "/feed.xml" },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "alternate icon", href: "/favicon.ico" },
    ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: () => <NotFoundPage />,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const { lang } = Route.useRouteContext();
  // Set on the server only; the browser already has the scripts Clerk added with it.
  const nonce = useRouter().options.ssr?.nonce;
  return (
    <html lang={lang}>
      <head>
        <HeadContent />
      </head>
      <body>
        <ClerkProvider {...(nonce && { nonce })}>
          {children}
          <Scripts />
        </ClerkProvider>
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient, lang } = Route.useRouteContext();

  useEffect(() => {
    if (!import.meta.env.PROD || typeof window === "undefined") return;
    if (/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) return;
    import("@vercel/analytics")
      .then(({ inject }) => inject({ framework: "react" }))
      .catch(() => {});
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LangProvider lang={lang}>
      <SeoStructuredData />
      <AuthGuardProvider>
        <GsapGlobalProvider>
          <SmoothScroll />
          <RouteLoadingBar />
          <UxStateListeners />
          <Toaster position="top-right" theme="light" richColors />
          <Outlet />
          <CookieBanner />
        </GsapGlobalProvider>
      </AuthGuardProvider>
      </LangProvider>
    </QueryClientProvider>
  );
}
