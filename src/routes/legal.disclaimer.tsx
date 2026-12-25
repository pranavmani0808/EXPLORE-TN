import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Info, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/legal/disclaimer")({
  head: () => ({
    meta: [
      { title: "Disclaimer & Accessibility | ExploreTN" },
      { name: "description", content: "ExploreTN route accuracy disclaimer, trail safety notices, and digital accessibility (WCAG 2.1 AA) commitment." },
    ],
  }),
  component: DisclaimerPage,
});

function DisclaimerPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-sky-50 text-slate-800 font-sans">
      <header className="border-b border-sky-100 bg-white backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-sky-700">
            <Info className="size-6 text-sky-700" />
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
            {t("Disclaimer")}
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t("Disclaimer & Accessibility Statement")}</h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm">
            {t("Important notices regarding map routing accuracy, weather conditions, and digital accessibility standards.")}
          </p>
        </div>

        <div className="prose prose-invert max-w-none space-y-8 text-slate-700 text-sm leading-relaxed">
          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("1. Navigation & Route Accuracy Disclaimer")}</h2>
            <p>{t("Maps, trail elevations, and estimated travel times are provided for informational purposes. Monsoon road conditions, hair-pin turn restrictions, and forest checkpost timings across Tamil Nadu may change without notice.")}</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("2. Digital Accessibility Statement (WCAG 2.1 AA)")}</h2>
            <p>{t("ExploreTN is committed to digital accessibility for travelers of all abilities. We strive to adhere to Web Content Accessibility Guidelines (WCAG 2.1 AA) including keyboard navigation, high contrast map modes, and screen reader compatibility.")}</p>
            <p className="mt-2">{t("If you experience accessibility barriers on ExploreTN, tell us through")} <Link to="/support" className="text-sky-700 underline">{t("the support page")}</Link>.</p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-sky-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <Link to="/legal/privacy" className="hover:text-sky-700">{t("Privacy Policy")}</Link>
            <Link to="/legal/terms" className="hover:text-sky-700">{t("Terms of Service")}</Link>
          </div>
          <p>{t("© 2026 ExploreTN. All rights reserved.")}</p>
        </div>
      </main>
    </div>
  );
}
