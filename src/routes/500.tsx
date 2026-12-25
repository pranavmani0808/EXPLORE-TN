import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ServerCrash, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/500")({
  head: () => ({
    meta: [
      { title: "500 Server Error | ExploreTN" },
      { name: "description", content: "Something went wrong on our servers. Please reload or return home." },
    ],
  }),
  component: ServerError500Page,
});

function ServerError500Page() {
  const t = useT();
  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 font-sans text-center">
        <div className="max-w-md bg-white border border-sky-100 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="inline-flex p-4 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-700">
            <ServerCrash className="size-12 text-amber-700" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-mono text-amber-700 uppercase tracking-widest">{t("HTTP 500 Internal Server Error")}</span>
            <h1 className="text-3xl font-black text-slate-900">{t("Something Went Wrong")}</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t("Our servers encountered an unexpected issue while processing map tiles or OSRM route curves. Our engineering team has been notified.")}
            </p>
          </div>

          <div className="flex gap-2 pt-2">
            <Button onClick={() => window.location.reload()} className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs py-3 rounded-xl flex items-center justify-center gap-2">
              <RefreshCw className="size-4" /> {t("Reload Page")}
            </Button>
            <Link to="/" className="flex-1">
              <Button variant="outline" className="w-full border-sky-100 text-slate-700 text-xs py-3 rounded-xl">
                {t("Go Home")}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
