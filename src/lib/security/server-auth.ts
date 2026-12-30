/**
 * Server-only authentication helpers for the ExploreTN API layer.
 * Verifies Supabase Auth sessions (Authorization Bearer token or SSR session cookies)
 * and resolves platform roles from public.users.
 *
 * NEVER import this module from client components: it uses the Supabase
 * service-role key when performing admin lookups/mutations.
 */
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "../supabase-client";
import { createRequestSupabaseClient } from "../supabase-server";
import { isBlocked } from "./account-rows";

let adminClient: SupabaseClient | null = null;

function getSupabaseUrl(): string | null {
  return process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"] || supabaseUrl || null;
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
      "Supabase admin configuration missing. Set SUPABASE_URL and SUPABASE_SECRET_KEY in the server environment.",
    );
  }
  if (adminClient) return adminClient;
  adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return adminClient;
}

export interface VerifiedSession {
  userId: string;
  email: string;
  /** When this user last signed in (not refreshed), from Supabase Auth. */
  signedInAt?: string;
}

export function getBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1]?.trim() || null;
}

async function resolveAuthenticatedUser(request: Request): Promise<User | null> {
  const token = getBearerToken(request);
  const client = createRequestSupabaseClient(request);
  const { data, error } = token
    ? await client.auth.getUser(token)
    : await client.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

/**
 * Validate the caller's Supabase Auth session (Bearer token or SSR session cookies).
 * The returned identity always comes from Supabase Auth, never from the request body.
 */
export async function verifySession(request: Request): Promise<VerifiedSession | null> {
  try {
    const user = await resolveAuthenticatedUser(request);
    if (!user) return null;
    const email = (user.email || "").toLowerCase();
    // Accounts can match older rows by email, so require a confirmed email.
    if (!email || (!user.email_confirmed_at && !user.confirmed_at)) return null;
    return { userId: user.id, email, ...(user.last_sign_in_at && { signedInAt: user.last_sign_in_at }) };
  } catch {
    return null;
  }
}

/**
 * The signed-in Supabase user id (Bearer token or SSR cookie), or null.
 */
export async function verifySignedIn(request: Request): Promise<string | null> {
  try {
    const user = await resolveAuthenticatedUser(request);
    return user?.id || null;
  } catch {
    return null;
  }
}

/**
 * Create a caller-scoped Supabase client using either the request Bearer token
 * or SSR session cookies so PostgREST/RPC sees auth.uid().
 */
export function getUserScopedSupabaseClient(request: Request, responseHeaders?: Headers): SupabaseClient {
  const token = getBearerToken(request);
  if (token) {
    return createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
  }
  return createRequestSupabaseClient(request, responseHeaders);
}

/**
 * Resolve the platform role for a user from public.users.
 * Matches on user id first, then falls back to email for legacy rows
 * that were created with other ids. A suspended account has no role.
 */
export async function getUserRole(userId: string, email?: string): Promise<string | null> {
  try {
    const admin = getSupabaseAdminClient();
    const columns = "role, status, suspended_until";
    let { data } = await admin.from("users").select(columns).eq("id", userId).maybeSingle();
    if (!data && email) {
      ({ data } = await admin.from("users").select(columns).eq("email", email).maybeSingle());
    }
    if (!data || isBlocked(data)) return null;
    return data.role ?? null;
  } catch {
    return null;
  }
}

export function unauthorized(): Response {
  return new Response(
    JSON.stringify({
      error: "Authentication required. Sign in to continue.",
    }),
    { status: 401, headers: { "Content-Type": "application/json", "WWW-Authenticate": "Bearer" } },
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
 * Guard for administrator-only endpoints: verifies the caller's Supabase Auth
 * session and confirms their role in public.users.
 */
export async function requireAdmin(request: Request): Promise<AdminGuardResult> {
  const session = await verifySession(request);
  if (!session) return { ok: false, response: unauthorized() };

  const role = (await getUserRole(session.userId, session.email)) || "";
  if (role !== "admin" && role !== "super_admin") return { ok: false, response: forbidden() };

  return { ok: true, session, role };
}
