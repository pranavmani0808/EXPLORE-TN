import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Sparkles, MapPin, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/payment/success")({
  head: () => ({
    meta: [
      { title: "Payment Successful | ExploreTN" },
      { name: "description", content: "Your ExploreTN Pro Adventurer subscription or booking payment was confirmed successfully." },
    ],
  }),
  component: PaymentSuccessPage,
});

function PaymentSuccessPage() {
  return (
    <AppShell>
      <div className="max-w-md mx-auto px-4 pt-32 pb-20 font-sans text-center">
        <div className="bg-white border border-sky-100 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="inline-flex p-4 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-700">
            <CheckCircle2 className="size-12 animate-pulse text-sky-700" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-mono text-sky-700 uppercase tracking-widest">Payment Confirmed</span>
            <h1 className="text-2xl font-extrabold text-slate-900">Welcome to Pro Adventurer!</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your payment was processed successfully. All premium OSRM route calculations, offline maps, and weather alerts are now unlocked.
            </p>
          </div>

          <div className="p-4 bg-sky-50 rounded-xl border border-sky-100 text-xs font-mono text-left space-y-1">
            <div className="flex justify-between text-slate-600"><span>Plan:</span><span className="text-slate-900">Pro Adventurer</span></div>
            <div className="flex justify-between text-slate-600"><span>Amount:</span><span className="text-slate-900">₹499.00</span></div>
            <div className="flex justify-between text-slate-600"><span>Transaction ID:</span><span className="text-sky-700">#TXN-TN920381</span></div>
          </div>

          <div className="space-y-2 pt-2">
            <Link to="/planner">
              <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs py-3 rounded-xl">
                Open AI Travel Planner →
              </Button>
            </Link>
            <Link to="/profile">
              <Button variant="ghost" className="w-full text-slate-600 hover:text-slate-900 text-xs">
                View Profile & Invoices
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
