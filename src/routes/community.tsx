import { useT } from "@/hooks/use-lang";
import { ListSkeleton } from "@/components/ui/loading-states";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/site/app-shell";
import { FOCUS } from "@/components/site/guide-parts";
import { SafeImage } from "@/components/ui/safe-image";
import { places } from "@/data/places";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { fetchCommunityPosts, postDate, sendCommunityPost, shrinkPhoto } from "@/lib/community";
import { hasRealPhoto } from "@/lib/place-photos";

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: [
      { title: "Travel stories from visitors — ExploreTN" },
      {
        name: "description",
        content:
          "Trip stories and photos from people who travelled in Tamil Nadu. Share yours too.",
      },
      { property: "og:title", content: "Travel stories from visitors — ExploreTN" },
      {
        property: "og:description",
        content: "Trip stories and photos from people who travelled in Tamil Nadu.",
      },
    ],
  }),
  component: CommunityPage,
});

const PRIMARY = `inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0670B8] px-5 text-button font-semibold text-white transition-colors enabled:hover:bg-[#055A94] disabled:bg-slate-200 disabled:text-slate-600 ${FOCUS}`;
const INPUT = `mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-body placeholder:text-slate-500 ${FOCUS}`;

const PICKS = places.filter((p) => hasRealPhoto(p.image)).slice(0, 4);

function CommunityPage() {
  const t = useT();
  const { requireAuth } = useAuthGuard();
  const [writing, setWriting] = useState(false);
  const [sent, setSent] = useState(false);
  const stories = useQuery({
    queryKey: ["stories"],
    queryFn: () => fetchCommunityPosts("story"),
    staleTime: 60_000,
    retry: false,
  });
  const write = () =>
    requireAuth(() => {
      setSent(false);
      setWriting(true);
    }, "Sign in to share your story.");
  const list = stories.data ?? [];

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-28 font-sans text-[#0B1B33] sm:px-6 sm:pt-32">
        <h1 className="text-h1 font-extrabold tracking-tight">{t("Travel stories")}</h1>
        <p className="mt-3 max-w-[60ch] text-article text-slate-700">
          {t(
            "Trips in Tamil Nadu, told by the people who went. Our team checks every story before it shows here.",
          )}
        </p>
        {!writing && (
          <button type="button" onClick={write} className={`mt-6 ${PRIMARY}`}>
            {t("Share your story")}
          </button>
        )}
        <p role="status" className="mt-3 text-body font-medium text-[#0670B8]">
          {sent && t("Thank you. Your story shows here after our team checks it.")}
        </p>
        {writing && (
          <StoryForm
            onClose={() => setWriting(false)}
            onSent={() => {
              setWriting(false);
              setSent(true);
            }}
          />
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <section aria-label={t("Stories")}>
            {stories.isPending ? (
              <ListSkeleton label={t("Loading stories")} />
            ) : list.length === 0 ? (
              <div className="rounded-2xl bg-sky-50 p-6">
                <h2 className="text-h3 font-bold">{t("No stories yet")}</h2>
                <p className="mt-1 text-body text-slate-700">
                  {t("Been somewhere good? Yours can be the first.")}
                </p>
              </div>
            ) : (
              <ul className="space-y-10">
                {list.map((s) => (
                  <li key={s.id}>
                    <article>
                      {s.photo_url && (
                        <img
                          src={s.photo_url}
                          alt={t("{subject}, photo by {name}", {
                            subject: s.subject,
                            name: s.author_name,
                          })}
                          loading="lazy"
                          className="mb-4 max-h-[32rem] w-full rounded-2xl object-cover"
                        />
                      )}
                      <h2 className="text-h3 font-bold">{s.subject}</h2>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {s.author_name}, {postDate(s.created_at)}
                      </p>
                      <p className="mt-3 max-w-[65ch] whitespace-pre-line text-body text-slate-700">
                        {s.body}
                      </p>
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside aria-labelledby="picks-title">
            <h2 id="picks-title" className="text-h3 font-bold">
              {t("Places to write about")}
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-3">
              {PICKS.map((p) => (
                <li key={p.slug}>
                  <Link
                    to="/place/$slug"
                    params={{ slug: p.slug }}
                    className={`block rounded-xl ${FOCUS}`}
                  >
                    <SafeImage
                      src={p.image}
                      category={p.category}
                      alt=""
                      loading="lazy"
                      className="h-24 w-full rounded-xl object-cover"
                    />
                    <span className="mt-1 block text-sm font-semibold">{t(p.name)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

function StoryForm({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const t = useT();
  const { user } = useAuthGuard();
  const firstField = useRef<HTMLInputElement>(null);
  const [place, setPlace] = useState("");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => firstField.current?.focus(), []);

  const pickPhoto = async (file: File | undefined) => {
    setPhoto(undefined);
    setError("");
    if (!file) return;
    setBusy(true);
    try {
      setPhoto(await shrinkPhoto(file));
    } catch {
      setError("This photo could not be opened. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const wanted = place.trim();
      const slug = places.find((p) => p.name.toLowerCase() === wanted.toLowerCase())?.slug;
      await sendCommunityPost({
        kind: "story",
        authorName: user?.name,
        subject: wanted,
        body: text.trim(),
        ...(slug && { subjectSlug: slug }),
        ...(photo && { photo }),
      });
      onSent();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={send}
      className="max-w-xl space-y-5 rounded-2xl border border-sky-100 bg-sky-50 p-5"
    >
      <div>
        <label htmlFor="story-place" className="text-sm font-semibold">
          {t("Which place?")}
        </label>
        <input
          ref={firstField}
          id="story-place"
          required
          maxLength={120}
          list="story-places"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          className={INPUT}
        />
        <datalist id="story-places">
          {places.map((p) => (
            <option key={p.slug} value={p.name} />
          ))}
        </datalist>
      </div>
      <div>
        <label htmlFor="story-text" className="text-sm font-semibold">
          {t("How was it?")}
        </label>
        <textarea
          id="story-text"
          required
          rows={5}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("What you saw, how you got there, what others should know")}
          className={INPUT}
        />
      </div>
      <div>
        <label htmlFor="story-photo" className="text-sm font-semibold">
          {t("Photo you took (optional)")}
        </label>
        <input
          id="story-photo"
          type="file"
          accept="image/*"
          onChange={(e) => void pickPhoto(e.target.files?.[0])}
          className={`mt-1 block w-full text-sm file:mr-3 file:min-h-11 file:rounded-xl file:border-0 file:bg-white file:px-4 file:font-semibold file:text-[#0670B8] ${FOCUS}`}
        />
        {photo && (
          <img src={photo} alt={t("Your photo")} className="mt-3 h-40 rounded-xl object-cover" />
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-rose-700">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button type="submit" disabled={busy || !place.trim() || !text.trim()} className={PRIMARY}>
          {busy ? t("Please wait") : t("Send story")}
        </button>
        <button
          type="button"
          onClick={onClose}
          className={`min-h-11 rounded-xl px-4 text-button font-semibold text-[#0670B8] hover:bg-white ${FOCUS}`}
        >
          {t("Cancel")}
        </button>
      </div>
    </form>
  );
}
