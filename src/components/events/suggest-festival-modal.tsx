import { useT } from "@/hooks/use-lang";
import React, { useState } from "react";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { sendCommunityPost } from "@/lib/community";
import { toast } from "sonner";
import { X, Sparkles, Send, CheckCircle2 } from "lucide-react";

interface SuggestFestivalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SuggestFestivalModal: React.FC<SuggestFestivalModalProps> = ({
  isOpen,
  onClose
}) => {
  const t = useT();
  const [festivalName, setFestivalName] = useState("");
  const [district, setDistrict] = useState("");
  const [location, setLocation] = useState("");
  const [typicalMonth, setTypicalMonth] = useState("");
  const [description, setDescription] = useState("");
  const { requireAuth, user } = useAuthGuard();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!festivalName.trim() || !description.trim()) {
      toast.error(t("Please provide the festival name and description."));
      return;
    }

    requireAuth(() => void send(), "Sign in to send a festival suggestion.");
  };

  const send = async () => {
    setSending(true);
    setError("");
    try {
      await sendCommunityPost({
        kind: "festival",
        authorName: user?.name,
        subject: festivalName.trim().slice(0, 120),
        body: [
          `District: ${district.trim() || "not given"}`,
          `Place: ${location.trim() || "not given"}`,
          `Usual month: ${typicalMonth.trim() || "not given"}`,
          "",
          description.trim(),
        ].join("\n"),
      });
      setIsSubmitted(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-sky-950/45 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="w-full max-w-lg bg-white border border-sky-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative space-y-5 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-600 hover:text-slate-900 p-1 rounded-lg hover:bg-sky-50 transition"
        >
          <X className="size-5" />
        </button>

        {isSubmitted ? (
          <div className="text-center py-8 space-y-4">
            <CheckCircle2 className="size-14 text-sky-700 mx-auto" />
            <h3 className="font-display font-bold text-xl text-slate-900">{t("Thank you")}</h3>
            <p className="text-xs text-slate-700 max-w-sm mx-auto leading-relaxed">
              {t("Our team will check your suggestion before adding it to the calendar.")}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 px-5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition"
            >
              {t("Close")}
            </button>
          </div>
        ) : (
          <>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-700 text-xs font-bold uppercase tracking-wider mb-1.5 border border-sky-500/30">
                <Sparkles className="size-3" /> {t("Community Curation")}
              </div>
              <h3 className="font-display font-bold text-xl text-slate-900">
                {t("Suggest a Local Festival / Celebration")}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                {t("Know a sacred village festival, chariot celebration, or regional cultural fair? Help fellow travelers discover it.")}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">{t("Festival / Event Name *")}</label>
                <input
                  type="text"
                  required
                  placeholder={t("e.g. Kulasekharapatnam Dussehra Carnival")}
                  value={festivalName}
                  onChange={(e) => setFestivalName(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">{t("District")}</label>
                  <input
                    type="text"
                    placeholder={t("e.g. Thoothukudi")}
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">{t("Typical Month")}</label>
                  <input
                    type="text"
                    placeholder={t("e.g. October (Purattasi)")}
                    value={typicalMonth}
                    onChange={(e) => setTypicalMonth(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">{t("Town / Specific Venue")}</label>
                <input
                  type="text"
                  placeholder={t("e.g. Mutharamman Temple, Kulasekharapatnam")}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">{t("Description & Traditions *")}</label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  required
                  placeholder={t("Describe the major rituals, dress codes, music, or best spots to witness it...")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm font-medium text-rose-700">
                  {error}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-50 text-slate-700 font-semibold text-xs"
                >
                  {t("Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center gap-1.5 shadow-md shadow-sky-400/20"
                >
                  <Send className="size-3.5" /> {sending ? t("Sending") : t("Send suggestion")}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
