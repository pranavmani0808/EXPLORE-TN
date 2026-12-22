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
