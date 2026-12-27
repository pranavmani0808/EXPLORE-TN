import { useT } from "@/hooks/use-lang";
import { useState, useEffect } from "react";
import { SafeImage } from "@/components/ui/safe-image";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Award,
  Bookmark,
  Camera,
  MapPin,
  Route as RouteIcon,
  Star,
  LogIn,
  Compass,
  ArrowRight,
  Sparkles,
  Lock,
  CheckCircle2,
  Search,
  Shield,
  Check,
  Key,
  RefreshCw,
  AlertCircle,
  LayoutDashboard,
  Trash2,
  Navigation,
} from "lucide-react";
import { motion } from "motion/react";
import { AppShell } from "@/components/site/app-shell";
import { TamilNaduMap } from "@/components/site/tamil-nadu-map";
import { PlaceCard } from "@/components/site/place-card";
import { places } from "@/data/places";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { getCurrentAuthUser, subscribeToAuthChanges, UserProfile, isAdminUser } from "@/lib/auth-rbac";
import {
  SAVED_PLACES_UPDATED_EVENT,
  USER_VISITS_UPDATED_EVENT,
  getSyncedDistrictVisits,
} from "@/lib/explorer-sync";
import { getUserVisits, getCommunityContributions, PlaceVisit } from "@/lib/explorer-activity";
import {
  getSavedPlaces,
  placeHrefSlug,
  removeSavedPlace,
  SavedPlaceItem,
} from "@/lib/explorer-gamification";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { supabase } from "@/lib/supabase-client";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Explorer Profile — ExploreTN" },
      {
        name: "description",
        content: "Track your Tamil Nadu exploration level, unlocked badges, saved routes, and travel achievements.",
      },
      { property: "og:title", content: "Your Explorer Profile — ExploreTN" },
      { property: "og:description", content: "Track visited places, saved routes and badges across Tamil Nadu." },
    ],
  }),
  component: ProfilePage,
});

const TN_38_DISTRICTS = [
  "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri",
  "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanyakumari", "Karur",
  "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris",
  "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet", "Salem", "Sivaganga",
  "Tenkasi", "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
  "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore",
  "Viluppuram", "Virudhunagar"
];

function ProfilePage() {
  const t = useT();
  const { user: guardUser, authUser, openAuthModal } = useAuthGuard();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [visits, setVisits] = useState<PlaceVisit[]>([]);
  const [contributionsCount, setContributionsCount] = useState({ photos: 0, reviews: 0 });
  const [savedPlaces, setSavedPlaces] = useState<SavedPlaceItem[]>([]);

  // Explorer Security & Password Management State
  const [activePasswordTab, setActivePasswordTab] = useState<"change" | "forgot">("change");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordStatusMsg, setPasswordStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);
  const [resetEmailStatus, setResetEmailStatus] = useState<string | null>(null);

  const handleUpdatePasswordWithOld = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatusMsg(null);

    if (!oldPassword) {
      setPasswordStatusMsg({ type: "error", text: "Please enter your current password." });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordStatusMsg({ type: "error", text: "New password must be at least 8 characters long." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatusMsg({ type: "error", text: "New passwords do not match." });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const emailToUse = currentUser?.email || authUser?.email;
      if (emailToUse) {
        if (!authUser) throw new Error("Please sign in again.");
        try {
          const { error: verifyErr } = await supabase.auth.signInWithPassword({
            email: emailToUse,
            password: oldPassword,
          });
          if (verifyErr) throw verifyErr;
          const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
          if (updateErr) throw updateErr;
        } catch (err: any) {
          setIsUpdatingPassword(false);
          setPasswordStatusMsg({ type: "error", text: err?.message || "Failed to update password." });
          return;
        }

        setIsUpdatingPassword(false);
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordStatusMsg({ type: "success", text: "Password updated successfully!" });
        toast.success(t("Account password updated successfully!"));
      }
    } catch (err: any) {
      setIsUpdatingPassword(false);
      setPasswordStatusMsg({ type: "error", text: err?.message || "Error updating password." });
    }
  };

  const handleSendForgotPasswordEmail = async () => {
    const emailToUse = currentUser?.email || authUser?.email;
    if (!emailToUse) return;
    setIsSendingResetEmail(true);
    setResetEmailStatus(null);
    const { error } = await supabase.auth.resetPasswordForEmail(emailToUse, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/settings?tab=security")}`,
    });
    setIsSendingResetEmail(false);
    setResetEmailStatus(
      error
        ? error.message
        : `Password reset link sent to ${emailToUse}. Check your inbox to set a new password.`,
    );
  };

  useEffect(() => {
    const activeUser = guardUser;
    setCurrentUser(activeUser);

    if (activeUser) {
      const userVisits = getUserVisits(activeUser.id);
      setVisits(userVisits);

      const allContribs = getCommunityContributions().filter((c) => c.userId === activeUser.id);
      setContributionsCount({
        photos: allContribs.filter((c) => c.type === "photo" && c.status === "APPROVED").length,
        reviews: allContribs.filter((c) => c.type === "review" && c.status === "APPROVED").length,
      });
    }

    setSavedPlaces(getSavedPlaces());

    const handleSavedPlacesUpdate = () => {
      setSavedPlaces(getSavedPlaces());
    };
    const handleVisitsUpdate = () => {
      if (activeUser) {
        setVisits(getUserVisits(activeUser.id));
      }
    };
    window.addEventListener(SAVED_PLACES_UPDATED_EVENT, handleSavedPlacesUpdate);
    window.addEventListener(USER_VISITS_UPDATED_EVENT, handleVisitsUpdate);

    const unsubscribe = subscribeToAuthChanges((updatedUser) => {
      setCurrentUser(updatedUser);
      setSavedPlaces(getSavedPlaces());
      setVisits(updatedUser ? getUserVisits(updatedUser.id) : []);
    });
    return () => {
      window.removeEventListener(SAVED_PLACES_UPDATED_EVENT, handleSavedPlacesUpdate);
      window.removeEventListener(USER_VISITS_UPDATED_EVENT, handleVisitsUpdate);
      unsubscribe();
    };
  }, [guardUser]);

  if (!currentUser) {
    return (
      <AppShell className="bg-slate-50">
        <div className="mx-auto max-w-2xl px-4 py-36 text-center font-sans">
          <div className="bg-white border border-sky-100 rounded-3xl p-8 shadow-xl text-slate-800">
            <div className="inline-flex size-16 place-items-center rounded-2xl bg-primary text-primary-foreground font-black mb-4 shadow-lg shadow-sky-500/20">
              <Compass className="size-8 text-white" />
            </div>
            <h1 className="text-2xl font-black text-slate-900">{t("Sign in to view your Explorer Passport")}</h1>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              {t("Track places visited across 38 districts, save custom routes, build itineraries, and sync your contributions.")}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Button
                onClick={() => openAuthModal("Sign in to view your Explorer Passport.")}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs rounded-2xl px-6 py-2.5 shadow-lg shadow-sky-500/20 cursor-pointer"
              >
                {t("Sign In to ExploreTN")}
              </Button>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const user = currentUser;
  const initials = user.avatar || (user.name ? user.name.slice(0, 2).toUpperCase() : "EX");

  // Dynamic user stats derived ONLY from real user activity
  const placesVisited = visits.length;
  const districtsExploredSet = new Set([
    ...visits.map((v) => v.district.trim().toLowerCase()),
    ...getSyncedDistrictVisits(user.id),
  ]);
  const districtsExploredCount = districtsExploredSet.size;

  const xpEarned = placesVisited * 50 + contributionsCount.photos * 30 + contributionsCount.reviews * 20;
  const levelNumber = Math.floor(xpEarned / 100);
  const rankTitle = levelNumber === 0 ? "Level 0 Explorer" : levelNumber < 5 ? "Trail Rider" : "Ghat Conqueror";

  const stats = [
    {
      icon: MapPin,
      label: "Places Visited",
      value: placesVisited,
      subtext: placesVisited === 0 ? "Start exploring" : `${placesVisited} Places Check-in`,
    },
    {
      icon: RouteIcon,
      label: "Districts Explored",
      value: districtsExploredCount,
      subtext: districtsExploredCount === 0 ? "Unlock district stamps" : `${districtsExploredCount} / 38 Districts`,
    },
    {
      icon: Camera,
      label: "Photos Shared",
      value: contributionsCount.photos,
      subtext: contributionsCount.photos === 0 ? "Capture memories" : "Approved Photo Logs",
    },
    {
      icon: Star,
      label: "Reviews Written",
      value: contributionsCount.reviews,
      subtext: contributionsCount.reviews === 0 ? "Help other explorers" : "Approved reviews",
    },
  ];

  return (
    <AppShell className="bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 sm:pt-36 font-sans">
        {/* Profile Header */}
        <div className="flex flex-wrap items-center gap-6 rounded-[28px] p-6 sm:p-8 bg-white border border-sky-100 text-slate-900 shadow-sm">
          <span className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-sky-500 to-sky-600 font-black text-2xl text-white shadow-lg shadow-sky-500/20 shrink-0">
            {initials}
          </span>
          <div className="min-w-52 flex-1 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 bg-sky-50 text-sky-700 font-mono text-xs font-bold rounded-full border border-sky-200 flex items-center gap-1">
                <Shield className="size-3 text-sky-600" /> {t("Platform Role:")} {user.role.replace("_", " ").toUpperCase()}
              </span>

              <span className="px-3 py-1 bg-amber-50 text-amber-700 font-mono text-xs font-bold rounded-full border border-amber-200">
                {t("🏕️ Explorer Rank:")} {rankTitle}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              {t("Welcome to ExploreTN,")} {user.name}!
            </h1>
            <p className="text-xs text-slate-500 font-mono">
              {placesVisited === 0 ? t("Let's start your first adventure across Tamil Nadu.") : t("{districtsExploredCount} Districts Unlocked • {xpEarned} XP Earned", { districtsExploredCount, xpEarned })}
            </p>

            <div className="mt-3 max-w-md">
              <div className="mb-1 flex justify-between text-xs font-mono text-slate-600">
                <span>{rankTitle}</span>
                <span className="text-sky-700 font-bold">{xpEarned % 100} / 100 XP</span>
              </div>
              <Progress value={xpEarned % 100} className="h-2 bg-slate-100" />
            </div>

            {/* Role-Based Admin Operations Banner */}
            {isAdminUser(user) && (
              <div className="mt-5 border-t border-slate-100 pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-sky-50/70 border border-sky-200 rounded-2xl p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Shield className="size-4 text-sky-600" />
                    <span className="font-extrabold text-sm text-slate-900">{t("Admin Privileges Active")}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {t("You have full operational authorization to the Explore TN Control Center & Crawler Ingestion Pipeline.")}
                  </p>
                </div>
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs shadow-md shadow-sky-500/20 shrink-0 transition"
                >
                  <LayoutDashboard className="size-4" /> {t("Open Admin Dashboard →")}
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link to="/places">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs rounded-2xl shadow-lg shadow-sky-500/20 cursor-pointer">
                <Compass className="size-4 mr-1.5" /> {t("Explore Places →")}
              </Button>
            </Link>
          </div>
        </div>

        {/* Stat Cards Grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <motion.div
              key={s.label}
              whileHover={{ y: -6 }}
              transition={{ duration: 0.2 }}
              className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm text-slate-900 flex flex-col justify-between"
            >
              <div>
                <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-wide text-slate-500">
                  <s.icon className="size-4 text-sky-600" aria-hidden /> {t(s.label)}
                </p>
                <p className="mt-3 font-bold text-4xl text-slate-900 tracking-tight">{s.value}</p>
              </div>
              <p className="mt-3 text-xs text-sky-700 font-mono font-semibold">{t(s.subtext)}</p>
            </motion.div>
          ))}
        </div>

        {/* Main Grid: Explorer Passport & Saved Places */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          {/* Map Card */}
          <div className="rounded-4xl p-6 border border-sky-100 bg-white text-slate-900 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-bold flex items-center gap-2 text-slate-900">
                  <MapPin className="size-4 text-sky-600" /> {t("Exploration Map")}
                </p>
                <span className="text-xs font-mono text-slate-500">{placesVisited} {t("Pins Logged")}</span>
              </div>

              {placesVisited === 0 && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono text-slate-600 text-center mb-3">
                  {t("No places explored yet. Click \"I've Been Here\" on destination pages to log visits.")}
                </div>
              )}

              <TamilNaduMap compact />
            </div>

            <Link to="/places" className="w-full">
              <Button variant="outline" size="sm" className="w-full border-sky-200 bg-slate-50 text-slate-800 hover:bg-sky-50 hover:text-sky-700 text-xs font-bold rounded-2xl">
                <Search className="size-3.5 mr-1.5 text-sky-600" /> {t("Find Nearby Places")}
              </Button>
            </Link>
          </div>

          <div className="space-y-6">
            {/* Explorer Passport Card */}
            <div className="rounded-4xl p-6 border border-sky-100 bg-white text-slate-900 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold flex items-center gap-2 text-slate-900">
                  <Award className="size-4 text-amber-500" /> {t("Explorer Passport (38 Districts)")}
                </p>
                <span className="text-xs font-mono text-sky-700 font-bold">{districtsExploredCount} / 38 Districts Unlocked</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                {TN_38_DISTRICTS.map((district) => {
                  const isUnlocked = districtsExploredSet.has(district);

                  return (
                    <div
                      key={district}
                      className={`p-2.5 rounded-xl border text-xs font-mono flex items-center justify-between transition ${
                        isUnlocked
                          ? "bg-sky-50 border-sky-200 text-sky-700 font-bold"
                          : "bg-slate-50 border-slate-200 text-slate-400"
                      }`}
                    >
                      <span className="truncate">{district}</span>
                      {isUnlocked ? (
                        <Check className="size-3.5 text-sky-600 shrink-0" />
                      ) : (
                        <Lock className="size-3 text-slate-400 shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Saved Destinations Card */}
            <div className="rounded-4xl p-6 border border-sky-100 bg-white text-slate-900 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold flex items-center gap-2 text-slate-900">
                  <Bookmark className="size-4 text-sky-600" /> {t("Saved Destinations")}
                </p>
                {savedPlaces.length > 0 && (
                  <Link
                    to="/saved"
                    className="text-xs font-mono font-bold text-sky-600 hover:underline flex items-center gap-1"
                  >
                    <span>{t("View All (")}{savedPlaces.length})</span>
                    <ArrowRight className="size-3" />
                  </Link>
                )}
              </div>

              {savedPlaces.length === 0 ? (
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-3xl text-center space-y-3">
                  <div className="inline-flex size-12 place-items-center rounded-2xl bg-sky-50 text-sky-600 border border-sky-100">
                    <Bookmark className="size-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{t("No saved destinations yet.")}</h4>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">{t("Bookmark places while exploring Tamil Nadu.")}</p>
                  </div>
                  <Link to="/places">
                    <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs rounded-xl mt-1">
                      {t("Explore Destinations →")}
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedPlaces.slice(0, 4).map((place) => {
                      const slug = placeHrefSlug(place);
                      return (
                        <div
                          key={place.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-sky-500/40 transition group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {place.imageUrl ? (
                              <SafeImage
                                src={place.imageUrl}
                                category={place.category}
                                alt={t(place.name)}
                                className="size-11 rounded-xl object-cover shrink-0"
                              />
                            ) : (
                              <div className="size-11 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 grid place-items-center shrink-0">
                                <Bookmark className="size-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <Link
                                to="/place/$slug"
                                params={{ slug }}
                                className="text-xs font-bold text-slate-900 dark:text-white truncate block hover:text-sky-500 transition"
                              >
                                {t(place.name)}
                              </Link>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                                {t(place.category)} • {t(place.district)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Link
                              to="/map"
                              search={{ destination: place.name }}
                              title={t("Plan Route")}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10 transition"
                            >
                              <Navigation className="size-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                removeSavedPlace(place.id);
                                toast.success(t("Removed {name} from saved", { name: place.name }));
                              }}
                              title={t("Remove")}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <Link to="/saved" className="w-full">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full rounded-xl text-xs font-bold border-slate-200 dark:border-white/15"
                      >
                        {t("Manage All Saved Places in Saved Page (")}{savedPlaces.length}) →
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Explorer Controls: Account Security & Password Management Card */}
            <div className="rounded-4xl p-6 border border-sky-100 bg-white text-slate-900 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold flex items-center gap-2 text-slate-900">
                    <Lock className="size-4 text-sky-600" /> {t("Explorer Controls & Password Security")}
                  </p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {t("Update your password using current credentials or request a recovery link.")}
                  </p>
                </div>
                <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 font-bold border border-sky-200">
                  {t("Auth Vault")}
                </span>
              </div>

              {/* Mode Tabs: Change Password vs Forgot Password */}
              <div className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200 rounded-2xl text-xs font-bold font-mono">
                <button
                  type="button"
                  onClick={() => { setActivePasswordTab("change"); setPasswordStatusMsg(null); setResetEmailStatus(null); }}
                  className={`py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    activePasswordTab === "change"
                      ? "bg-primary text-primary-foreground shadow-md font-black"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Key className="size-3.5" /> {t("Change Password")}
                </button>
                <button
                  type="button"
                  onClick={() => { setActivePasswordTab("forgot"); setPasswordStatusMsg(null); setResetEmailStatus(null); }}
                  className={`py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    activePasswordTab === "forgot"
                      ? "bg-primary text-primary-foreground shadow-md font-black"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <RefreshCw className="size-3.5" /> {t("Forgot Password")}
                </button>
              </div>

              {/* SECTION A: CHANGE PASSWORD USING OLD PASSWORD */}
              {activePasswordTab === "change" && (
                <form onSubmit={handleUpdatePasswordWithOld} className="space-y-3.5">
                  <div>
                    <label className="text-xs font-mono uppercase font-bold text-slate-600">
                      {t("Current (Old) Password")}
                    </label>
                    <div className="relative mt-1">
                      <Lock className="absolute left-3.5 top-2.5 size-4 text-slate-400" />
                      <input
                        type="password"
                        required
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full h-10 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-mono uppercase font-bold text-slate-600">
                        {t("New Password")}
                      </label>
                      <div className="relative mt-1">
                        <Key className="absolute left-3.5 top-2.5 size-4 text-slate-400" />
                        <input
                          type="password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder={t("Min 6 characters")}
                          className="w-full h-10 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-mono uppercase font-bold text-slate-600">
                        {t("Confirm New Password")}
                      </label>
                      <div className="relative mt-1">
                        <Key className="absolute left-3.5 top-2.5 size-4 text-slate-400" />
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder={t("Repeat new password")}
                          className="w-full h-10 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                  </div>

                  {passwordStatusMsg && (
                    <div
                      className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                        passwordStatusMsg.type === "success"
                          ? "bg-sky-50 border border-sky-200 text-sky-700"
                          : "bg-rose-50 border border-rose-200 text-rose-700"
                      }`}
                    >
                      {passwordStatusMsg.type === "success" ? (
                        <CheckCircle2 className="size-4 shrink-0 text-sky-600" />
                      ) : (
                        <AlertCircle className="size-4 shrink-0 text-rose-500" />
                      )}
                      <span>{t(passwordStatusMsg.text)}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={isUpdatingPassword}
                    className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs rounded-2xl shadow-md cursor-pointer"
                  >
                    {isUpdatingPassword ? t("Verifying & Updating...") : t("Update Password Using Old Password")}
                  </Button>
                </form>
              )}

              {/* SECTION B: FORGOT PASSWORD RECOVERY VIA EMAIL */}
              {activePasswordTab === "forgot" && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl space-y-2">
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                      {t("Logged in account email:")} <strong className="text-sky-600 dark:text-sky-400">{currentUser.email}</strong>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {t("If you have forgotten your password or want to reset it without entering your old password, click below. A secure one-time password reset link will be dispatched to your email.")}
                    </p>
                  </div>

                  {resetEmailStatus && (
                    <div className="p-3 bg-sky-500/10 border border-sky-500/30 rounded-xl text-sky-600 dark:text-sky-400 text-xs font-medium flex items-center gap-2">
                      <CheckCircle2 className="size-4 shrink-0 text-sky-500" />
                      <span>{resetEmailStatus}</span>
                    </div>
                  )}

                  <Button
                    type="button"
                    onClick={handleSendForgotPasswordEmail}
                    disabled={isSendingResetEmail}
                    className="w-full h-11 bg-amber-500 hover:bg-amber-600 text-black font-black text-xs rounded-2xl shadow-md cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Key className="size-4" />
                    <span>{isSendingResetEmail ? t("Sending Reset Link...") : t("Send Password Reset Link to Email")}</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
