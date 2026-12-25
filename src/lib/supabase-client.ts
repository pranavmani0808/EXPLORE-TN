// src/lib/supabase-client.ts
import { createClient } from "@supabase/supabase-js"

// The Vercel build has no VITE_SUPABASE_* values, which left every browser without a database. Both values are
// public (every visitor's browser receives them; row level security guards the data), so they can be defaults here.
// The secret key must never be added to this file.
const runtimeEnv: Record<string, string | undefined> =
  typeof process !== "undefined" ? process.env : {}
export const supabaseUrl =
  import.meta.env?.["VITE_SUPABASE_URL"] ||
  runtimeEnv["VITE_SUPABASE_URL"] ||
  runtimeEnv["SUPABASE_URL"] ||
  "https://ajxnljrhueiiuwavbrra.supabase.co"
export const supabaseAnonKey =
  import.meta.env?.["VITE_SUPABASE_ANON_KEY"] ||
  runtimeEnv["VITE_SUPABASE_ANON_KEY"] ||
  runtimeEnv["SUPABASE_PUBLISHABLE_KEY"] ||
  "sb_publishable_7iBDUCQZQoCO6zg6KamalA_kdzdjk-8"

/** Clerk session token of the signed-in user (null when signed out or on the server). */
export async function getClerkSessionToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const clerkWindow = window as unknown as {
      Clerk?: { session?: { getToken: () => Promise<string | null> } };
    };
    return (await clerkWindow.Clerk?.session?.getToken()) ?? null;
  } catch {
    return null;
  }
}

// Sign-in is handled by Clerk. Supabase accepts the Clerk session token through its
// Clerk third-party auth integration, so RLS sees the Clerk user id in auth.jwt()->>'sub'.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  accessToken: getClerkSessionToken,
})

/**
 * Create a Supabase client that uses the service‑role key.
 * Only call this on the server (e.g., in API routes).
 */
export function createServerSupabaseClient() {
  const serviceKey = process.env["SUPABASE_SECRET_KEY"]!
  return createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
