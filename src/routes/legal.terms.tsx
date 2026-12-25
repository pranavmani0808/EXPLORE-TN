import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Scale, FileText, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/legal/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — ExploreTN" },
      {
        name: "description",
        content: "ExploreTN terms of service, platform usage guidelines, itinerary booking policies, and traveler legal agreements.",
      },
    ],
  }),
  component: TermsOfServicePage,
});

function TermsOfServicePage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-sky-50 text-slate-800 font-sans">
      <header className="border-b border-sky-100 bg-white backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-sky-700">
            <Scale className="size-6 text-sky-700" />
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
            {t("Terms & User Agreement")}
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t("Terms of Service")}</h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm">
            {t("Rules, guidelines, and terms governing your use of ExploreTN trip planning, navigation maps, and community trails.")}
          </p>
        </div>

        <div className="prose prose-invert max-w-none space-y-8 text-slate-700 text-sm leading-relaxed">
          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("1. Acceptance of Terms")}</h2>
            <p>{t("By accessing or using ExploreTN, you agree to be bound by these Terms of Service, all applicable laws, and local travel regulations across Tamil Nadu.")}</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("2. Responsible Travel & Safety Disclaimer")}</h2>
            <p>{t("ExploreTN provides route suggestions for waterfalls, ghat roads, and trekking trails. Users are responsible for verifying local weather warnings, forest department permits, and road conditions before embarking on trips.")}</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("3. User Conduct & Community Content")}</h2>
            <p>{t("Users uploading reviews, trail notes, or photos must adhere to our Community Guidelines. Spam, defamatory content, or unauthorized commercial solicitation is strictly prohibited.")}</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("4. Intellectual Property")}</h2>
            <p>{t("All map layouts, custom trail algorithms, illustrations, and branding belong to ExploreTN. User-contributed photos remain the property of their respective creators.")}</p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-sky-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <Link to="/legal/privacy" className="hover:text-sky-700">{t("Privacy Policy")}</Link>
            <Link to="/legal/cookies" className="hover:text-sky-700">{t("Cookie Policy")}</Link>
            <Link to="/legal/refunds" className="hover:text-sky-700">{t("Refund Policy")}</Link>
          </div>
          <p>{t("© 2026 ExploreTN. All rights reserved.")}</p>
        </div>
      </main>
    </div>
  );
}
