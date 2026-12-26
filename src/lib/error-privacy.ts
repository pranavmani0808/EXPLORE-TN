/**
 * Error reports go to Sentry, outside our own servers. These settings keep travellers' data out of
 * them: no names, emails, IP addresses, cookies, request contents or search words.
 */
export const NO_PERSONAL_DATA = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
};

/** Removes what a web address can give away: query strings, private share links and GPS positions. */
export function cleanText(text: string): string {
  return text
    .replace(/((?:https?:\/\/|\/)[^\s?#"']*)[?#][^\s"']*/g, "$1")
    .replace(/\/(follow|trip)\/[^/\s"'$]+/g, "/$1/[private]")
    .replace(/-?\d{1,3}\.\d{3,}(?:,|%2C)\s?-?\d{1,3}\.\d{3,}/gi, "[location]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]");
}

function clean(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return cleanText(value);
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => clean(item, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clean(item, depth + 1)]));
}

const CLEANED_FIELDS = ["request", "breadcrumbs", "contexts", "transaction", "message", "extra", "tags"];

/** For beforeSend. Stack traces keep their file addresses. */
export function cleanEvent<T extends object>(event: T): T {
  const copy = { ...event } as Record<string, any>;
  for (const field of CLEANED_FIELDS) if (copy[field] !== undefined) copy[field] = clean(copy[field]);
  (copy as { exception?: { values?: Array<{ value?: string }> } }).exception?.values?.forEach((item) => {
    if (item.value) item.value = cleanText(item.value);
  });
  return copy as T;
}

/** For beforeSendSpan: the page-speed measurements. */
export function cleanSpan<T extends { name: string; attributes: object }>(span: T): T {
  const attributes = clean(span.attributes) as Record<string, unknown>;
  // The router also sends the ids in the address one by one; ours open private trips and live locations.
  for (const key of Object.keys(attributes)) if (/param\w*\.id$/.test(key)) delete attributes[key];
  return { ...span, name: cleanText(span.name), attributes };
}
