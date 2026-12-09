// src/lib/supabase-client.ts
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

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
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  accessToken: getClerkSessionToken,
})

/**
 * Create a Supabase client that uses the service‑role key.
 * Only call this on the server (e.g., in API routes).
 */
export function createServerSupabaseClient() {
  const serviceKey = process.env.SUPABASE_SECRET_KEY!
  return createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
