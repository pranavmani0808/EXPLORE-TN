import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Plus, Compass, Sparkles, MessageSquare } from "lucide-react";
import { AppShell, PageHeader } from "@/components/site/app-shell";
import { Button } from "@/components/ui/button";
import { places } from "@/data/places";
import { useAuthGuard } from "@/lib/auth-guard-context";

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: [
      { title: "Community Feed — ExplorerTN" },
      {
        name: "description",
        content: "Travel stories from people exploring Tamil Nadu.",
      },
      { property: "og:title", content: "Community Feed — ExplorerTN" },
      { property: "og:description", content: "Travel stories from people exploring Tamil Nadu." },
    ],
  }),
  component: CommunityPage,
});

export interface CommunityPost {
  id: string;
  authorName: string;
  authorLocation: string;
  placeName: string;
  story: string;
  timeAgo: string;
}

function CommunityPage() {
  const { requireAuth, user } = useAuthGuard();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [newPost, setNewPost] = useState({
    authorName: "",
    placeName: "",
    story: "",
  });

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.story.trim()) return;

    const created: CommunityPost = {
      id: `post-${Date.now()}`,
      authorName: user?.name || newPost.authorName || "Explorer",
      authorLocation: "Tamil Nadu",
      placeName: newPost.placeName,
      story: newPost.story,
      timeAgo: "Just now",
    };

    setPosts([created, ...posts]);
    setNewPost({ authorName: "", placeName: "", story: "" });
    setShowShareModal(false);
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Community"
        title="Stories & Travel Journals"
        description="Write about a trip you took in Tamil Nadu."
      />

      <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        {/* Action Header */}
        <div className="flex items-center justify-between gap-4 mb-8 bg-white border border-sky-100 rounded-3xl p-5 shadow-sm text-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-sans">Explorer Community Hub</h2>
            <p className="text-xs text-slate-600 font-mono">Stories from travellers across Tamil Nadu</p>
          </div>
          <Button
            onClick={() => {
              requireAuth(() => {
                setShowShareModal(true);
              }, "Sign in to share your story.");
            }}
            size="sm"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs rounded-2xl shadow-md shadow-sky-500/20 cursor-pointer"
          >
            <Plus className="size-4 mr-1" /> Share a story
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          {/* Main Feed */}
          <div className="space-y-6">
            {posts.length === 0 ? (
              <div className="bg-white border border-sky-100 rounded-3xl p-10 text-center text-slate-800 space-y-4 shadow-sm">
                <div className="inline-flex size-14 place-items-center rounded-2xl bg-sky-50 border border-sky-200 text-sky-600">
                  <Sparkles className="size-7" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 font-sans">Be the First Explorer to Share a Story!</h3>
                  <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 font-mono">
                    No posts yet. Share your secret waterfall finds, hairpins, and travel logs with the Tamil Nadu community.
                  </p>
                </div>
                <Button
                  onClick={() => requireAuth(() => setShowShareModal(true), "Sign in to share your story.")}
                  size="sm"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs rounded-2xl shadow-md shadow-sky-500/20 cursor-pointer mt-2"
                >
                  <Plus className="size-4 mr-1" /> Create First Community Post
                </Button>
              </div>
            ) : (
              posts.map((p) => (
                <motion.article
                  key={p.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm text-slate-800 font-sans"
                >
                  <div className="flex items-center gap-3 p-4 border-b border-slate-100">
                    <span className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground font-black text-sm">
                      {p.authorName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <p className="font-bold text-sm text-slate-900">{p.authorName}</p>
                      <p className="text-xs text-slate-600 font-mono">{p.authorLocation} • {p.timeAgo}</p>
                    </div>
                  </div>
                  <div className="space-y-3 p-5">
                    <h3 className="font-extrabold text-base text-slate-900">{p.placeName}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed font-sans">{p.story}</p>
                  </div>
                </motion.article>
              ))
            )}
          </div>

          {/* Right Sidebar: Curated Regional Collections */}
          <aside className="space-y-4">
            <div className="bg-white border border-sky-100 rounded-3xl p-5 shadow-sm text-slate-800 space-y-3">
              <h4 className="font-bold text-sm text-slate-900 font-sans flex items-center gap-2">
                <Compass className="size-4 text-sky-600" /> Places to explore
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {places.slice(0, 4).map((p) => (
                  <Link key={p.slug} to="/place/$slug" params={{ slug: p.slug }} className="group relative block rounded-xl overflow-hidden h-24 border border-sky-100">
                    <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover group-hover:scale-105 transition duration-300" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2 flex items-end">
                      <span className="text-xs font-bold text-white truncate font-sans">{p.name}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Share Story Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-sky-950/45 backdrop-blur-md animate-in fade-in duration-200 font-sans">
          <div className="relative w-full max-w-lg bg-white border border-sky-100 rounded-3xl p-6 shadow-2xl text-slate-900">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-sky-100">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <MessageSquare className="size-5 text-sky-700" /> Share a story
              </h3>
              <button onClick={() => setShowShareModal(false)} className="text-slate-600 hover:text-slate-900">✕</button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={newPost.authorName}
                  onChange={(e) => setNewPost({ ...newPost, authorName: e.target.value })}
                  placeholder="e.g. Karthik Rider"
                  className="w-full bg-sky-50 border border-sky-100 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-sky-400 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Place / Trail Name</label>
                <input
                  type="text"
                  required
                  value={newPost.placeName}
                  onChange={(e) => setNewPost({ ...newPost, placeName: e.target.value })}
                  placeholder="e.g. Kolli Hills Hairpin Pass #42"
                  className="w-full bg-sky-50 border border-sky-100 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-sky-400 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Your Trail Journal / Review</label>
                <textarea
                  rows={4}
                  required
                  value={newPost.story}
                  onChange={(e) => setNewPost({ ...newPost, story: e.target.value })}
                  placeholder="Describe road conditions, fog level, waterfalls flow, and tips..."
                  className="w-full bg-sky-50 border border-sky-100 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-sky-400 font-medium"
                />
              </div>

              <p className="rounded-xl border border-sky-100 bg-sky-50 p-3 text-slate-700">
                Stories are not saved yet. Yours shows only to you and disappears when you leave this page.
              </p>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="px-4 py-2 bg-sky-50 text-slate-900 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold rounded-xl"
                >
                  Show my story
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
