import { createFileRoute, redirect } from "@tanstack/react-router";
import { exploreTarget } from "@/lib/interests";

/** Merged into /places. Old links and bookmarks land on the matching interest. */
export const Route = createFileRoute("/explore/$category")({
  beforeLoad: ({ params }) => {
    throw redirect({ ...exploreTarget(params.category), statusCode: 301 });
  },
});
