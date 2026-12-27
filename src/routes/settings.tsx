import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { ExplorerSettingsModal } from "@/components/site/explorer-settings-modal";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Explorer Account Settings — ExploreTN" },
      {
        name: "description",
        content:
          "Manage your ExploreTN profile, AI trip planner preferences, saved collections, map styles, and ghat safety alert subscriptions.",
      },
    ],
  }),
  // Read by the router, so the server and the browser open the same tab.
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  component: SettingsPageRoute,
});

function SettingsPageRoute() {
  const navigate = useNavigate();
  const { tab } = Route.useSearch();

  return (
    <AppShell>
      <div className="min-h-screen bg-slate-50 py-12 px-4">
        <ExplorerSettingsModal
          isOpen={true}
          onClose={() => navigate({ to: "/" })}
          defaultTab={tab || "profile"}
        />
      </div>
    </AppShell>
  );
}
