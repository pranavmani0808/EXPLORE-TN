import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert, ArrowLeft, Lock } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/403")({
  head: () => ({
    meta: [
      { title: "403 Forbidden | ExploreTN" },
      { name: "description", content: "Access restricted. You do not have authorization to view this resource." },
    ],
  }),
  component: Forbidden403Page,
});

function Forbidden403Page() {
  const t = useT();
  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 font-sans text-center">
        <div className="max-w-md bg-white border border-sky-100 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="inline-flex p-4 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-700">
            <Lock className="size-12 text-rose-700" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-mono text-rose-700 uppercase tracking-widest">{t("HTTP 403 Forbidden")}</span>
            <h1 className="text-3xl font-black text-slate-900">{t("Access Restricted")}</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t("You don't have authorization to view this admin management console or system resource. Super Admin privileges are required.")}
            </p>
          </div>

          <div className="pt-2">
            <Link to="/">
              <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs py-3 rounded-xl flex items-center justify-center gap-2">
                <ArrowLeft className="size-4" /> {t("Return to ExploreTN Home")}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
