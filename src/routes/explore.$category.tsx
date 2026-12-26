import { createFileRoute, redirect } from "@tanstack/react-router";
import { exploreTarget } from "@/lib/interests";

/** Merged into /places. Old links and bookmarks land on the matching interest. */
export const Route = createFileRoute("/explore/$category")({
  beforeLoad: ({ params }) => {
    const target = exploreTarget(params.category);
    if (target.to === "/trails/arupadai-veedu") {
      throw redirect({ to: "/trails/$slug", params: { slug: "arupadai-veedu" }, statusCode: 301 });
    }
    if (target.to === "/trails/pancha-bhoota") {
      throw redirect({ to: "/trails/$slug", params: { slug: "pancha-bhoota" }, statusCode: 301 });
    }
    const search = target.search.interest ? { interest: target.search.interest } : {};
    throw redirect({ to: "/places", search, statusCode: 301 });
  },
});
