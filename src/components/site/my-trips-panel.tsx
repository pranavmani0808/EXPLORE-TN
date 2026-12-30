import { useT } from "@/hooks/use-lang";
import { useDayText } from "@/hooks/use-day-text";
import { useEffect, useState } from "react";
import { Trash2, CheckCircle2, CalendarDays, Route as RouteIcon, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { getCurrentAuthUser } from "@/lib/auth-rbac";
import {
  getUserSavedTrips,
  updateUserTrip,
  deleteUserTrip,
  tripStatus,
  TRAVEL_MODES,
  TRIPS_UPDATED_EVENT,
  type SavedTripPlan,
  type TripStatus,
  type TravelMode,
} from "@/lib/user-saved-trips";
import { parseISO } from "date-fns";
import { computeTripAchievements, tripKm } from "@/lib/trip-achievements";

function useUserTrips() {
  const userId = getCurrentAuthUser()?.id ?? "";
  const [trips, setTrips] = useState<SavedTripPlan[]>([]);
  useEffect(() => {
    const load = () => setTrips(getUserSavedTrips(getCurrentAuthUser()?.id ?? ""));
    load();
    window.addEventListener(TRIPS_UPDATED_EVENT, load);
    window.addEventListener("etn_auth_updated", load);
    return () => {
      window.removeEventListener(TRIPS_UPDATED_EVENT, load);
      window.removeEventListener("etn_auth_updated", load);
    };
  }, []);
  return { userId, trips };
}

const TABS: Array<{ id: TripStatus; label: string; empty: string }> = [
  { id: "draft", label: "Draft Trips", empty: "Trips you save from the AI planner land here as drafts." },
  { id: "upcoming", label: "Upcoming", empty: "Give a draft a start date to move it here." },
  { id: "completed", label: "Completed & Past", empty: "Mark a trip completed after you travel to earn achievements." },
];

function TripRow({ trip, userId }: { trip: SavedTripPlan; userId: string }) {
  const t = useT();
  const dayText = useDayText();
  const day = (iso: string) => dayText(parseISO(iso), "d MMM yyyy");
  const status = tripStatus(trip);
  const [date, setDate] = useState(trip.startDate ?? "");
  const [completing, setCompleting] = useState(false);
  const [mode, setMode] = useState<TravelMode>(trip.travelMode ?? "Car");
  const [km, setKm] = useState(String(Math.round(tripKm(trip)) || ""));

  const schedule = () => {
    if (!date) {
      toast.error(t("Pick a start date first."));
      return;
    }
    updateUserTrip(userId, trip.id, { status: "upcoming", startDate: date });
    toast.success(t("{title} scheduled for {date}", { title: trip.title, date: day(date) }));
  };
  const complete = () => {
    const distance = Number(km);
    if (!Number.isFinite(distance) || distance < 0) {
      toast.error(t("Enter the distance you travelled in km."));
      return;
    }
    updateUserTrip(userId, trip.id, { status: "completed", travelMode: mode, actualDistanceKm: distance, completedAt: new Date().toISOString() });
    setCompleting(false);
    toast.success(t("Trip completed: {distance} km by {mode}. Check your achievements!", { distance, mode }));
  };

  return (
    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-slate-900 text-sm truncate">{t(trip.title)}</p>
          <p className="text-slate-500 mt-0.5">
            {trip.origin} → {trip.destination} • {t(trip.days === 1 ? "1 day" : "{n} days", { n: trip.days })} • {(trip.stops || []).length} {t("stops")}
            {tripKm(trip) ? t(" • {trip} km", { trip: Math.round(tripKm(trip)) }) : ""}
          </p>
          {status === "upcoming" && trip.startDate && <p className="text-sky-700 font-semibold mt-0.5">{t("Starts")} {day(trip.startDate)}</p>}
          {status === "completed" && (
            <p className="text-sky-700 font-semibold mt-0.5">
              {t("Completed")} {trip.completedAt && day(trip.completedAt)} • {trip.travelMode ?? "—"}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            deleteUserTrip(userId, trip.id);
            toast.success(t("Removed {title}", { title: trip.title }));
          }}
          className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition"
          title={t("Delete trip")}
          aria-label={t("Delete {title}", { title: trip.title })}
        >
          <Trash2 className="size-4" />
        </button>
      </div>

      {status !== "completed" && !completing && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label={t("Trip start date")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none"
          />
          <button type="button" onClick={schedule} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 font-bold text-sky-700 hover:bg-sky-100">
            <CalendarDays className="size-3.5" /> {status === "upcoming" ? t("Reschedule") : t("Schedule trip")}
          </button>
          <button type="button" onClick={() => setCompleting(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 font-bold text-sky-700 hover:bg-sky-100">
            <CheckCircle2 className="size-3.5" /> {t("Mark completed")}
          </button>
        </div>
      )}

      {completing && (
        <div className="flex flex-wrap items-end gap-2 rounded-xl bg-sky-50/60 border border-sky-200 p-3">
          <label className="space-y-1">
            <span className="block font-bold text-slate-600">{t("Travelled by")}</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as TravelMode)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-900">
              {TRAVEL_MODES.map((m) => (
                <option key={m} value={m}>{t(m)}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="block font-bold text-slate-600">{t("Distance (km)")}</span>
            <input type="number" min={0} value={km} onChange={(e) => setKm(e.target.value)} className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-900" />
          </label>
          <button type="button" onClick={complete} className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground hover:bg-primary/90">
            {t("Save as completed")}
          </button>
          <button type="button" onClick={() => setCompleting(false)} className="rounded-xl px-3 py-2 font-bold text-slate-500 hover:bg-white">
            {t("Cancel")}
          </button>
        </div>
      )}
    </div>
  );
}

export function MyTripsPanel({ onClose }: { onClose?: () => void }) {
  const t = useT();
  const { userId, trips } = useUserTrips();
  const [tab, setTab] = useState<TripStatus>("draft");
  const shown = trips.filter((t) => tripStatus(t) === tab);

  if (!userId) {
    return <p className="text-xs text-slate-500">{t("Sign in to see the trips saved to your account.")}</p>;
  }

  return (
    <div className="space-y-5 max-w-3xl text-xs font-sans">
      <div>
        <h3 className="text-base font-bold text-slate-900">{t("My Trips")}</h3>
        <p className="text-slate-500">{t("Drafts you saved, trips you have scheduled, and trips you have completed.")}</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((item) => {
          const count = trips.filter((x) => tripStatus(x) === item.id).length;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`rounded-full px-4 py-2 font-bold border transition ${tab === item.id ? "bg-primary text-primary-foreground border-sky-600" : "bg-white text-slate-600 border-slate-200 hover:bg-sky-50"}`}
            >
              {t(item.label)} ({count})
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8 text-center space-y-3">
          <RouteIcon className="size-7 text-sky-600 mx-auto" />
          <p className="text-slate-500">{TABS.find((t) => t.id === tab)?.empty}</p>
          {tab === "draft" && (
            <a href="/planner" onClick={onClose} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground hover:bg-primary/90">
              <Sparkles className="size-4" /> {t("Plan a trip with AI")}
            </a>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((trip) => (
            <TripRow key={trip.id} trip={trip} userId={userId} />
          ))}
        </div>
      )}
    </div>
  );
}

export function TripAchievementsPanel() {
  const t = useT();
  const { userId, trips } = useUserTrips();
  const { achievements, totalKm, bikeKm, completedTrips, hillsVisited } = computeTripAchievements(trips);
  const earned = achievements.filter((a) => a.earned).length;

  if (!userId) {
    return <p className="text-xs text-slate-500">{t("Sign in to track your trip achievements.")}</p>;
  }

  return (
    <div className="space-y-5 max-w-3xl text-xs font-sans">
      <div>
        <h3 className="text-base font-bold text-slate-900">{t("Trip Achievements")}</h3>
        <p className="text-slate-500">{t("Earned automatically every time you mark a trip completed.")}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ["Badges earned", `${earned} / ${achievements.length}`],
          ["Trips completed", String(completedTrips)],
          ["Distance covered", `${totalKm.toLocaleString("en-IN")} km`],
          ["On a bike", `${bikeKm.toLocaleString("en-IN")} km`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-3">
            <p className="text-slate-500 font-semibold">{t(label)}</p>
            <p className="text-lg font-black text-slate-900">{value}</p>
          </div>
        ))}
      </div>
      {hillsVisited.length > 0 && <p className="text-slate-600">{t("Hill stations reached:")} <b>{hillsVisited.join(", ")}</b></p>}

      <div className="grid gap-3 sm:grid-cols-2">
        {[...achievements].sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress - a.progress).map((a) => (
          <div key={a.id} className={`rounded-2xl border p-3 flex gap-3 ${a.earned ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white opacity-80"}`}>
            <span className={`text-2xl ${a.earned ? "" : "grayscale"}`} aria-hidden>{a.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-900">{t(a.title)} {a.earned && <span className="text-amber-600">✓</span>}</p>
              <p className="text-slate-500">{t(a.detail)}</p>
              {!a.earned && (
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                  <div className="h-1.5 rounded-full bg-sky-500" style={{ width: `${Math.round(a.progress * 100)}%` }} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
