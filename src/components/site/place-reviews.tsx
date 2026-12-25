import { useT } from "@/hooks/use-lang";
import { ListSkeleton } from "@/components/ui/loading-states";
import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { FOCUS, GuideSection } from "@/components/site/guide-parts";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { fetchCommunityPosts, postDate, sendCommunityPost } from "@/lib/community";

/** Reviews written by signed-in visitors and approved in Admin. Nothing is made up when there are none. */
export function PlaceReviews({ slug, name }: { slug: string; name: string }) {
  const t = useT();
  const { requireAuth, user } = useAuthGuard();
  const reviews = useQuery({
    queryKey: ["reviews", slug],
    queryFn: () => fetchCommunityPosts("review", slug),
    staleTime: 60_000,
    retry: false,
  });
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setOpen(false);
    setRating(0);
    setText("");
    setMessage(null);
  }, [slug]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) return setMessage({ ok: false, text: "Choose how many stars first." });
    setSending(true);
    setMessage(null);
    try {
      await sendCommunityPost({
        kind: "review",
        authorName: user?.name,
        subject: name,
        subjectSlug: slug,
        rating,
        body: text.trim(),
      });
      setOpen(false);
      setText("");
      setRating(0);
      setMessage({ ok: true, text: "Thank you. Your review shows here after our team checks it." });
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setSending(false);
    }
  };

  const list = reviews.data ?? [];
  return (
    <GuideSection id="reviews" title={t("Reviews from visitors")}>
      {reviews.isPending ? (
        <ListSkeleton label={t("Loading reviews")} rows={2} />
      ) : list.length === 0 ? (
        <p className="text-body text-slate-700">{t("No reviews yet")}</p>
      ) : (
        <ul className="max-w-2xl divide-y divide-sky-100">
          {list.map((r) => (
            <li key={r.id} className="py-4 first:pt-0">
              <p className="flex flex-wrap items-center gap-x-3 text-body font-semibold">
                {r.author_name}
                {r.rating && (
                  <span
                    role="img"
                    aria-label={t("{rating} out of 5 stars", { rating: r.rating })}
                    className="flex text-amber-500"
                  >
                    {Array.from({ length: r.rating }, (_, i) => (
                      <Star key={i} className="size-4 fill-current" aria-hidden />
                    ))}
                  </span>
                )}
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-body text-slate-700">
                {r.body}
              </p>
              <p className="mt-1 text-sm text-slate-600">{postDate(r.created_at)}</p>
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <form onSubmit={send} className="mt-5 max-w-xl space-y-4">
          <fieldset>
            <legend className="text-sm font-medium">{t("Your rating")}</legend>
            <div className="mt-1 flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className="grid size-11 cursor-pointer place-items-center rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-[#0670B8]"
                >
                  <input
                    type="radio"
                    name="rating"
                    value={n}
                    checked={rating === n}
                    onChange={() => setRating(n)}
                    className="sr-only"
                    aria-label={n === 1 ? t("1 star") : t("{n} stars", { n })}
                  />
                  <Star
                    className={`size-7 ${n <= rating ? "fill-amber-400 text-amber-500" : "text-slate-400"}`}
                    aria-hidden
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="review-text" className="text-sm font-medium">
              {t("Your review")}
            </label>
            <textarea
              id="review-text"
              rows={4}
              required
              maxLength={2000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("Road, parking, crowd or timings on the day you went")}
              className={`mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-body placeholder:text-slate-500 ${FOCUS}`}
            />
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className={`inline-flex min-h-11 items-center rounded-xl bg-[#0670B8] px-5 text-button font-semibold text-white transition-colors enabled:hover:bg-[#055A94] disabled:bg-slate-200 disabled:text-slate-600 ${FOCUS}`}
            >
              {sending ? t("Sending") : t("Send review")}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`min-h-11 rounded-xl px-4 text-button font-semibold text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
            >
              {t("Cancel")}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() =>
            requireAuth(() => {
              setMessage(null);
              setOpen(true);
            }, `Sign in to review ${name}.`)
          }
          className={`mt-5 inline-flex min-h-11 items-center rounded-xl border border-sky-200 px-5 text-button font-semibold text-[#0670B8] transition-colors hover:bg-sky-50 ${FOCUS}`}
        >
          {t("Write a review")}
        </button>
      )}
      <p
        role="status"
        className={`mt-3 text-sm ${message && !message.ok ? "text-rose-700" : "text-slate-700"}`}
      >
        {t(message?.text)}
      </p>
    </GuideSection>
  );
}
