import { createFileRoute, redirect } from "@tanstack/react-router";

/** Merged into /map. Old links still work. */
export const Route = createFileRoute("/discover")({
  beforeLoad: () => {
    throw redirect({ to: "/map", statusCode: 301 });
  },
});
