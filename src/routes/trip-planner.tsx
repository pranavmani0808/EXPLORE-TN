import { createFileRoute, redirect } from "@tanstack/react-router";

/** Merged into /planner. */
export const Route = createFileRoute("/trip-planner")({
  beforeLoad: () => {
    throw redirect({ to: "/planner", statusCode: 301 });
  },
});
