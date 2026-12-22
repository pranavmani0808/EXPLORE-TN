import React, { useState } from "react";
import { saveFestivalSuggestion } from "@/lib/events-state-manager";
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
  const [festivalName, setFestivalName] = useState("");
  const [district, setDistrict] = useState("Madurai");
  const [location, setLocation] = useState("");
  const [typicalMonth, setTypicalMonth] = useState("Chithirai (April-May)");
  const [description, setDescription] = useState("");
  const [culturalSignificance, setCulturalSignificance] = useState("");
  const [submitterName, setSubmitterName] = useState("");
  const [submitterEmail, setSubmitterEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!festivalName.trim() || !description.trim()) {
      toast.error("Please provide the festival name and description.");
      return;
    }

    saveFestivalSuggestion({
      id: `fest-sugg-${Date.now()}`,
      festivalName: festivalName.trim(),
      district,
      location: location.trim() || district,
      typicalMonth,
      description: description.trim(),
      culturalSignificance: culturalSignificance.trim(),
      submitterName: submitterName.trim() || "Local Explorer",
      submitterEmail: submitterEmail.trim() || "explorer@exploretn.com",
      submittedAt: new Date().toISOString().split("T")[0],
      status: "PENDING_REVIEW"
    });

    setIsSubmitted(true);
    toast.success("Festival submitted for ExploreTN community verification!");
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
            <h3 className="font-display font-bold text-xl text-slate-900">Thank You, Explorer!</h3>
            <p className="text-xs text-slate-700 max-w-sm mx-auto leading-relaxed">
              Your festival suggestion has been sent to the ExploreTN Heritage Curators team for verification. Once approved, it will appear on the public festival map and calendar.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 px-5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition"
            >
              Close Window
            </button>
          </div>
        ) : (
          <>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-700 text-xs font-bold uppercase tracking-wider mb-1.5 border border-sky-500/30">
                <Sparkles className="size-3" /> Community Curation
              </div>
              <h3 className="font-display font-bold text-xl text-slate-900">
                Suggest a Local Festival / Celebration
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Know a sacred village festival, chariot celebration, or regional cultural fair? Help fellow travelers discover it.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Festival / Event Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kulasekharapatnam Dussehra Carnival"
                  value={festivalName}
                  onChange={(e) => setFestivalName(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">District</label>
                  <input
                    type="text"
                    placeholder="e.g. Thoothukudi"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Typical Month</label>
                  <input
                    type="text"
                    placeholder="e.g. October (Purattasi)"
                    value={typicalMonth}
                    onChange={(e) => setTypicalMonth(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Town / Specific Venue</label>
                <input
                  type="text"
                  placeholder="e.g. Mutharamman Temple, Kulasekharapatnam"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Description & Traditions *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the major rituals, dress codes, music, or best spots to witness it..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-slate-600 text-xs mb-1">Your Name</label>
                  <input
                    type="text"
                    placeholder="Explorer Name"
                    value={submitterName}
                    onChange={(e) => setSubmitterName(e.target.value)}
                    className="w-full p-2 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-xs mb-1">Your Email</label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={submitterEmail}
                    onChange={(e) => setSubmitterEmail(e.target.value)}
                    className="w-full p-2 rounded-xl bg-sky-50 border border-sky-100 text-slate-900 placeholder-zinc-500 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-50 text-slate-700 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center gap-1.5 shadow-md shadow-sky-400/20"
                >
                  <Send className="size-3.5" /> Submit for Review
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
