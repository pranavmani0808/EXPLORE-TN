import { createFileRoute, Link } from "@tanstack/react-router";
import { CreditCard, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/legal/refunds")({
  head: () => ({
    meta: [
      { title: "Refund Policy | ExploreTN" },
      { name: "description", content: "ExploreTN refund and cancellation policy for Pro passes, subscriptions, and guided trail bookings in Tamil Nadu." },
    ],
  }),
  component: RefundPolicyPage,
});

function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-sky-50 text-slate-800 font-sans">
      <header className="border-b border-sky-100 bg-white backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-sky-700">
            <CreditCard className="size-6 text-sky-700" />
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
            Customer Protection Policy
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">Refund & Cancellation Policy</h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm">
            Clear guidelines on ExploreTN Pro subscriptions, guided trail passes, cancellation rules, and refund processing.
          </p>
        </div>

        <p className="mb-8 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-slate-800">
          ExploreTN is free to use and takes no payments today. This policy will apply if paid plans or bookings open later.
        </p>

        <div className="prose prose-invert max-w-none space-y-8 text-slate-700 text-sm leading-relaxed">
          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. 14-Day Money-Back Guarantee</h2>
            <p>We offer a hassle-free 14-day full refund guarantee for all ExploreTN Pro Adventurer subscriptions. If you are not completely satisfied with our AI travel planner and offline maps, you can request a 100% refund with no questions asked.</p>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. Guided Trek & Permit Cancellations</h2>
            <ul className="list-disc pl-5 space-y-2 mt-2 text-slate-600">
              <li><strong className="font-medium text-slate-800">More than 48 Hours Before Trip:</strong> Full 100% refund to original payment method.</li>
              <li><strong className="font-medium text-slate-800">24 to 48 Hours Before Trip:</strong> 50% refund or 100% credit towards a future trail booking.</li>
              <li><strong className="font-medium text-slate-800">Less than 24 Hours / Severe Weather:</strong> Full refund if cancelled due to Tamil Nadu Forest Department red alerts or landslides.</li>
            </ul>
          </section>

          <section className="bg-white p-6 rounded-xl border border-sky-100">
            <h2 className="text-xl font-bold text-slate-900 mb-3">3. How to Request a Refund</h2>
            <p>Send an email to <a href="mailto:billing@explorertn.com" className="text-sky-700 underline">billing@explorertn.com</a> with your booking ID. Refunds are credited within 5 to 7 business days.</p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-sky-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <Link to="/legal/terms" className="hover:text-sky-700">Terms of Service</Link>
          </div>
          <p>© 2026 ExploreTN. All rights reserved.</p>
        </div>
      </main>
    </div>
  );
}
