import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/site/app-shell";
import { useT } from "@/hooks/use-lang";
import { supabase } from "@/lib/supabase-client";

const DESCRIPTION = "Travel guides written by people exploring Tamil Nadu.";

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: [
      { title: "Guides — ExploreTN" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Guides — ExploreTN" },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: GuidesPage,
});

interface GuidePost {
  id: string;
  title: string;
  body: string;
  author_name: string;
  published_at: string | null;
}

/** Approved guides only. The page is linked from the menus once there are at least three. */
function GuidesPage() {
  const t = useT();
  const guides = useQuery({
    queryKey: ["guide-posts"],
    queryFn: async () => {
      const { data } = await supabase
        .from("guide_posts")
        .select("id, title, body, author_name, published_at")
        .eq("status", "approved")
        .order("published_at", { ascending: false });
      return (data ?? []) as GuidePost[];
    },
  });

  return (
    <AppShell>
      <PageHeader
        eyebrow="ExploreTN"
        title={t("Guides")}
        description={t("Travel guides written by people exploring Tamil Nadu.")}
      />
      <div className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        {guides.isPending ? (
          <p role="status">{t("Loading…")}</p>
        ) : guides.data?.length ? (
          <ul className="space-y-6">
            {guides.data.map((g) => (
              <li key={g.id} className="rounded-2xl border border-border bg-white p-6">
                <h2 className="font-display text-xl font-bold text-foreground">{g.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{g.author_name}</p>
                <p className="mt-3 whitespace-pre-line text-base text-foreground/80">{g.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-border bg-white p-8">
            <p className="text-lg font-semibold text-foreground">{t("No guides yet.")}</p>
            <Link
              to="/places"
              className="mt-2 inline-flex min-h-11 items-center font-bold text-primary hover:underline"
            >
              {t("Browse places")}
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}
