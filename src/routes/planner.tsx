import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { TripChatPlanner } from "@/components/site/trip-chat-planner";

const description =
  "Tell us where you want to go and for how many days, and get a day by day plan with a map, weather and a PDF to download.";

export const Route = createFileRoute("/planner")({
  // Links from other pages name a destination; older shared links carry a whole prompt.
  validateSearch: (
    search: Record<string, unknown>,
  ): { destination?: string | undefined; prompt?: string | undefined } => {
    const text = (value: unknown) =>
      String(value ?? "")
        .trim()
        .slice(0, 200) || undefined;
    return { destination: text(search["destination"]), prompt: text(search["prompt"]) };
  },
  head: () => ({
    meta: [
      { title: "Trip Planner — ExploreTN" },
      { name: "description", content: description },
      { property: "og:title", content: "Trip Planner — ExploreTN" },
      { property: "og:description", content: description },
    ],
  }),
  component: PlannerPage,
});

function PlannerPage() {
  const { prompt, destination } = Route.useSearch();
  // "Gingee (Rajagiri & Krishnagiri)" is about Gingee; Krishnagiri alone is another town.
  const ask = prompt ?? destination?.replace(/ *\(.*?\)/g, "");
  return (
    <AppShell>
      <TripChatPlanner key={ask ?? ""} ask={ask} />
    </AppShell>
  );
}
