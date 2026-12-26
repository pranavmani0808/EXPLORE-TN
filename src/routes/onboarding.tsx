import { useT } from "@/hooks/use-lang";
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Compass, Sparkles, Check, ArrowRight, MapPin, Heart, Shield, Camera, User, FileText } from "lucide-react";
import { ExploreModuleWizard, WizardStep } from "@/components/site/explore-module-wizard";
import { saveStoredPreferences } from "@/components/site/explorer-onboarding-modal";
import { Button } from "@/components/ui/button";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { syncUserWithServer } from "@/lib/user-sync";
import { toast } from "sonner";

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
});

const WIZARD_STEPS: WizardStep[] = [
  { id: "identity", number: 1, title: "Explorer Identity", subtitle: "Handle, Profile Photo & Base Location" },
  { id: "styles", number: 2, title: "Travel Preferences", subtitle: "Trekking, Heritage & Food Interests" },
  { id: "districts", number: 3, title: "Target Destinations", subtitle: "Districts & Regions of Interest" },
  { id: "tier", number: 4, title: "Travel Tier & Transit", subtitle: "Budget Tier & Vehicle Preference" },
  { id: "declarations", number: 5, title: "Consent & Safety", subtitle: "Trail Safety Rules & Pass Issuance" },
];

const TRAVEL_STYLES = [
  { id: "adventure", label: "Trekking & Waterfalls", icon: "⛰️", desc: "Western Ghats, waterfalls & wildlife trails" },
  { id: "heritage", label: "Temple & Heritage", icon: "🛕", desc: "Dravidian architecture & ancient monuments" },
  { id: "coastal", label: "Coastal & Beaches", icon: "🌊", desc: "Coromandel coast, Rameshwaram & Kanyakumari" },
  { id: "food", label: "Food & Culinary Routes", icon: "🍛", desc: "Chettinad spices, Madurai street food & filter coffee" },
  { id: "hillstation", label: "Hill Escapes & Tea Gardens", icon: "🍃", desc: "Ooty, Kodaikanal, Valparai & Meghamalai" },
];

const DISTRICT_SELECTIONS = [
  "Nilgiris (Ooty)",
  "Dindigul (Kodaikanal)",
  "Madurai",
  "Thanjavur",
  "Kanyakumari",
  "Chennai",
  "Coimbatore & Valparai",
  "Theni & Meghamalai",
];

function OnboardingPage() {
  const t = useT();
  const navigate = useNavigate();
  const { user } = useAuthGuard();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  
  // Form State
  const [explorerHandle, setExplorerHandle] = useState("ExploreTN Traveler");
  const [baseCity, setBaseCity] = useState("Chennai");
  const [vehicleType, setVehicleType] = useState<string>("car");
  const [selectedStyles, setSelectedStyles] = useState<string[]>(["adventure", "heritage"]);
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>(["Nilgiris (Ooty)", "Madurai"]);
  const [budgetTier, setBudgetTier] = useState<"budget" | "standard" | "luxury">("standard");
  const [agreedToSafety, setAgreedToSafety] = useState(true);

  const toggleStyle = (id: string) => {
    setSelectedStyles((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const toggleDistrict = (district: string) => {
    setSelectedDistricts((prev) =>
      prev.includes(district) ? prev.filter((d) => d !== district) : [...prev, district]
    );
  };

  const handleFinishOnboarding = async () => {
    const styleMap: Record<string, "Relaxed" | "Balanced" | "Adventure"> = {
      adventure: "Adventure",
      coastal: "Relaxed",
    };

    try {
      saveStoredPreferences({
        name: explorerHandle,
        homeLocation: baseCity,
        travelStyle: styleMap[selectedStyles[0] ?? ""] ?? "Balanced",
        transportMode: [vehicleType === "bike" ? "Bike" : vehicleType === "bus" ? "Public transport" : "Car"],
        defaultMode: vehicleType === "bike" ? "Bike" : "Car",
        interests: selectedStyles,
        safetyAlertsEnabled: agreedToSafety,
        onboardingCompleted: true,
      });

      if (typeof window !== "undefined") {
        localStorage.setItem("etn_onboarding_completed", "true");
        if (user) {
          await syncUserWithServer(
            {
              ...user,
              name: explorerHandle || user.name,
              city: baseCity,
              location: baseCity,
              vehicleType,
              interests: selectedStyles,
              targetDistricts: selectedDistricts,
              budgetTier,
              profileComplete: true,
            } as Parameters<typeof syncUserWithServer>[0],
            false
          ).catch((err) => console.warn("Onboarding Supabase sync error:", err));
        }
      }
    } catch (err) {
      console.warn("Storage operation skipped in onboarding:", err);
    }
    toast.success(t("Explorer Registration Complete! Welcome to ExploreTN."));
    navigate({ to: "/planner" });
  };

  return (
    <ExploreModuleWizard
      moduleCategory="EXPLORER REGISTRATION MODULE"
      moduleTitle="Tell us what you like"
      moduleSubtitle="Use the progress menu on the left to track your trail onboarding setup"
      steps={WIZARD_STEPS}
      currentStepIndex={currentStepIndex}
      onSelectStep={(idx) => setCurrentStepIndex(idx)}
      onNextStep={() => setCurrentStepIndex((prev) => Math.min(WIZARD_STEPS.length - 1, prev + 1))}
      onPrevStep={() => setCurrentStepIndex((prev) => Math.max(0, prev - 1))}
      onComplete={handleFinishOnboarding}
    >
      {/* STEP 1: EXPLORER IDENTITY */}
      {currentStepIndex === 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Photo Capture / Avatar Box */}
            <div className="rounded-2xl border border-sky-100 bg-sky-50 p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-700">
                <Camera className="size-4" />
                <span>{t("PROFILE AVATAR PHOTO")}</span>
              </div>
              
              <div className="size-28 mx-auto rounded-full bg-white border-2 border-dashed border-sky-100 flex flex-col items-center justify-center text-slate-600 hover:border-sky-400/60 transition cursor-pointer">
                <User className="size-8 text-sky-700 mb-1" />
                <span className="text-xs font-semibold">{t("Upload Photo")}</span>
              </div>

              {/* Photo Guidelines Callout Box */}
              <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3.5 space-y-2 text-xs text-sky-700">
                <p className="font-bold text-sky-700 flex items-center gap-1.5">
                  <span>{t("⚠️ Photo Guidelines")}</span>
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-600">
                  <li>{t("Face should be clearly visible")}</li>
                  <li>{t("Good lighting without harsh outdoor glare")}</li>
                  <li>{t("Clear portrait or adventure outdoor gear shot")}</li>
                </ul>
              </div>
            </div>

            {/* Identity Fields */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t("Explorer Handle / Full Name")} <span className="text-red-700">*</span>
                </label>
                <input
                  type="text"
                  value={explorerHandle}
                  onChange={(e) => setExplorerHandle(e.target.value)}
                  className="w-full rounded-xl border border-sky-100 bg-sky-50 px-4 py-2.5 text-xs text-slate-900 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                  placeholder={t("e.g. Pranav R (Madurai Explorer)")}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t("Home Base City")} <span className="text-red-700">*</span>
                </label>
                <input
                  type="text"
                  value={baseCity}
                  onChange={(e) => setBaseCity(e.target.value)}
                  className="w-full rounded-xl border border-sky-100 bg-sky-50 px-4 py-2.5 text-xs text-slate-900 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
                  placeholder={t("e.g. Chennai / Coimbatore")}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: TRAVEL STYLES */}
      {currentStepIndex === 1 && (
        <div className="space-y-6">
          <p className="text-xs text-slate-600">{t("Select all travel styles that match your Tamil Nadu interests.")}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TRAVEL_STYLES.map((style) => {
              const isSelected = selectedStyles.includes(style.id);
              return (
                <div
                  key={style.id}
                  onClick={() => toggleStyle(style.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? "bg-sky-500/10 border-sky-500/60 shadow-lg shadow-sky-500/10 text-slate-900"
                      : "bg-sky-50 border-sky-100 hover:border-sky-100 text-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{style.icon}</span>
                    {isSelected && <Check className="size-4 text-sky-700" />}
                  </div>
                  <h4 className="font-bold text-sm mt-2">{t(style.label)}</h4>
                  <p className="text-xs text-slate-600 mt-1">{t(style.desc)}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 3: TARGET DESTINATIONS */}
      {currentStepIndex === 2 && (
        <div className="space-y-6">
          <p className="text-xs text-slate-600">{t("We'll prioritize routes & hidden spots near your chosen destinations.")}</p>
          <div className="flex flex-wrap gap-2.5">
            {DISTRICT_SELECTIONS.map((district) => {
              const isSelected = selectedDistricts.includes(district);
              return (
                <button
                  key={district}
                  type="button"
                  onClick={() => toggleDistrict(district)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-sky-300 font-extrabold shadow-md shadow-sky-500/20"
                      : "bg-sky-50 border-sky-100 text-slate-700 hover:border-sky-100"
                  }`}
                >
                  <MapPin className="size-3.5" />
                  {district}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 4: VEHICLE & BUDGET TIER */}
      {currentStepIndex === 3 && (
        <div className="space-y-6">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-700 mb-2">
              {t("🚗 Vehicle / Mode of Transit")}
            </h4>
            <p className="text-xs text-slate-600 mb-3">
              {t("Essential for calculating ghat road clearance, hair-pin curves, and range estimates.")}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: "car", label: "Car (Sedan / Hatchback)", icon: "🚗" },
                { id: "suv", label: "SUV / 4x4", icon: "🚙" },
                { id: "motorcycle", label: "Motorcycle / Royal Enfield", icon: "🏍️" },
                { id: "public_transit", label: "Bus & Train Transit", icon: "🚌" },
              ].map((v) => (
                <div
                  key={v.id}
                  onClick={() => setVehicleType(v.id)}
                  className={`p-3 rounded-xl border text-center cursor-pointer transition ${
                    vehicleType === v.id
                      ? "bg-sky-500/10 border-sky-400 text-slate-900 font-bold"
                      : "bg-sky-50 border-sky-100 text-slate-600 hover:border-sky-100"
                  }`}
                >
                  <div className="text-xl mb-1">{v.icon}</div>
                  <div className="text-xs leading-tight">{t(v.label)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-700 mb-2">
              {t("💰 Budget Tier")}
            </h4>
            <p className="text-xs text-slate-600 mb-3">{t("Used by AI Travel Planner to recommend appropriate stays and food joints.")}</p>
            <div className="space-y-3">
            {[
              { id: "budget", label: "Budget Explorer", price: "₹800 - ₹2,000 / day", desc: "Backpacker hostels, local state buses, authentic mess food" },
              { id: "standard", label: "Standard Traveler", price: "₹2,000 - ₹5,000 / day", desc: "Boutique stays, rental bikes/cars, multi-cuisine dining" },
              { id: "luxury", label: "Luxury & Heritage Stays", price: "₹5,000+ / day", desc: "Palace hotels, private chauffeur drivers, fine dining" },
            ].map((tier) => (
              <div
                key={tier.id}
                onClick={() => setBudgetTier(tier.id as any)}
                className={`p-4 rounded-2xl border cursor-pointer transition ${
                  budgetTier === tier.id
                    ? "bg-sky-500/10 border-sky-500/60 text-slate-900"
                    : "bg-sky-50 border-sky-100 text-slate-600 hover:border-sky-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900">{t(tier.label)}</h4>
                  <span className="text-xs font-mono text-sky-700">{tier.price}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{t(tier.desc)}</p>
              </div>
            ))}
            </div>
          </div>
        </div>
      )}

      {/* STEP 5: CONSENT & SAFETY */}
      {currentStepIndex === 4 && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-sky-100 bg-sky-50 p-5 space-y-3">
            <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Shield className="size-4 text-sky-700" />
              <span>{t("Ghat Trail Safety & Eco-Travel Commitment")}</span>
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              {t("By completing your Explorer Registration, you agree to comply with Forest Department guidelines in Western Ghats reserve areas, respect local heritage customs at Dravidian temple sites, and maintain non-polluting travel habits.")}
            </p>

            <label className="flex items-center gap-2.5 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedToSafety}
                onChange={(e) => setAgreedToSafety(e.target.checked)}
                className="size-4 rounded border-sky-100 bg-white text-sky-500 focus:ring-sky-400"
              />
              <span className="text-xs text-slate-700 font-medium">
                {t("I agree to the ExploreTN Community Safety & Eco-Travel Guidelines")}
              </span>
            </label>
          </div>
        </div>
      )}
    </ExploreModuleWizard>
  );
}
