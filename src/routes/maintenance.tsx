import { createFileRoute } from "@tanstack/react-router";
import { Wrench, Clock, Compass } from "lucide-react";
import { useT } from "@/hooks/use-lang";
import { AppShell } from "@/components/site/app-shell";

export const Route = createFileRoute("/maintenance")({
  head: () => ({
    meta: [
      { title: "Site maintenance | ExploreTN" },
      { name: "description", content: "We are updating ExploreTN. The site will be back shortly." },
    ],
  }),
  component: MaintenancePage,
});

function MaintenancePage() {
  const t = useT();
  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 font-sans text-center">
        <div className="max-w-md bg-white border border-sky-100 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="inline-flex p-4 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-700">
            <Wrench className="size-12 animate-pulse text-sky-700" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-mono text-sky-700 uppercase tracking-widest flex items-center justify-center gap-1">
              <Clock className="size-3" /> {t("Site maintenance")}
            </span>
            <h1 className="text-3xl font-black text-slate-900">{t("We'll be right back!")}</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t("We are updating ExploreTN. The site will be back shortly.")}
            </p>
          </div>

          <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100 text-xs font-mono text-slate-600 space-y-1">
            <div className="flex justify-between"><span>{t("Status:")}</span><span className="text-sky-700 font-bold">{t("Updating")}</span></div>
            <div className="flex justify-between"><span>{t("Expected time:")}</span><span className="text-slate-900">{t("15 minutes")}</span></div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
