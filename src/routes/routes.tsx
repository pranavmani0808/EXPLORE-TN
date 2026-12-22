import { createFileRoute, redirect } from "@tanstack/react-router";
import { readMapSearch } from "@/lib/map-search";

/** Merged into /map. Old links and bookmarks still work. */
export const Route = createFileRoute("/routes")({
  validateSearch: readMapSearch,
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/map", search, statusCode: 301 });
  },
});
