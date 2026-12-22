import { createFileRoute, Link } from "@tanstack/react-router";
import { Cookie, Settings2, ShieldCheck, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/legal/cookies")({
  head: () => ({
    meta: [
      { title: "Cookie Policy & Data Preferences — ExplorerTN" },
      {
        name: "description",
        content: "ExploreTN cookie usage policy, session analytics, map caching preferences, and tracking consent settings.",
      },
    ],
  }),
  component: CookiePolicyPage,
});

export interface CookieSettings {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  preferences: boolean;
}

const COOKIE_CONSENT_KEY = "explorertn_cookie_preferences";

function CookiePolicyPage() {
  const [settings, setSettings] = useState<CookieSettings>({
    essential: true,
    analytics: true,
    marketing: false,
    preferences: true,
  });

  useEffect(() => {
    const saved = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (saved) {
      try {
        setSettings(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(settings));
    toast.success("Cookie preferences saved successfully!");
  };

  return (
    <div className="min-h-screen bg-sky-50 text-slate-800 font-sans">
      <header className="border-b border-sky-100 bg-white backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-sky-700">
            <Cookie className="size-6 text-sky-700" />
            <span>ExploreTN Legal</span>
          </Link>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span>Last Updated: September 2026</span>
            <Link to="/">
              <Button size="sm" variant="outline" className="border-sky-100 text-xs">
                Back to Site
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="space-y-4 text-center mb-12">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-700 border border-sky-500/20">
            Cookie Policy vs. Cookie Preferences
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">Cookie Policy & Preferences</h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm">
            GDPR-compliant cookie transparency and user control center. Control what data ExploreTN stores on your device.
          </p>
        </div>

        {/* Preferences Control Panel */}
        <div className="bg-white border border-sky-100 rounded-2xl p-6 mb-12 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-sky-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Settings2 className="size-5 text-sky-700" /> Live Cookie Preferences Control
              </h2>
              <p className="text-xs text-slate-600">Toggle tracking permissions in real time.</p>
            </div>
            <Button size="sm" onClick={handleSave} className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs">
              Save Settings
            </Button>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-sky-50 border border-sky-100">
              <div>
                <h4 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                  Essential & Security Cookies <span className="text-xs px-2 py-0.5 rounded bg-sky-500/20 text-sky-700 border border-sky-500/30">Mandatory</span>
                </h4>
                <p className="text-xs text-slate-600 mt-1">Used for user authentication, guest session drafts, map tile caching, and CSRF protection.</p>
              </div>
              <Switch checked disabled />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-sky-50 border border-sky-100">
              <div>
                <h4 className="font-semibold text-slate-900 text-sm">Analytics & Route Performance</h4>
                <p className="text-xs text-slate-600 mt-1">Anonymized telemetry to help us speed up map route calculations and fix app errors.</p>
              </div>
              <Switch
                checked={settings.analytics}
                onCheckedChange={(checked) => setSettings((s) => ({ ...s, analytics: checked }))}
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-sky-50 border border-sky-100">
              <div>
                <h4 className="font-semibold text-slate-900 text-sm">Personalization & Offline Maps</h4>
                <p className="text-xs text-slate-600 mt-1">Remembers your favorite districts, offline map boundaries, and customized travel filters.</p>
              </div>
              <Switch
                checked={settings.preferences}
                onCheckedChange={(checked) => setSettings((s) => ({ ...s, preferences: checked }))}
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-sky-50 border border-sky-100">
              <div>
                <h4 className="font-semibold text-slate-900 text-sm">Partner Homestays & Marketing</h4>
                <p className="text-xs text-slate-600 mt-1">Used to showcase verified local homestays and eco-resort discounts based on your destination.</p>
              </div>
              <Switch
                checked={settings.marketing}
                onCheckedChange={(checked) => setSettings((s) => ({ ...s, marketing: checked }))}
              />
            </div>
          </div>
        </div>

        {/* Detailed Explanation */}
        <div className="prose prose-invert max-w-none space-y-8 text-slate-700 text-sm leading-relaxed">
          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. What are Cookies?</h2>
            <p>Cookies are small text files placed on your browser or device when you visit ExploreTN. They allow us to store guest trip drafts for up to 30 days without forcing immediate account creation.</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. How to Clear Cookies</h2>
            <p>You can clear cookies directly through your browser settings or click "Save Settings" above with non-essential cookies disabled to erase analytics cookies immediately.</p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-sky-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <Link to="/legal/privacy" className="hover:text-sky-700">Privacy Policy</Link>
            <Link to="/legal/terms" className="hover:text-sky-700">Terms of Service</Link>
          </div>
          <p>© 2026 ExploreTN. All rights reserved.</p>
        </div>
      </main>
    </div>
  );
}
