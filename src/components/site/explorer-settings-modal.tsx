import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Compass,
  Bookmark,
  Bot,
  Route as RouteIcon,
  Map,
  Download,
  ShieldAlert,
  MapPin,
  Lock,
  Bell,
  Globe,
  Link as LinkIcon,
  CreditCard,
  HelpCircle,
  X,
  Check,
  Sparkles,
  Sliders,
  LogOut,
  Camera,
  Layers,
  Award,
  ChevronRight,
  Shield,
  Smartphone,
  Laptop,
  Flame,
  Star,
  CheckCircle2,
  Trash2,
  Key,
  RefreshCw,
  AlertCircle,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skiper96, TabItemOrSeparator } from "@/components/ui/skiper96";
import { getCurrentAuthUser, UserProfile, updateProfileUser } from "@/lib/auth-rbac";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { getClerkSessionToken } from "@/lib/supabase-client";
import { syncUserWithServer } from "@/lib/user-sync";
import { getStoredPreferences, saveStoredPreferences } from "@/components/site/explorer-onboarding-modal";
import { useClerk, useUser } from "@clerk/tanstack-react-start";
import {
  getSavedPlaces,
  removeSavedPlace,
  getSavedRoutes,
  removeSavedRoute,
  getExplorerGamificationStats,
  ExplorerStats,
  SavedPlaceItem,
  SavedRouteItem,
} from "@/lib/explorer-gamification";
import {
  getActiveDeviceSessions,
  revokeDeviceSession,
  DeviceSession,
} from "@/lib/device-session-manager";
import {
  getStoredUserLocation,
  saveStoredUserLocation,
  detectBrowserGPSLocation,
  UserLocation,
} from "@/lib/user-location-manager";
import { toast } from "sonner";
import { MyTripsPanel, TripAchievementsPanel } from "@/components/site/my-trips-panel";

export interface ExplorerSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: string;
}

export function ExplorerSettingsModal({ isOpen, onClose, defaultTab = "profile" }: ExplorerSettingsModalProps) {
  const { logout } = useAuthGuard();
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleDeleteAccount = async () => {
    if (!window.confirm("Delete your ExploreTN account permanently? This cannot be undone.")) return;
    setDeletingAccount(true);
    try {
      const token = await getClerkSessionToken();
      const res = await fetch("/api/v1/user/delete", {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      });
      if (!res.ok) throw new Error("delete failed");
      await logout();
      onClose();
      window.location.href = "/";
    } catch {
      toast.error("Could not delete your account. Please try again or contact support.");
      setDeletingAccount(false);
    }
  };
  const [activeTab, setActiveTab] = useState(defaultTab);
  const { user: clerkUser } = useUser();
  const clerk = useClerk();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (defaultTab) setActiveTab(defaultTab);
  }, [defaultTab]);

  // Profile Form States
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [homeLocation, setHomeLocation] = useState("");
  const [language, setLanguage] = useState("English");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [age, setAge] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [visibility, setVisibility] = useState<"Public" | "Private">("Public");

  // Travel Preferences
  const [travelStyle, setTravelStyle] = useState<"Relaxed" | "Balanced" | "Adventure">("Balanced");
  const [transportMode, setTransportMode] = useState<string[]>(["Car"]);
  const [tripPace, setTripPace] = useState<"Slow" | "Moderate" | "Fast">("Moderate");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    "Mountains",
    "Waterfalls",
    "Temples",
    "Food",
  ]);

  // AI Planner Settings
  const [defaultDuration, setDefaultDuration] = useState(3);
  const [defaultMode, setDefaultMode] = useState("Car");
  const [aiAvoidOptions, setAiAvoidOptions] = useState<string[]>(["Toll roads"]);
  const [aiPreferOptions, setAiPreferOptions] = useState<string[]>([
    "Scenic routes",
    "Viewpoints",
  ]);
  const [aiBehavior, setAiBehavior] = useState<"Let AI decide" | "Give me more control" | "Always ask before changing my route">(
    "Always ask before changing my route"
  );

  // Map & Navigation Settings
  const [mapStyle, setMapStyle] = useState<"Standard" | "Satellite" | "Terrain">("Terrain");
  const [showOverlays, setShowOverlays] = useState<string[]>([
    "Tourist places",
    "Restaurants",
    "Fuel stations",
    "Safety overlays",
  ]);

  // Safety & Privacy
  const [safetyAlerts, setSafetyAlerts] = useState<string[]>([
    "Ghat road warnings",
    "Heavy rainfall",
    "Landslide alerts",
    "Road closures",
    "Wildlife crossing alerts",
  ]);
  const [alertRadius, setAlertRadius] = useState<number>(25);

  // Notifications & Language
  const [notifications, setNotifications] = useState({
    tripReminders: true,
    weatherAlerts: true,
    roadClosures: true,
    safetyAlerts: true,
    bookingReminders: true,
    newDestinations: false,
    aiUpdates: true,
  });
  const [channels, setChannels] = useState({ push: true, email: true, sms: false });
  const [unitDistance, setUnitDistance] = useState<"Kilometers" | "Miles">("Kilometers");
  const [unitTemp, setUnitTemp] = useState<"Celsius" | "Fahrenheit">("Celsius");

  // Dynamic Gamification & Saved Collections State
  const [stats, setStats] = useState<ExplorerStats>({
    districtsExplored: 0,
    hillStations: 0,
    waterfalls: 0,
    placesVisited: 0,
    xpEarned: 0,
    level: 1,
    rankTitle: "Novice Explorer",
  });
  const [savedPlaces, setSavedPlaces] = useState<SavedPlaceItem[]>([]);
  const [savedRoutes, setSavedRoutes] = useState<SavedRouteItem[]>([]);
  const [sessions, setSessions] = useState<DeviceSession[]>([]);

  // User Location & GPS State
  const [userLoc, setUserLoc] = useState<UserLocation>(getStoredUserLocation());
  const [baseCityInput, setBaseCityInput] = useState<string>(userLoc.city || "Chennai, Tamil Nadu");
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);

  // Password Management State
  const [activePasswordTab, setActivePasswordTab] = useState<"change" | "forgot">("change");
  const [showPasswordPanel, setShowPasswordPanel] = useState(true);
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
      const emailToUse = email || currentUser?.email;
      if (emailToUse) {
        if (!clerkUser) throw new Error("Please sign in again.");
        try {
          await clerkUser.updatePassword({ currentPassword: oldPassword, newPassword });
        } catch (err: any) {
          setIsUpdatingPassword(false);
          setPasswordStatusMsg({ type: "error", text: err?.errors?.[0]?.longMessage || err?.message || "Failed to update password." });
          return;
        }

        setIsUpdatingPassword(false);
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordStatusMsg({ type: "success", text: "Password updated successfully!" });
        toast.success("Account password updated successfully!");
      }
    } catch (err: any) {
      setIsUpdatingPassword(false);
      setPasswordStatusMsg({ type: "error", text: err?.message || "Error updating password." });
    }
  };

  const handleSendForgotPasswordEmail = async () => {
    const emailToUse = email || currentUser?.email;
    if (!emailToUse) return;
    setIsSendingResetEmail(true);
    setResetEmailStatus(null);
    // Clerk resets a forgotten password from its sign-in screen; signed-in users
    // set a new one from the account window's Security tab.
    clerk.openUserProfile();
    setIsSendingResetEmail(false);
    setResetEmailStatus("Open the Security tab in the account window to set a new password.");
  };

  useEffect(() => {
    if (!isOpen) return;
    const u = getCurrentAuthUser();
    const stored = getStoredPreferences();
    setCurrentUser(u);

    setName(stored.name || u?.name || "");
    setEmail(stored.email || u?.email || "");
    setUsername(stored.username || (u?.email ? u.email.split("@")[0] : ""));
    setPhone(stored.phone || "");
    setBio(stored.bio || "");
    setHomeLocation(stored.homeLocation || "");
    setEmergencyContact(stored.emergencyContact || "");
    setAge(stored.age || "");
    setHeightCm(stored.heightCm || "");
    setWeightKg(stored.weightKg || "");
    setBloodGroup(stored.bloodGroup || "");
    setAddressLine(stored.addressLine || "");
    setAddressCity(stored.addressCity || "");
    setPincode(stored.pincode || "");

    setTravelStyle(stored.travelStyle || "Balanced");
    setTransportMode(stored.transportMode.length ? stored.transportMode : ["Car"]);
    setTripPace(stored.tripPace || "Moderate");
    setSelectedInterests(stored.interests.length ? stored.interests : ["Mountains", "Waterfalls"]);

    setDefaultDuration(stored.defaultTripDuration || 3);
    setAiAvoidOptions(stored.avoidOptions || ["Toll roads"]);
    setAiPreferOptions(stored.preferOptions || ["Scenic routes"]);

    // Load Live Explorer Stats, Saved Items & Device Sessions
    setStats(getExplorerGamificationStats());
    setSavedPlaces(getSavedPlaces());
    setSavedRoutes(getSavedRoutes());
    setSessions(getActiveDeviceSessions());

    const handlePlacesUpdate = () => {
      setSavedPlaces(getSavedPlaces());
      setStats(getExplorerGamificationStats());
    };
    const handleRoutesUpdate = () => {
      setSavedRoutes(getSavedRoutes());
      setStats(getExplorerGamificationStats());
    };
    const handleSessionsUpdate = () => {
      setSessions(getActiveDeviceSessions());
    };

    window.addEventListener("etn_saved_places_updated", handlePlacesUpdate);
    window.addEventListener("etn_saved_routes_updated", handleRoutesUpdate);
    window.addEventListener("etn_sessions_updated", handleSessionsUpdate);

    return () => {
      window.removeEventListener("etn_saved_places_updated", handlePlacesUpdate);
      window.removeEventListener("etn_saved_routes_updated", handleRoutesUpdate);
      window.removeEventListener("etn_sessions_updated", handleSessionsUpdate);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    saveStoredPreferences({
      name,
      username,
      email,
      phone,
      bio,
      homeLocation,
      emergencyContact,
      age,
      heightCm,
      weightKg,
      bloodGroup,
      addressLine,
      addressCity,
      pincode,
      travelStyle,
      transportMode,
      tripPace,
      interests: selectedInterests,
      defaultTripDuration: defaultDuration,
      avoidOptions: aiAvoidOptions,
      preferOptions: aiPreferOptions,
    });
    if (currentUser) {
      // Personal details live in the Clerk user's metadata.
      const emailChanged = !!email && email !== currentUser.email;
      try {
        const [firstName, ...rest] = name.trim().split(/\s+/);
        await clerkUser?.update({
          firstName: firstName || undefined,
          lastName: rest.join(" ") || undefined,
          unsafeMetadata: { ...clerkUser.unsafeMetadata, username, phone, age, height_cm: heightCm, weight_kg: weightKg, blood_group: bloodGroup, address_line: addressLine, address_city: addressCity, pincode },
        });
      } catch (err: any) {
        toast.error(`Couldn't update your account: ${err?.errors?.[0]?.longMessage || err?.message}`);
        return;
      }
      // Clerk verifies a new email with a code, which its account window handles.
      if (emailChanged) {
        setEmail(currentUser.email);
        toast.info("To change your email, add and verify it in the account window that just opened.");
        clerk.openUserProfile();
      }
      updateProfileUser({ name });

      // Persist profile updates directly to Supabase (identity comes from the
      // session token attached by the sync helper).
      syncUserWithServer(
        {
          ...currentUser,
          name,
          phone,
          bio,
          city: homeLocation,
        } as UserProfile,
        false
      ).catch((err) => console.warn("[ExplorerSettingsModal] Profile sync error:", err));
    }
    toast.success("Explorer profile & settings updated successfully!");
  };

  const toggleTransport = (mode: string) => {
    setTransportMode((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const toggleAiAvoid = (option: string) => {
    setAiAvoidOptions((prev) =>
      prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]
    );
  };

  const toggleAiPrefer = (option: string) => {
    setAiPreferOptions((prev) =>
      prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]
    );
  };

  const toggleOverlay = (overlay: string) => {
    setShowOverlays((prev) =>
      prev.includes(overlay) ? prev.filter((o) => o !== overlay) : [...prev, overlay]
    );
  };

  const toggleSafetyAlert = (alertItem: string) => {
    setSafetyAlerts((prev) =>
      prev.includes(alertItem) ? prev.filter((a) => a !== alertItem) : [...prev, alertItem]
    );
  };

  const sidebarGroups = [
    {
      title: "ACCOUNT",
      items: [
        { id: "profile", label: "Profile & Identity", icon: User },
        { id: "preferences", label: "Travel Preferences", icon: Compass },
        { id: "collections", label: "Saved & Collections", icon: Bookmark },
        { id: "achievements", label: "Trip Achievements", icon: Trophy },
      ],
    },
    {
      title: "TRAVEL",
      items: [
        { id: "ai_planner", label: "AI Planner Controls", icon: Bot },
        { id: "trips_routes", label: "My Trips (Draft & Past)", icon: RouteIcon },
        { id: "map_prefs", label: "Map Preferences", icon: Map },
      ],
    },
    {
      title: "SAFETY & PRIVACY",
      items: [
        { id: "safety_alerts", label: "Safety Alerts & Ghats", icon: ShieldAlert },
        { id: "location_privacy", label: "Location & Privacy", icon: MapPin },
        { id: "security", label: "Security & Sessions", icon: Lock },
      ],
    },
    {
      title: "APP",
      items: [
        { id: "notifications", label: "Notifications", icon: Bell },
        { id: "language_region", label: "Language & Region", icon: Globe },
      ],
    },
    {
      title: "OTHER",
      items: [
        { id: "connected_accounts", label: "Connected Accounts", icon: LinkIcon },
        { id: "payments", label: "Payments & Bookings", icon: CreditCard },
        { id: "help", label: "Help & Support", icon: HelpCircle },
      ],
    },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/45 p-3 sm:p-6 backdrop-blur-md font-sans text-slate-100">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className="relative flex h-[90vh] w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Left Sidebar Navigation */}
          <div className="w-64 border-r border-slate-200/80 bg-slate-50 p-4 flex flex-col justify-between hidden md:flex">
            <div className="space-y-6">
              <div className="flex items-center gap-2.5 px-2">
                <span className="grid size-9 place-items-center rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-600">
                  <Sliders className="size-5" />
                </span>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 leading-tight">Settings</h3>
                  <p className="text-xs font-mono text-sky-600">Explorer Controls</p>
                </div>
              </div>

              <div className="space-y-4 max-h-[calc(90vh-160px)] overflow-y-auto pr-1">
                {sidebarGroups.map((group) => (
                  <div key={group.title} className="space-y-1">
                    <div className="px-2 text-xs font-extrabold font-mono uppercase tracking-wider text-slate-500">
                      {group.title}
                    </div>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setActiveTab(item.id)}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                            isActive
                              ? "bg-primary text-primary-foreground shadow-md shadow-sky-500/20"
                              : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Icon className="size-4" />
                            <span>{item.label}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* User Quick Switch Footer */}
            <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between px-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-full bg-primary text-primary-foreground font-bold font-mono text-xs">
                  {name ? name[0].toUpperCase() : (currentUser ? currentUser.name[0].toUpperCase() : "G")}
                </span>
                <div className="truncate max-w-[110px]">
                  <p className="font-bold text-slate-900 truncate">{name || currentUser?.name || "Guest Explorer"}</p>
                  <p className="text-xs text-slate-500 truncate">{email || currentUser?.email || "Not signed in"}</p>
                </div>
              </div>
              <button
                onClick={async () => {
                  // Sign out of Clerk too; clearing only the local profile left the
                  // Clerk session alive, so the next page load signed the user back in.
                  await logout();
                  onClose();
                  window.location.href = "/";
                }}
                title="Log Out"
                className="text-slate-500 hover:text-rose-400 transition"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>

          {/* Right Content Panel */}
          <div className="flex-1 flex flex-col justify-between overflow-hidden bg-white">
            {/* Top Modal Navigation Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-4 sm:px-6 py-3 gap-3">
              <div className="flex items-center gap-3 overflow-x-auto scrollbar-none py-0.5">
                {/* Skiper96 Expandable Tabs Navigation Component */}
                <Skiper96
                  tabs={sidebarGroups.map((g) => ({
                    id: g.items[0].id,
                    title: g.title,
                    icon: g.items[0].icon,
                  }))}
                  selected={sidebarGroups.findIndex((g) => g.items.some((i) => i.id === activeTab))}
                  onChange={(idx) => {
                    if (idx !== null && sidebarGroups[idx]) {
                      setActiveTab(sidebarGroups[idx].items[0].id);
                    }
                  }}
                  className="bg-slate-50/90 border-slate-200/80 shadow-xs"
                  activeColor="bg-primary text-primary-foreground font-extrabold shadow-sm"
                />

                <span className="hidden lg:inline text-xs font-semibold text-slate-500">/</span>

                <h2 className="hidden md:block text-sm font-bold text-slate-900 capitalize">
                  {activeTab.replace(/_/g, " ")}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent("etn_open_onboarding"));
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-600 hover:bg-sky-500 hover:text-black transition text-xs font-bold"
                >
                  <Sparkles className="size-3.5" />
                  <span className="hidden sm:inline">Interactive Setup Wizard</span>
                  <span className="sm:hidden">Wizard</span>
                </button>
                <button
                  onClick={onClose}
                  className="grid size-8 place-items-center rounded-full bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-900 transition cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Tab Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 sm:pb-6 space-y-6">
              {/* TAB 1: PROFILE & IDENTITY + EXPLORER PROFILE CARD */}
              {activeTab === "profile" && (
                <div className="space-y-6 max-w-3xl">
                  {/* TAMIL NADU EXPLORER IDENTITY CARD */}
                  <div className="rounded-3xl border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-sky-50/50 p-6 shadow-md space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <span className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground font-black text-2xl shadow-lg shadow-sky-500/20 font-mono">
                            {name ? name[0].toUpperCase() : (currentUser ? currentUser.name[0].toUpperCase() : "G")}
                          </span>
                          <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-amber-400 text-slate-900 font-bold text-xs">
                            ★
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-xl font-black text-slate-900">{name || currentUser?.name || "Guest Explorer"}</h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-600 border border-sky-500/30 text-xs font-mono font-bold">
                              Tamil Nadu Explorer
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">@{username || "guest"} • {homeLocation || "Tamil Nadu"}</p>
                          <p className="text-xs text-slate-500 mt-1 italic">"{bio}"</p>
                        </div>
                      </div>

                      <div className="text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-4">
                        <div className="text-xs font-mono text-slate-500">EXPLORER LEVEL</div>
                        <div className="text-xl font-black text-amber-700 font-mono">
                          Level {stats.level} {stats.rankTitle}
                        </div>
                        <div className="text-xs text-sky-600 font-mono font-bold">
                          {stats.xpEarned} XP Earned
                        </div>
                      </div>
                    </div>

                    {/* EXPLORER STATS GRID */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 font-mono">
                      <div className="rounded-2xl border border-slate-200 bg-slate-100/80 p-3.5 text-center">
                        <div className="text-xl font-black text-sky-600">{stats.districtsExplored}</div>
                        <div className="text-xs text-slate-500 uppercase">Districts Explored</div>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-100/80 p-3.5 text-center">
                        <div className="text-xl font-black text-amber-700">{stats.hillStations}</div>
                        <div className="text-xs text-slate-500 uppercase">Hill Stations</div>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-100/80 p-3.5 text-center">
                        <div className="text-xl font-black text-sky-700">{stats.waterfalls}</div>
                        <div className="text-xs text-slate-500 uppercase">Waterfalls</div>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-100/80 p-3.5 text-center">
                        <div className="text-xl font-black text-purple-700">{stats.placesVisited}</div>
                        <div className="text-xs text-slate-500 uppercase">Places Visited</div>
                      </div>
                    </div>

                    {/* SAVED PLACES QUICK PREVIEW */}
                    <div className="pt-2 border-t border-slate-200/80">
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2">
                          <Bookmark className="size-3.5 text-sky-600" />
                          <span className="text-xs font-bold text-slate-900">Saved Destinations</span>
                          <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-600 text-xs font-mono font-bold">
                            {savedPlaces.length}
                          </span>
                        </div>
                        <a
                          href="/saved"
                          className="text-xs font-mono text-sky-600 hover:text-sky-600 font-bold flex items-center gap-1"
                        >
                          <span>Open Saved Page</span>
                          <ChevronRight className="size-3" />
                        </a>
                      </div>

                      {savedPlaces.length === 0 ? (
                        <div className="p-3.5 rounded-2xl bg-slate-50/60 border border-slate-200 text-center">
                          <p className="text-xs text-slate-500">No saved destinations yet. Bookmark places while exploring.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {savedPlaces.slice(0, 4).map((place) => {
                            const slug = place.id.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                            return (
                              <div
                                key={place.id}
                                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-slate-300 transition"
                              >
                                <div className="min-w-0 flex-1">
                                  <a
                                    href={`/place/${slug}`}
                                    className="text-xs font-bold text-slate-700 hover:text-sky-600 truncate block"
                                  >
                                    {place.name}
                                  </a>
                                  <p className="text-xs text-slate-500 truncate font-mono">
                                    {place.category} • {place.district}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    removeSavedPlace(place.id);
                                    toast.success(`Removed ${place.name} from saved`);
                                  }}
                                  className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                                  title="Remove"
                                >
                                  <Trash2 className="size-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* FORM EDIT DETAILS */}
                  <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Username</label>
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Email Address</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Phone Number</label>
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Home Location</label>
                        <input
                          type="text"
                          value={homeLocation}
                          onChange={(e) => setHomeLocation(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Emergency Contact</label>
                        <input
                          type="text"
                          value={emergencyContact}
                          onChange={(e) => setEmergencyContact(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <p className="pt-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-700">Health details (shared only in emergencies)</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Age</label>
                        <input type="number" min={1} max={120} value={age} onChange={(e) => setAge(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Height (cm)</label>
                        <input type="number" min={50} max={250} value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Weight (kg)</label>
                        <input type="number" min={10} max={300} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">Blood Group</label>
                        <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="h-[46px] appearance-none w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none">
                          <option value="">Select</option>
                          {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => (
                            <option key={g}>{g}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <p className="pt-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-700">Address</p>
                    <div>
                      <label className="block text-slate-500 mb-1 font-bold">Street Address</label>
                      <input type="text" value={addressLine} onChange={(e) => setAddressLine(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">City / Town</label>
                        <input type="text" value={addressCity} onChange={(e) => setAddressCity(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1 font-bold">PIN Code</label>
                        <input type="text" inputMode="numeric" pattern="[0-9]{6}" title="6-digit PIN code" value={pincode} onChange={(e) => setPincode(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-500 mb-1 font-bold">Bio</label>
                      <textarea
                        rows={3}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3">
                      <Button
                        type="button"
                        onClick={() => {
                          setShowPasswordPanel(true);
                          setActivePasswordTab("change");
                          setPasswordStatusMsg(null);
                          setResetEmailStatus(null);
                          const el = document.getElementById("password-settings-section");
                          if (el) {
                            el.scrollIntoView({ behavior: "smooth", block: "center" });
                          }
                        }}
                        className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:border-sky-400 font-bold px-5 flex items-center justify-center gap-2 cursor-pointer transition shadow-sm"
                      >
                        <Key className="size-4 text-sky-600" />
                        <span>Change Password</span>
                      </Button>

                      <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-6 shadow-md shadow-sky-500/20 cursor-pointer">
                        Save Profile Changes
                      </Button>
                    </div>
                  </form>

                  {/* EXPLORER CONTROLS: ACCOUNT SECURITY & PASSWORD MANAGEMENT */}
                  <div id="password-settings-section" className="mt-8 rounded-2xl border border-slate-200 bg-slate-100/60 p-5 space-y-4 scroll-mt-6">
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <Lock className="size-4 text-sky-600" /> Account Security & Password Settings
                        </h4>
                        <p className="text-slate-500 text-xs mt-0.5 font-mono">
                          Change your password with your old password or request a reset link.
                        </p>
                      </div>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-600 border border-sky-500/20 font-bold">
                        Secure Vault
                      </span>
                    </div>

                    {/* Mode Tabs */}
                    <div className="grid grid-cols-2 p-1 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono">
                      <button
                        type="button"
                        onClick={() => { setActivePasswordTab("change"); setPasswordStatusMsg(null); setResetEmailStatus(null); }}
                        className={`py-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          activePasswordTab === "change"
                            ? "bg-primary text-primary-foreground shadow-md font-black"
                            : "text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        <Key className="size-3.5" /> Change Password
                      </button>
                      <button
                        type="button"
                        onClick={() => { setActivePasswordTab("forgot"); setPasswordStatusMsg(null); setResetEmailStatus(null); }}
                        className={`py-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          activePasswordTab === "forgot"
                            ? "bg-primary text-primary-foreground shadow-md font-black"
                            : "text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        <RefreshCw className="size-3.5" /> Forgot Password
                      </button>
                    </div>

                    {/* SECTION A: CHANGE PASSWORD WITH OLD PASSWORD */}
                    {activePasswordTab === "change" && (
                      <form onSubmit={handleUpdatePasswordWithOld} className="space-y-3 pt-1">
                        <div>
                          <label className="block text-slate-500 mb-1 font-bold">Current (Old) Password</label>
                          <div className="relative">
                            <Lock className="absolute left-3.5 top-3 size-4 text-slate-500" />
                            <input
                              type="password"
                              required
                              value={oldPassword}
                              onChange={(e) => setOldPassword(e.target.value)}
                              placeholder="••••••••••••"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 py-2.5 text-slate-900 focus:border-sky-500 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-slate-500 mb-1 font-bold">New Password</label>
                            <div className="relative">
                              <Key className="absolute left-3.5 top-3 size-4 text-slate-500" />
                              <input
                                type="password"
                                required
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Min 6 characters"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 py-2.5 text-slate-900 focus:border-sky-500 focus:outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-slate-500 mb-1 font-bold">Confirm New Password</label>
                            <div className="relative">
                              <Key className="absolute left-3.5 top-3 size-4 text-slate-500" />
                              <input
                                type="password"
                                required
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Repeat new password"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 py-2.5 text-slate-900 focus:border-sky-500 focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        {passwordStatusMsg && (
                          <div
                            className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                              passwordStatusMsg.type === "success"
                                ? "bg-sky-500/10 border border-sky-500/30 text-sky-600"
                                : "bg-rose-500/10 border border-rose-500/30 text-rose-700"
                            }`}
                          >
                            {passwordStatusMsg.type === "success" ? (
                              <CheckCircle2 className="size-4 shrink-0 text-sky-600" />
                            ) : (
                              <AlertCircle className="size-4 shrink-0 text-rose-700" />
                            )}
                            <span>{passwordStatusMsg.text}</span>
                          </div>
                        )}

                        <Button
                          type="submit"
                          disabled={isUpdatingPassword}
                          className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl cursor-pointer"
                        >
                          {isUpdatingPassword ? "Verifying & Updating..." : "Update Password Using Old Password"}
                        </Button>
                      </form>
                    )}

                    {/* SECTION B: FORGOT PASSWORD RECOVERY VIA EMAIL */}
                    {activePasswordTab === "forgot" && (
                      <div className="space-y-3 pt-1">
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                          <p className="text-xs text-slate-600 font-mono">
                            Registered Email: <strong className="text-sky-600">{email || currentUser?.email}</strong>
                          </p>
                          <p className="text-xs text-slate-500">
                            Forgot your password? Click below to send a secure recovery link directly to your email inbox.
                          </p>
                        </div>

                        {resetEmailStatus && (
                          <div className="p-3 bg-sky-500/10 border border-sky-500/30 rounded-xl text-sky-600 text-xs font-medium flex items-center gap-2">
                            <CheckCircle2 className="size-4 shrink-0 text-sky-600" />
                            <span>{resetEmailStatus}</span>
                          </div>
                        )}

                        <Button
                          type="button"
                          onClick={handleSendForgotPasswordEmail}
                          disabled={isSendingResetEmail}
                          className="w-full h-10 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Key className="size-4" />
                          <span>{isSendingResetEmail ? "Sending Reset Link..." : "Send Password Reset Link to Email"}</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: TRAVEL PREFERENCES */}
              {activeTab === "preferences" && (
                <div className="space-y-6 max-w-3xl text-xs">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-1">Travel Style</h3>
                    <p className="text-slate-500 mb-3">Controls how the trip planner plans your daily pace and itinerary complexity.</p>
                    <div className="grid grid-cols-3 gap-3">
                      {(["Relaxed", "Balanced", "Adventure"] as const).map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => setTravelStyle(style)}
                          className={`p-4 rounded-2xl border text-center font-bold transition cursor-pointer ${
                            travelStyle === style
                              ? "border-sky-500 bg-sky-100/30 text-sky-600"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-1">Preferred Transport</h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {["Car", "Bike", "Public transport", "Walking"].map((t) => {
                        const checked = transportMode.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => toggleTransport(t)}
                            className={`px-4 py-2 rounded-xl border font-bold text-xs transition cursor-pointer ${
                              checked
                                ? "border-sky-500 bg-sky-500/15 text-sky-600"
                                : "border-slate-200 bg-slate-100 text-slate-500"
                            }`}
                          >
                            {checked ? "☑" : "☐"} {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-1">Interest Themes (11 Categories)</h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {[
                        "Beaches",
                        "Mountains",
                        "Waterfalls",
                        "Trekking",
                        "Temples",
                        "Wildlife",
                        "Heritage",
                        "Food",
                        "Photography",
                        "Camping",
                        "Adventure",
                      ].map((interest) => {
                        const isSel = selectedInterests.includes(interest);
                        return (
                          <button
                            key={interest}
                            type="button"
                            onClick={() => toggleInterest(interest)}
                            className={`px-3.5 py-1.5 rounded-full border text-xs font-bold transition cursor-pointer ${
                              isSel
                                ? "border-sky-500 bg-primary text-primary-foreground"
                                : "border-slate-200 bg-slate-100 text-slate-500"
                            }`}
                          >
                            {isSel ? "✓ " : "+ "} {interest}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: SAVED & COLLECTIONS */}
              {activeTab === "collections" && (
                <div className="space-y-6 max-w-3xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">My Collections & Favorites</h3>
                      <p className="text-xs text-slate-500">Places and attractions you have bookmarked across Tamil Nadu</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-sky-500/20 text-sky-600 text-xs font-mono font-bold">
                      {savedPlaces.length} Saved
                    </span>
                  </div>

                  {savedPlaces.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-slate-100/50 p-8 text-center space-y-4">
                      <div className="grid size-14 place-items-center rounded-2xl bg-sky-50 text-amber-700 mx-auto">
                        <Bookmark className="size-7" />
                      </div>
                      <div className="max-w-md mx-auto">
                        <h4 className="text-sm font-bold text-slate-900">No saved places or collections yet</h4>
                        <p className="text-xs text-slate-500 mt-1">
                          Click the bookmark icon on any destination, hill station, or waterfall across ExploreTN to save it here!
                        </p>
                      </div>
                      <div>
                        <a
                          href="/places"
                          onClick={onClose}
                          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition"
                        >
                          <Compass className="size-4" />
                          <span>Explore Places & Destinations →</span>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {savedPlaces.map((place) => {
                          const slug = place.id.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                          return (
                            <div
                              key={place.id}
                              className="p-3.5 rounded-2xl border border-slate-200 bg-slate-100/90 flex flex-col justify-between gap-3 group hover:border-slate-300 transition"
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div className="min-w-0">
                                  <a
                                    href={`/place/${slug}`}
                                    onClick={onClose}
                                    className="font-bold text-slate-900 text-sm hover:text-sky-600 truncate block transition"
                                  >
                                    {place.name}
                                  </a>
                                  <p className="text-xs text-slate-500 mt-0.5 font-mono">
                                    {place.category} • {place.district}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    removeSavedPlace(place.id);
                                    toast.success(`Removed ${place.name} from saved collections`);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
                                  title="Remove from saved"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 font-mono text-xs">
                                <a
                                  href={`/place/${slug}`}
                                  onClick={onClose}
                                  className="flex-1 py-1.5 text-center rounded-xl bg-sky-50 hover:bg-sky-100 text-slate-700 font-bold transition"
                                >
                                  View Place
                                </a>
                                <a
                                  href={`/routes?destination=${encodeURIComponent(place.name)}`}
                                  onClick={onClose}
                                  className="flex-1 py-1.5 text-center rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 font-bold border border-sky-500/20 transition"
                                >
                                  Plan Route
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 text-center">
                        <a
                          href="/saved"
                          onClick={onClose}
                          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition"
                        >
                          <Bookmark className="size-4" />
                          <span>Open Full Saved Places & Collections Page ({savedPlaces.length}) →</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: AI PLANNER CONTROLS */}
              {activeTab === "ai_planner" && (
                <div className="space-y-6 max-w-3xl text-xs font-sans">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-500 mb-1 font-bold">Default Trip Duration</label>
                      <select
                        value={defaultDuration}
                        onChange={(e) => setDefaultDuration(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 font-mono"
                      >
                        <option value={1}>1 Day</option>
                        <option value={2}>2 Days</option>
                        <option value={3}>3 Days (Recommended)</option>
                        <option value={5}>5 Days</option>
                        <option value={7}>7 Days</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-500 mb-1 font-bold">Default Travel Mode</label>
                      <select
                        value={defaultMode}
                        onChange={(e) => setDefaultMode(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 font-mono"
                      >
                        <option value="Car">Car / SUV</option>
                        <option value="Bike">Motorcycle</option>
                        <option value="Bus">Public Bus</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 mb-2">Avoid Parameters</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {["Toll roads", "Unpaved roads", "Difficult ghat roads", "Highways"].map((opt) => {
                        const checked = aiAvoidOptions.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => toggleAiAvoid(opt)}
                            className={`p-3 rounded-xl border text-left font-bold transition cursor-pointer ${
                              checked ? "border-amber-500 bg-amber-500/10 text-amber-700" : "border-slate-200 bg-slate-100 text-slate-500"
                            }`}
                          >
                            {checked ? "☑" : "☐"} Avoid {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 mb-2">Prefer Parameters</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {["Scenic routes", "Tourist attractions", "Food stops", "Viewpoints", "Less crowded places"].map((opt) => {
                        const checked = aiPreferOptions.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => toggleAiPrefer(opt)}
                            className={`p-3 rounded-xl border text-left font-bold transition cursor-pointer ${
                              checked ? "border-sky-500 bg-sky-500/10 text-sky-600" : "border-slate-200 bg-slate-100 text-slate-500"
                            }`}
                          >
                            {checked ? "☑" : "☐"} Prefer {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: TRIPS & ROUTES */}
              {activeTab === "trips_routes" && <MyTripsPanel onClose={onClose} />}
              {activeTab === "achievements" && <TripAchievementsPanel />}

              {/* TAB 6: MAP PREFERENCES */}
              {activeTab === "map_prefs" && (
                <div className="space-y-6 max-w-3xl text-xs font-sans">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 mb-2">Default Map View</h3>
                    <div className="grid grid-cols-3 gap-3">
                      {(["Standard", "Satellite", "Terrain"] as const).map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => setMapStyle(style)}
                          className={`p-4 rounded-2xl border text-center font-bold transition cursor-pointer ${
                            mapStyle === style ? "border-sky-500 bg-sky-100/30 text-sky-600" : "border-slate-200 bg-slate-100 text-slate-500"
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 8: SAFETY ALERTS */}
              {activeTab === "safety_alerts" && (
                <div className="space-y-6 max-w-3xl text-xs font-sans">
                  <h3 className="text-base font-bold text-slate-900">Safety Alert Subscriptions</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      "Ghat road warnings",
                      "Heavy rainfall",
                      "Landslide alerts",
                      "Road closures",
                      "Wildlife crossing alerts",
                      "Low visibility",
                    ].map((alertItem) => {
                      const checked = safetyAlerts.includes(alertItem);
                      return (
                        <button
                          key={alertItem}
                          type="button"
                          onClick={() => toggleSafetyAlert(alertItem)}
                          className={`p-3.5 rounded-2xl border text-left font-bold transition cursor-pointer ${
                            checked ? "border-sky-500 bg-sky-500/10 text-sky-600" : "border-slate-200 bg-slate-100 text-slate-500"
                          }`}
                        >
                          {checked ? "☑" : "☐"} {alertItem}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 9: LOCATION & PRIVACY */}
              {activeTab === "location_privacy" && (
                <div className="space-y-6 max-w-3xl text-xs font-sans">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Device Location & Privacy Settings</h3>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Configure your starting origin, live GPS detection, and location sharing preferences for routes and weather alerts.
                    </p>
                  </div>

                  {/* Location Access Toggle */}
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-100 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-900">Allow Device Location Access</p>
                      <p className="text-slate-500 text-xs">Used for nearby places, start origin routing, and ghat safety warnings.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newEnabled = !userLoc.enabled;
                        saveStoredUserLocation({ enabled: newEnabled });
                        setUserLoc((prev) => ({ ...prev, enabled: newEnabled }));
                        toast.success(`Device Location Access ${newEnabled ? "Enabled" : "Disabled"}`);
                      }}
                      className={`px-4 py-1.5 rounded-full font-bold transition text-xs cursor-pointer ${
                        userLoc.enabled
                          ? "bg-sky-500/20 text-sky-600 border border-sky-500/40"
                          : "bg-sky-50 text-slate-500 border border-slate-300"
                      }`}
                    >
                      {userLoc.enabled ? "✓ Enabled" : "Disabled"}
                    </button>
                  </div>

                  {/* Current Base Location Input & Live GPS Detection */}
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-100 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">Current Base Location</p>
                        <p className="text-slate-500 text-xs">Used as the default starting origin for district routes and AI trip planning.</p>
                      </div>
                      <button
                        type="button"
                        disabled={isDetectingGps}
                        onClick={async () => {
                          setIsDetectingGps(true);
                          try {
                            const res = await detectBrowserGPSLocation();
                            setUserLoc(getStoredUserLocation());
                            setBaseCityInput(res.city);
                            toast.success(`Live GPS Detected: ${res.city}`);
                          } catch (err: any) {
                            toast.error(err?.message || "Failed to detect live GPS location.");
                          } finally {
                            setIsDetectingGps(false);
                          }
                        }}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition text-xs cursor-pointer shrink-0"
                      >
                        <MapPin className="size-3.5" />
                        <span>{isDetectingGps ? "Detecting Live GPS..." : "Detect Live GPS Location"}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={baseCityInput}
                        onChange={(e) => setBaseCityInput(e.target.value)}
                        placeholder="e.g. Madurai, Tamil Nadu or Chennai, Tamil Nadu"
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-900 focus:border-sky-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          saveStoredUserLocation({ city: baseCityInput, enabled: true });
                          setUserLoc(getStoredUserLocation());
                          toast.success(`Base location updated to ${baseCityInput}`);
                        }}
                        className="px-4 py-3 rounded-xl bg-sky-50 text-sky-600 border border-sky-500/30 font-bold hover:bg-sky-100 transition"
                      >
                        Save Base City
                      </button>
                    </div>

                    {userLoc.coords && (
                      <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs font-mono text-slate-500">
                        <span>LATITUDE / LONGITUDE</span>
                        <span className="text-sky-600 font-bold">
                          {userLoc.coords.lat.toFixed(4)}° N, {userLoc.coords.lng.toFixed(4)}° E
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 10: SECURITY */}
              {activeTab === "security" && (
                <div className="space-y-6 max-w-3xl text-xs font-sans">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Active Device Sessions</h3>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Devices currently authenticated to your ExploreTN account detected via HTTP User-Agent headers.
                    </p>
                  </div>

                  <div className="space-y-3 font-mono">
                    {sessions.map((session) => (
                      <div
                        key={session.id}
                        className="p-4 rounded-2xl border border-slate-200 bg-slate-100 flex justify-between items-center"
                      >
                        <div className="flex items-center gap-3">
                          {session.deviceType === "desktop" ? (
                            <Laptop className="size-5 text-sky-600" />
                          ) : (
                            <Smartphone className="size-5 text-slate-500" />
                          )}
                          <div>
                            <p className="font-bold text-slate-900 flex items-center gap-2">
                              <span>{session.deviceName}</span>
                              <span className="text-xs text-slate-500 font-sans font-normal">({session.browser})</span>
                            </p>
                            <p className="text-slate-500 text-xs">
                              {session.location} • {session.lastActive}
                            </p>
                          </div>
                        </div>

                        {session.isCurrentSession ? (
                          <span className="text-sky-600 font-bold px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-xs">
                            Current Session
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = revokeDeviceSession(session.id);
                              setSessions(updated);
                              toast.success(`Revoked session on ${session.deviceName}`);
                            }}
                            className="text-rose-700 hover:text-rose-300 font-bold px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-xs transition cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50">
                    <h3 className="text-sm font-bold text-rose-700">Delete account</h3>
                    <p className="text-slate-600 text-xs mt-1">
                      Permanently deletes your ExploreTN sign-in and profile. This cannot be undone.
                    </p>
                    <button
                      type="button"
                      disabled={deletingAccount}
                      onClick={handleDeleteAccount}
                      className="mt-3 text-white font-bold px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-xs transition cursor-pointer"
                    >
                      {deletingAccount ? "Deleting…" : "Delete my account"}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 11: NOTIFICATIONS */}
              {activeTab === "notifications" && (
                <div className="space-y-6 max-w-3xl text-xs font-sans">
                  <h3 className="text-base font-bold text-slate-900">Granular Notification Channels</h3>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={channels.push} onChange={(e) => setChannels({ ...channels, push: e.target.checked })} />
                      Push Notifications
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={channels.email} onChange={(e) => setChannels({ ...channels, email: e.target.checked })} />
                      Email Bulletins
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 12: LANGUAGE & REGION */}
              {activeTab === "language_region" && (
                <div className="space-y-6 max-w-3xl text-xs font-sans">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-500 mb-1 font-bold">Display Language</label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900"
                      >
                        <option value="English">English</option>
                        <option value="Tamil">தமிழ் (Tamil)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-500 mb-1 font-bold">Distance Units</label>
                      <select
                        value={unitDistance}
                        onChange={(e) => setUnitDistance(e.target.value as any)}
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900"
                      >
                        <option value="Kilometers">Kilometers (km)</option>
                        <option value="Miles">Miles (mi)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 13: CONNECTED ACCOUNTS */}
              {activeTab === "connected_accounts" && (
                <div className="space-y-6 max-w-3xl text-xs font-sans">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Social & External Accounts</h3>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Connect your Apple account to enable 1-click login and cross-device sync.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {/* Google Account */}
                    {(() => {
                      const isGoogleConnected = Boolean(
                        clerkUser?.externalAccounts.some((a) => a.provider === "google")
                      );
                      // Google sign-in is turned off in Clerk, so only show an account that's already linked.
                      if (!isGoogleConnected) return null;

                      return (
                        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-100 flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-slate-900 font-bold">G</span>
                            <div>
                              <p className="font-bold text-slate-900">Google Account</p>
                              <p className="text-slate-500 text-xs">
                                {isGoogleConnected && currentUser?.email
                                  ? `Linked to ${currentUser.email}`
                                  : "Not connected"}
                              </p>
                            </div>
                          </div>
                          {isGoogleConnected ? (
                            <span className="px-4 py-1.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-600 font-bold text-xs">
                              ✓ Connected
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => clerk.openUserProfile()}
                              className="px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-slate-900 font-bold text-xs hover:bg-white hover:text-black transition cursor-pointer"
                            >
                              Connect Google
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    {/* Apple ID */}
                    {(() => {
                      const isAppleConnected = Boolean(currentUser?.authProvider === "apple");

                      return (
                        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-100 flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-slate-900 font-bold"></span>
                            <div>
                              <p className="font-bold text-slate-900">Apple ID</p>
                              <p className="text-slate-500 text-xs">
                                {isAppleConnected && currentUser?.email
                                  ? `Linked to ${currentUser.email}`
                                  : "Not connected"}
                              </p>
                            </div>
                          </div>
                          {isAppleConnected ? (
                            <span className="px-4 py-1.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-600 font-bold text-xs">
                              ✓ Connected
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                toast.info("Apple Sign-In is coming soon in an upcoming update.");
                              }}
                              className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-slate-500 font-medium text-xs hover:text-slate-900 transition cursor-pointer"
                            >
                              Not Connected
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* TAB 14: PAYMENTS & BOOKINGS */}
              {activeTab === "payments" && (
                <div className="p-8 text-center border border-dashed border-slate-200 rounded-3xl bg-slate-100/60 text-xs">
                  <CreditCard className="size-8 text-zinc-600 mx-auto mb-2" />
                  <p className="font-bold text-slate-600">Payments & Booking Engine</p>
                  <p className="text-slate-500 mt-1">Stays & activity reservations system launching in upcoming release.</p>
                </div>
              )}

              {/* TAB 15: HELP & SUPPORT */}
              {activeTab === "help" && (
                <div className="p-8 text-center border border-slate-200 rounded-3xl bg-slate-100/60 text-xs space-y-3">
                  <HelpCircle className="size-8 text-sky-600 mx-auto" />
                  <p className="font-bold text-slate-900">Need assistance with your ExploreTN trip?</p>
                  <Button
                    onClick={() => {
                      onClose();
                      window.location.href = "/support";
                    }}
                    className="bg-primary text-primary-foreground font-bold"
                  >
                    Contact Travel Helpdesk
                  </Button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
