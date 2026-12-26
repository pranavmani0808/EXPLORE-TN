import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import { getCookies, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { supabaseAnonKey, supabaseUrl } from "./supabase-client";

/** Request/Response Supabase SSR client for custom fetch handlers in src/server.ts. */
export function createRequestSupabaseClient(request: Request, responseHeaders?: Headers) {
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get("Cookie") ?? "").map(({ name, value }) => ({
          name,
          value: value ?? "",
        }));
      },
      setAll(cookiesToSet, headers) {
        if (!responseHeaders) return;
        cookiesToSet.forEach(({ name, value, options }) =>
          responseHeaders.append("Set-Cookie", serializeCookieHeader(name, value, options)),
        );
        Object.entries(headers).forEach(([key, value]) => responseHeaders.set(key, value));
      },
    },
  });
}

/** TanStack Start server client using framework request cookies and response headers. */
export function createStartServerSupabaseClient() {
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return Object.entries(getCookies()).map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) => {
          setCookie(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          setResponseHeader(name, value);
        });
      },
    },
  });
}
