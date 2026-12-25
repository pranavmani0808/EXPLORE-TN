import { createClient } from "@supabase/supabase-js";
import { reportServerError } from "./sentry.server";
import { z } from "zod";
import { supabaseAnonKey, supabaseUrl } from "./supabase-client";
import { checkRateLimit, getClientIp } from "./security/rate-limiter";
import { getBearerToken, verifySignedIn } from "./security/server-auth";

const PostInput = z.object({
  kind: z.enum(["story", "review", "festival", "event_interest"]),
  authorName: z.string().trim().max(60).optional(),
  contact: z.union([z.literal(""), z.string().trim().email().max(120)]).optional(),
  subject: z.string().trim().min(1).max(120),
  subjectSlug: z.string().trim().max(120).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  body: z.string().trim().min(1).max(2000),
  photo: z
    .string()
    .max(800_000)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/)
    .optional(),
});

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

/** POST /api/v1/community/posts: saves a signed-in visitor's post as pending, for Admin to check. */
export async function handleCommunityPost(request: Request): Promise<Response> {
  const userId = await verifySignedIn(request);
  if (!userId) return json({ error: "Sign in first" }, 401);
  for (const key of [`community:${userId}`, `community-ip:${getClientIp(request)}`]) {
    const { allowed } = await checkRateLimit(key, { limit: 10, windowMs: 3_600_000 });
    if (!allowed) return json({ error: "Too many posts" }, 429);
  }

  const raw = await request.text();
  if (raw.length > 830_000) return json({ error: "Too large" }, 413);
  let input;
  try {
    input = PostInput.safeParse(JSON.parse(raw));
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (!input.success) return json({ error: "Invalid post" }, 400);
  const post = input.data;

  // The sender comes from the checked session above, never from the request body.
  // The visitor's own token goes to the database, which takes the author from it.
  const token = getBearerToken(request);
  const asVisitor = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
    ...(token && { accessToken: async () => token }),
  });
  const args = {
    p_kind: post.kind,
    p_author_id: userId,
    p_author_name: post.authorName ?? null,
    p_contact: post.contact || null,
    p_subject: post.subject,
    p_subject_slug: post.subjectSlug ?? null,
    p_rating: post.rating ?? null,
    p_body: post.body,
    p_photo: post.photo ?? null,
  };
  let { error } = await asVisitor.rpc("submit_community_post", args);
  // PGRST3xx: the database did not accept the token. Until the Phase 2 migration the
  // function is still open without one, so posting keeps working.
  if (error?.code?.startsWith("PGRST3")) {
    const anon = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
    ({ error } = await anon.rpc("submit_community_post", args));
  }
  if (!error) return json({ status: "pending" }, 201);
  if (error.message.includes("too_many")) return json({ error: "Too many posts" }, 429);
  console.error("[community]", error.message);
  reportServerError(error, "community");
  return json({ error: "Could not save" }, 503);
}
