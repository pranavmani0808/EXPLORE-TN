// src/lib/supabase-client.ts
import { createBrowserClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The Vercel build may omit VITE_SUPABASE_* values, which left browsers without a database. Both
// values are public (shipped to every browser; row-level security protects user data).
// Never put SUPABASE_SECRET_KEY in this file.
const runtimeEnv: Record<string, string | undefined> =
  typeof process !== "undefined" ? process.env : {};

export const supabaseUrl =
  import.meta.env?.["VITE_SUPABASE_URL"] ||
  runtimeEnv["VITE_SUPABASE_URL"] ||
  runtimeEnv["SUPABASE_URL"] ||
  "https://ajxnljrhueiiuwavbrra.supabase.co";

export const supabaseAnonKey =
  import.meta.env?.["VITE_SUPABASE_ANON_KEY"] ||
  runtimeEnv["VITE_SUPABASE_ANON_KEY"] ||
  runtimeEnv["SUPABASE_PUBLISHABLE_KEY"] ||
  "sb_publishable_7iBDUCQZQoCO6zg6KamalA_kdzdjk-8";

// Standard Supabase Auth session (cookies in the browser via @supabase/ssr so SSR loaders and
// server API routes read the same session).
export const supabase: SupabaseClient =
  typeof window !== "undefined"
    ? createBrowserClient(supabaseUrl, supabaseAnonKey)
    : createClient(supabaseUrl, supabaseAnonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

/** Current Supabase Auth access token (null when signed out or on the server). */
export async function getSupabaseAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

/**
 * True when Supabase Auth says this browser's login no longer exists: the account was deleted or its
 * session was ended. The browser keeps its own copy for up to an hour, so it has to ask.
 * A network or server fault is not an answer, so it returns false.
 */
export async function isLoginGone(): Promise<boolean> {
  try {
    const { error } = await supabase.auth.getUser();
    return error?.name === "AuthSessionMissingError" || error?.status === 401 || error?.status === 403;
  } catch {
    return false;
  }
}

/**
 * Create a Supabase client that uses the service-role key.
 * Only call this on the server (e.g., in API routes).
 */
export function createServerSupabaseClient() {
  const serviceKey = process.env["SUPABASE_SECRET_KEY"]!;
  return createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
