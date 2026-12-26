// src/lib/analytics.ts
/**
 * Very small analytics helper – replace with Plausible, Google Analytics, or
 * any other provider you prefer.
 */
export function logPageview(page: string) {
  if (!import.meta.env["VITE_PLAUSIBLE_DOMAIN"]) return;
  const plausibleFn = (globalThis as { plausible?: (p: string) => void }).plausible;
  if (typeof plausibleFn === "function") plausibleFn(page);
}

export function logError(error: Error | string, details?: Record<string, unknown>) {
  console.error("Analytics-error", error, details);
}
