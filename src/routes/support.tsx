import { useT } from "@/hooks/use-lang";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { HelpCircle, Search, LifeBuoy, MessageSquare, PhoneCall, ChevronRight, Check } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support and helplines — ExploreTN" },
      {
        name: "description",
        content:
          "Helpline numbers for travellers in Tamil Nadu, common questions, and a form to write to us.",
      },
    ],
  }),
  component: SupportPage,
});

const FAQS = [
  {
    q: "How does guest trip auto-saving work?",
    a: "When you build an itinerary as a guest, ExploreTN keeps your draft in this browser. When you sign in to save it, the trip moves to your account.",
  },
  {
    q: "Are forest department permits required for Western Ghats treks?",
    a: "Many forest treks need permission from the Tamil Nadu Forest Department. Check with the department before you go.",
  },
  {
    q: "Does the site work without signal?",
    a: "Yes, for pages you save. Press Save for offline on a place or trail page while you have signal, and it opens later without it. Maps still need signal: for those, use Google Maps offline areas.",
  },
  {
    q: "Can I request a custom food or temple trail route?",
    a: "Yes! Use the AI Trip Planner at /planner: tell it where you are starting, where you want to go, how many days and what you like, and it builds a day-by-day plan.",
  },
];

import { SupabaseDatabaseRepository } from "@/lib/supabase-database";
import { getCurrentAuthUser } from "@/lib/auth-rbac";

function SupportPage() {
  const t = useT();
  const [searchQuery, setSearchQuery] = useState("");
  const [ticket, setTicket] = useState({ subject: "", email: "", message: "", location: "Tamil Nadu" });
  const [ticketSubmitted, setTicketSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredFaqs = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket.email || !ticket.message) return;
    setIsSubmitting(true);
    try {
      const user = getCurrentAuthUser();
      const userName = user?.name || ticket.email.split("@")[0] || "Traveler";

      await SupabaseDatabaseRepository.createUserQuery({
        userName,
        userEmail: ticket.email,
        queryType: "General Travel",
        locationContext: ticket.location || "Tamil Nadu",
        subject: ticket.subject || "Traveler Inquiry",
        message: ticket.message,
      });

      setTicketSubmitted(true);
      toast.success(t("Message sent."));
    } catch {
      toast.error(t("Your message could not be sent. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 pt-28 pb-20 font-sans text-slate-800">
        <div className="text-center space-y-3 mb-10">
          <div className="inline-flex p-3 rounded-2xl bg-sky-50 text-sky-600 border border-sky-200">
            <LifeBuoy className="size-8 text-sky-600" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">{t("Help Center & Traveler Support")}</h1>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            {t("Common questions, helpline numbers and a form to write to us.")}
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-xl mx-auto mb-12">
          <Search className="absolute left-4 top-3.5 size-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("Search questions")}
            className="w-full bg-white border border-slate-200 shadow-sm rounded-2xl pl-11 pr-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
          />
        </div>

        {/* FAQs */}
        <div className="space-y-4 mb-14">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="size-5 text-sky-600" /> {t("Frequently Asked Questions")}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFaqs.map((faq, idx) => (
              <div key={idx} className="bg-white border border-sky-100 rounded-xl p-5 space-y-2 shadow-sm">
                <h3 className="font-semibold text-sm text-slate-900">{t(faq.q)}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{t(faq.a)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Contacts Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 mb-12 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-bold text-amber-900 flex items-center gap-2 text-sm">
              <PhoneCall className="size-4 text-amber-600" /> {t("Tamil Nadu Traveler Emergency Helplines")}
            </h2>
            <p className="text-xs text-amber-800">
              {t("State Tourist Helpline:")} <strong>1800-425-31111</strong> {t("• Forest Department:")} <strong>1800 425 4409</strong> {t("• All emergencies:")} <strong>112</strong>
            </p>
          </div>
        </div>

        {/* Support Ticket Submission Form */}
        <div className="bg-white border border-sky-100 rounded-2xl p-6 sm:p-8 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-2">
            <MessageSquare className="size-5 text-sky-600" /> {t("Write to us")}
          </h2>
          <p className="text-xs text-slate-500 mb-6">{t("If a reply is needed, it goes to your email address.")}</p>

          {ticketSubmitted ? (
            <div className="p-6 rounded-xl bg-sky-50 border border-sky-200 text-center space-y-3">
              <Check className="size-8 text-sky-600 mx-auto" />
              <h3 className="font-bold text-slate-900">{t("Message sent")}</h3>
              <p className="text-xs text-slate-600">{t("If a reply is needed, it goes to")} {ticket.email}.</p>
              <Button onClick={() => { setTicket({ subject: "", email: "", message: "", location: "Tamil Nadu" }); setTicketSubmitted(false); }} size="sm" variant="outline" className="border-slate-200 text-xs">
                {t("Write another message")}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmitTicket} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">{t("Your Email")}</label>
                  <input
                    type="email"
                    required
                    value={ticket.email}
                    onChange={(e) => setTicket({ ...ticket, email: e.target.value })}
                    placeholder={t("you@example.com")}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">{t("Subject")}</label>
                  <input
                    type="text"
                    required
                    value={ticket.subject}
                    onChange={(e) => setTicket({ ...ticket, subject: e.target.value })}
                    placeholder={t("e.g. Route recalculation issue")}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">{t("Message Details (Max 2000 chars)")}</label>
                <textarea
                  rows={4}
                  required
                  maxLength={2000}
                  value={ticket.message}
                  onChange={(e) => setTicket({ ...ticket, message: e.target.value })}
                  placeholder={t("Describe your question or issue in detail...")}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs py-3 px-6 rounded-xl">
                {t("Send message")}
              </Button>
            </form>
          )}
        </div>
      </div>
    </AppShell>
  );
}
