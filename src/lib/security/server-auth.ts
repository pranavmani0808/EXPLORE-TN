/**
 * Server-only authentication helpers for the ExploreTN API layer.
 * Verifies Clerk sessions presented by clients and resolves platform roles.
 *
 * NEVER import this module from client components: it requires the
 * Supabase service key and must stay in the server bundle only.
 */
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { clerkClient } from "@clerk/tanstack-react-start/server";

let adminClient: SupabaseClient | null = null;

function getSupabaseUrl(): string | null {
  return process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"] || null;
}

/**
 * Lazily create the service-role Supabase client. Throws when the server
 * environment is missing required credentials instead of silently degrading
 * to weaker (anon) privileges.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  const url = getSupabaseUrl();
  const serviceKey = process.env["SUPABASE_SECRET_KEY"];
  if (!url || !serviceKey) {
    throw new Error(
      "Supabase admin configuration missing. Set SUPABASE_URL and SUPABASE_SECRET_KEY in the server environment."
    );
  }
  if (adminClient) return adminClient;
  adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const client: SupabaseClient = adminClient;
  return client;
}

export interface VerifiedSession {
  userId: string;
  email: string;
}

export function getBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1]?.trim() || null;
}

/**
 * Validate the caller's Clerk session (Bearer token, or the Clerk session cookie).
 * The returned identity always comes from the verified token, never from the request body.
 */
export async function verifySession(request: Request): Promise<VerifiedSession | null> {
  try {
    const client = clerkClient();
    const state = await client.authenticateRequest(request);
    const userId = state.toAuth()?.userId;
    if (!state.isAuthenticated || !userId) return null;
    const user = await client.users.getUser(userId);
    const email = user.primaryEmailAddress?.emailAddress?.toLowerCase();
    if (!email) return null;
    return { userId, email };
  } catch {
    return null;
  }
}

/**
 * The signed-in Clerk user id (Bearer token or session cookie), or null. Lighter than
 * verifySession: no user lookup, for endpoints that only need someone to be signed in.
 */
export async function verifySignedIn(request: Request): Promise<string | null> {
  try {
    const state = await clerkClient().authenticateRequest(request);
    return (state.isAuthenticated && state.toAuth()?.userId) || null;
  } catch {
    return null;
  }
}

/**
 * Resolve the platform role for a user from public.users.
 * Matches on the Clerk user id first, then falls back to email for legacy rows
 * that were created with synthetic ids.
 */
export async function getUserRole(userId: string, email?: string): Promise<string | null> {
  try {
    const admin = getSupabaseAdminClient();
    const query = admin.from("users").select("role, status").eq("id", userId);
    if (email) query.or(`email.eq.${email}`);
    const { data } = await query.maybeSingle();
    return data?.role ?? null;
  } catch {
    return null;
  }
}

export function unauthorized(): Response {
  return new Response(
    JSON.stringify({
      error: "Authentication required. Sign in and send the Clerk session token as a Bearer header.",
    }),
    { status: 401, headers: { "Content-Type": "application/json", "WWW-Authenticate": "Bearer" } }
  );
}

export function forbidden(message = "Administrator privileges required."): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  });
}

export type AdminGuardResult =
  | { ok: true; session: VerifiedSession; role: string }
  | { ok: false; response: Response };

/**
 * Guard for administrator-only endpoints: verifies the caller's Clerk
 * session and confirms their role in public.users.
 */
export async function requireAdmin(request: Request): Promise<AdminGuardResult> {
  const session = await verifySession(request);
  if (!session) return { ok: false, response: unauthorized() };

  const role = (await getUserRole(session.userId, session.email)) || "";
  if (role !== "admin" && role !== "super_admin") return { ok: false, response: forbidden() };

  return { ok: true, session, role };
}
