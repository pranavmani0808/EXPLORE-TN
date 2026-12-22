import { createFileRoute, redirect } from "@tanstack/react-router";
import { exploreTarget } from "@/lib/interests";

/** Merged into /places. Old links and bookmarks land on the matching interest. */
export const Route = createFileRoute("/explore/")({
  validateSearch: (search: Record<string, unknown>): { category?: string } =>
    search.category ? { category: String(search.category) } : {},
  beforeLoad: ({ search }) => {
    throw redirect({ ...exploreTarget(search.category), statusCode: 301 });
  },
});
