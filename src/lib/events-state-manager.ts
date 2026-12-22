export interface SuggestedFestivalSubmission {
  id: string;
  festivalName: string;
  district: string;
  location: string;
  typicalMonth: string;
  description: string;
  culturalSignificance?: string;
  photoUrl?: string;
  officialSource?: string;
  submitterName: string;
  submitterEmail: string;
  submittedAt: string;
  status: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
}

export function getSavedEventIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("etn_saved_events");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveEventToUser(eventId: string) {
  if (typeof window === "undefined") return;
  const current = getSavedEventIds();
  if (current.includes(eventId)) return;
  const updated = [eventId, ...current];
  localStorage.setItem("etn_saved_events", JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent("etn_saved_events_updated", { detail: updated }));
}

export function removeSavedEvent(eventId: string) {
  if (typeof window === "undefined") return;
  const current = getSavedEventIds();
  const updated = current.filter((id) => id !== eventId);
  localStorage.setItem("etn_saved_events", JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent("etn_saved_events_updated", { detail: updated }));
}

export function getCommunityFestivalSuggestions(): SuggestedFestivalSubmission[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("etn_festival_suggestions");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveFestivalSuggestion(submission: SuggestedFestivalSubmission) {
  if (typeof window === "undefined") return;
  const current = getCommunityFestivalSuggestions();
  const updated = [submission, ...current];
  localStorage.setItem("etn_festival_suggestions", JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent("etn_festival_suggestions_updated", { detail: updated }));
}
