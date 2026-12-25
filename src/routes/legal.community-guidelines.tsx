import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/legal/community-guidelines")({
  head: () => ({
    meta: [
      { title: "Community Guidelines | ExploreTN" },
      { name: "description", content: "ExploreTN community code of conduct, Leave No Trace eco-tourism principles, and acceptable use policy for travelers." },
    ],
  }),
  component: CommunityGuidelinesPage,
});

function CommunityGuidelinesPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-sky-50 text-slate-800 font-sans">
      <header className="border-b border-sky-100 bg-white backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-sky-700">
            <Users className="size-6 text-sky-700" />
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
            {t("Acceptable Use & Code of Conduct")}
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t("Community Guidelines & Acceptable Use")}</h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm">
            {t("Fostering respectful travel sharing, eco-friendly tourism, and authentic trail reviews across Tamil Nadu.")}
          </p>
        </div>

        <div className="prose prose-invert max-w-none space-y-8 text-slate-700 text-sm leading-relaxed">
          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("1. Leave No Trace & Eco-Responsibility")}</h2>
            <p>{t("We mandate eco-friendly tourism. Users must not post or encourage trespassing into restricted forest reserves, littering near water bodies, or disturbing wildlife in Western Ghats biosphere reserves.")}</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("2. Authentic Reviews & Safety Hazards")}</h2>
            <p>{t("Reviews must reflect genuine travel experiences. Misleading safety ratings, fake reviews, or hiding road hazards will result in immediate account restriction.")}</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("3. Acceptable Use Policy")}</h2>
            <p>{t("Scraping map tiles, automated bot attacks, or abusing AI travel planning endpoints is strictly prohibited and subject to IP banning.")}</p>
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
