import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CreditCard, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/legal/refunds")({
  head: () => ({
    meta: [
      { title: "Refund Policy | ExploreTN" },
      { name: "description", content: "ExploreTN is free and takes no payments, so there is nothing to refund." },
    ],
  }),
  component: RefundPolicyPage,
});

function RefundPolicyPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-sky-50 text-slate-800 font-sans">
      <header className="border-b border-sky-100 bg-white backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-sky-700">
            <CreditCard className="size-6 text-sky-700" />
            <span>{t("ExploreTN Legal")}</span>
          </Link>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span>{t("Last Updated: September 2026")}</span>
            <Link to="/">
              <Button size="sm" variant="outline" className="border-sky-100 text-xs">
                {t("Back to Site")}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="space-y-4 text-center mb-12">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-700 border border-sky-500/20">
            {t("Free to use")}
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t("Refund & Cancellation Policy")}</h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm">
            {t("ExploreTN is free. There are no packages and no booking charges.")}
          </p>
        </div>

        <p className="mb-8 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-slate-800">
          {t("ExploreTN takes no payments, so there is nothing to refund. If you booked an event or a stay on another website, ask that website about refunds.")}
        </p>

        <div className="mt-12 pt-8 border-t border-sky-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <Link to="/legal/terms" className="hover:text-sky-700">{t("Terms of Service")}</Link>
          </div>
          <p>{t("© 2026 ExploreTN. All rights reserved.")}</p>
        </div>
      </main>
    </div>
  );
}
