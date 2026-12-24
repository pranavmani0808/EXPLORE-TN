import { NO_PERSONAL_DATA, cleanEvent, cleanSpan } from "./error-privacy";

/**
 * A DSN only allows sending reports, and every browser can see it, so it is safe in the code.
 * Local development sends nothing unless VITE_SENTRY_DSN is set.
 */
const PUBLIC_DSN = "https://3d129566d05437833d58d36ea6f5daa7@o4512658369478656.ingest.us.sentry.io/4512658443141120";

export const sentryOptions = {
  dsn: import.meta.env["VITE_SENTRY_DSN"] || (import.meta.env.PROD ? PUBLIC_DSN : undefined),
  // Filled in by vite.config.ts from Vercel's build settings.
  release: __APP_RELEASE__ || undefined,
  environment: __APP_ENVIRONMENT__,
  dataCollection: NO_PERSONAL_DATA,
  beforeSend: cleanEvent,
  beforeSendSpan: cleanSpan,
};
