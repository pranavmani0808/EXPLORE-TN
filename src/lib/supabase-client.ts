// src/lib/supabase-client.ts
import { createClient } from "@supabase/supabase-js"

// Vite inlines VITE_* at build time. Vercel's sensitive variables may be missing from
// the build, so the server falls back to reading them at runtime.
const runtimeEnv: Record<string, string | undefined> =
  typeof process !== "undefined" ? process.env : {}
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || runtimeEnv.VITE_SUPABASE_URL || runtimeEnv.SUPABASE_URL
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  runtimeEnv.VITE_SUPABASE_ANON_KEY ||
  runtimeEnv.SUPABASE_PUBLISHABLE_KEY

// shortcut: a missing URL used to crash every page at import; now only Supabase calls fail.
// Fix the env vars if this logs.
if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Supabase URL or anon key is not set (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)")
}

/** Clerk session token of the signed-in user (null when signed out or on the server). */
export async function getClerkSessionToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    return (await (window as any).Clerk?.session?.getToken()) ?? null;
  } catch {
    return null;
  }
}

// Sign-in is handled by Clerk. Supabase accepts the Clerk session token through its
// Clerk third-party auth integration, so RLS sees the Clerk user id in auth.jwt()->>'sub'.
export const supabase = createClient(supabaseUrl || "https://supabase-url-missing.invalid", supabaseAnonKey || "missing", {
  accessToken: getClerkSessionToken,
})

/**
 * Create a Supabase client that uses the service‑role key.
 * Only call this on the server (e.g., in API routes).
 */
export function createServerSupabaseClient() {
  const serviceKey = process.env.SUPABASE_SECRET_KEY!
  return createClient(supabaseUrl!, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
