// Stories, place reviews, festival suggestions and event interest. Sending goes through the site's
// own server, which checks the sign-in; everything waits for a check in Admin before it is public.
// Database side: supabase/migrations/20261222_community_posts.sql.
import { getSupabaseAccessToken, supabase } from "@/lib/supabase-client";

export const COMMUNITY_PATH = "/api/v1/community/posts";

export type CommunityKind = "story" | "review" | "festival" | "event_interest";

export type CommunityPost = {
  id: string;
  author_name: string;
  subject: string;
  subject_slug: string | null;
  rating: number | null;
  body: string;
  photo_url: string | null;
  created_at: string;
};

export type NewCommunityPost = {
  kind: CommunityKind;
  authorName?: string | undefined;
  contact?: string;
  subject: string;
  subjectSlug?: string;
  rating?: number;
  body: string;
  photo?: string;
};

/** Approved posts, newest first. Throws when the list cannot be loaded. */
export async function fetchCommunityPosts(
  kind: "story" | "review",
  subjectSlug?: string,
): Promise<CommunityPost[]> {
  let query = supabase
    .from("community_posts")
    .select("id, author_name, subject, subject_slug, rating, body, photo_url, created_at")
    .eq("kind", kind)
    .eq("status", "approved");
  if (subjectSlug) query = query.eq("subject_slug", subjectSlug);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(30);
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Saves a post for checking. Throws an error whose message can be shown to the visitor. */
export async function sendCommunityPost(post: NewCommunityPost): Promise<void> {
  const token = await getSupabaseAccessToken();
  const res = await fetch(COMMUNITY_PATH, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(post),
  }).catch(() => null);
  if (res?.ok) return;
  if (res?.status === 401) throw new Error("Please sign in again, then send it.");
  if (res?.status === 429)
    throw new Error("You have sent a lot in the last hour. Please try again later.");
  if (res?.status === 400) throw new Error("Please check the form and try again.");
  throw new Error("It was not saved. Please try again in a few minutes.");
}

/** A photo from the phone, made small enough to send: at most 1280 px on the long side, JPEG. */
export async function shrinkPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  let size = 1280;
  for (;;) {
    const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.8);
    if (data.length <= 780_000 || size <= 480) return data;
    size = Math.round(size * 0.75);
  }
}

export function postDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
