import * as Sentry from "@sentry/react";
import type { AnyRouter } from "@tanstack/react-router";
import { sentryOptions } from "./sentry-config";

export function initSentry(router: AnyRouter) {
  Sentry.init({
    ...sentryOptions,
    integrations: (defaults) => [
      // Console messages can hold anything, so they stay in the browser.
      ...defaults.filter((integration) => integration.name !== "Console"),
      // Map tiles and photos would fill the reports and show where someone is looking.
      Sentry.tanstackRouterBrowserTracingIntegration(router, { ignoreResourceSpans: ["resource.img"] }),
    ],
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 1,
    // Add no extra headers to our requests.
    tracePropagationTargets: [],
  });
}

export function captureError(error: unknown, context: Record<string, unknown>) {
  Sentry.captureException(error, { extra: context });
}
