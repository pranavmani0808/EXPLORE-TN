import { createFileRoute, redirect } from "@tanstack/react-router";

// The old "AI Route Plan" page called a backend endpoint that isn't deployed
// (/api/v1/ai_travel/plan), so it always failed. The live AI trip planner is
// /planner; keep old /ai-plan links working by sending them there.
export const Route = createFileRoute("/ai-plan")({
  beforeLoad: () => {
    throw redirect({ to: "/planner" });
  },
});
