import * as Sentry from "@sentry/node";
import { vercelWaitUntil } from "@sentry/core/server";
import { sentryOptions } from "./sentry-config";

// Errors only: page speed is measured in the browser.
Sentry.init({ ...sentryOptions, serverName: "vercel" });

/** Sends a server error to Sentry. Vercel keeps the function awake until it has left, without delaying the visitor. */
export function reportServerError(error: unknown, where: string) {
  Sentry.captureException(error, { tags: { where } });
  vercelWaitUntil(Sentry.flush(2000));
}
