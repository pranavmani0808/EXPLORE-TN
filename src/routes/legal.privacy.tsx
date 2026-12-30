import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Shield, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/legal/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — ExploreTN" },
      {
        name: "description",
        content: "ExploreTN privacy policy, traveler data handling practices, GPS telemetry controls, and user privacy protections.",
      },
    ],
  }),
  component: PrivacyPolicyPage,
});

function PrivacyPolicyPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-sky-50 text-slate-800 font-sans">
      {/* Header */}
      <header className="border-b border-sky-100 bg-white backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-sky-700">
            <Shield className="size-6 text-sky-700" />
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

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="space-y-4 text-center mb-12">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-700 border border-sky-500/20">
            {t("Your data")}
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">{t("Privacy Policy")}</h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm">
            {t("How ExploreTN collects, uses, and safeguards your location data, trip preferences, and personal information when exploring Tamil Nadu.")}
          </p>
        </div>

        <div className="prose prose-invert max-w-none space-y-8 text-slate-700 text-sm leading-relaxed">
          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Lock className="size-5 text-sky-700" /> {t("1. Information We Collect")}
            </h2>
            <p>{t("We collect minimal required information to deliver personalized trip itineraries and maps across Tamil Nadu:")}</p>
            <ul className="list-disc pl-5 space-y-2 mt-2 text-slate-600">
              <li><strong className="font-medium text-slate-800">{t("Account Data:")}</strong> {t("Name, email address, profile picture (from your sign-in provider), and the times you sign in.")}</li>
              <li><strong className="font-medium text-slate-800">{t("Location & Route Data:")}</strong> {t("Precise GPS location when using live navigation (only with explicit permission).")}</li>
              <li><strong className="font-medium text-slate-800">{t("Local Storage & Drafts:")}</strong> {t("Unsaved trip drafts stored on your device via cookies and localStorage.")}</li>
            </ul>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("2. How We Use Your Data")}</h2>
            <p>{t("Your data is used solely to generate custom OSRM/Google Maps travel routes, save bookmarked places, and optimize app performance. We never sell your personal or location data to third-party advertisers.")}</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("3. Your Data Protection Rights")}</h2>
            <p>{t("Your data is handled under India's Digital Personal Data Protection Act, 2023. You have full ownership of your data on ExploreTN. You can request data export, modification, or complete deletion of your account and saved trips at any time by contacting support or using Account Settings.")}</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">{t("4. Contact")}</h2>
            <p>{t("For privacy inquiries or data requests, write to us from")} <Link to="/support" className="text-sky-700 underline">{t("the support page")}</Link>.</p>
          </section>
        </div>

        {/* Navigation Footer */}
        <div className="mt-12 pt-8 border-t border-sky-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <Link to="/legal/terms" className="hover:text-sky-700">{t("Terms of Service")}</Link>
            <Link to="/legal/cookies" className="hover:text-sky-700">{t("Cookie Policy")}</Link>
            <Link to="/legal/security" className="hover:text-sky-700">{t("Security")}</Link>
          </div>
          <p>{t("© 2026 ExploreTN. All rights reserved.")}</p>
        </div>
      </main>
    </div>
  );
}
