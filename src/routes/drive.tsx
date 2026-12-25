import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LiveDriveNavigator } from "@/components/site/live-drive-navigator";
import { decodeStops, type DriveMode } from "@/lib/live-navigation";

const MODES: DriveMode[] = ["driving", "motorcycle", "cycling", "walking"];

// Live turn-by-turn navigation. The planners open it in a new window with
// ?stops=Name~lat~lng|Name~lat~lng (first = start, last = end).
export const Route = createFileRoute("/drive")({
  validateSearch: (search: Record<string, unknown>) => ({
    stops: typeof search["stops"] === "string" ? search["stops"] : undefined,
    mode:
      typeof search["mode"] === "string" && (MODES as string[]).includes(search["mode"])
        ? (search["mode"] as DriveMode)
        : undefined,
    sim:
      typeof search["sim"] === "string" || search["sim"] === 1 || search["sim"] === true
        ? String(search["sim"])
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Live trip navigation — ExploreTN" },
      {
        name: "description",
        content: "Turn-by-turn directions with live GPS tracking for your Tamil Nadu trip.",
      },
      { name: "robots", content: "noindex" },
      { name: "theme-color", content: "#0670B8" },
    ],
  }),
  ssr: false,
  component: DrivePage,
});

function DrivePage() {
  const t = useT();
  const { stops, mode, sim } = Route.useSearch();
  const plan = decodeStops(stops);

  if (plan.length < 2) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-sm text-center space-y-3">
          <h1 className="text-xl font-extrabold text-slate-900">{t("No trip to navigate yet")}</h1>
          <p className="text-sm text-slate-600">
            {t(
              "Add a start and an end in the route planner, then press Start trip to open live navigation.",
            )}
          </p>
          <Link
            to="/map"
            className="inline-block px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-sm"
          >
            {t("Open the route planner")}
          </Link>
        </div>
      </div>
    );
  }

  return <LiveDriveNavigator plan={plan} mode={mode ?? "driving"} simulate={!!sim} />;
}
