/**
 * Keeps saved places and planner trips on the signed-in account.
 *
 * localStorage stays the copy the pages read, so saving works offline and before the
 * database answers. Each change is also queued here, sent to Supabase, and the account's
 * list is read back. Row level security limits every request to the signed-in user's rows.
 */
import { getClerkSessionToken, supabase } from "./supabase-client";

export type SyncKind = "places" | "trips";
type Item = Record<string, unknown>;

export interface SyncRemote {
  /** The signed-in Clerk user, or null when there is no usable session. */
  userId(): Promise<string | null>;
  /** These throw on failure. */
  upsert(kind: SyncKind, userId: string, items: Item[]): Promise<void>;
  remove(kind: SyncKind, userId: string, keys: string[]): Promise<void>;
  /** The whole list, newest first. */
  list(kind: SyncKind, userId: string): Promise<Item[]>;
}

interface SyncState {
  /** False until this browser has once merged its own list into the account. */
  synced: boolean;
  /** Changes not yet confirmed by the database. `n` tells a newer change from the one that was sent. */
  pending: Record<string, { op: "save" | "remove"; n: string }>;
}

const KINDS: SyncKind[] = ["places", "trips"];
const LOCAL = {
  places: { key: "etn_saved_places", event: "etn-saved-places-updated" },
  trips: { key: "explore_tn_user_saved_trips", event: "etn_user_trips_updated" },
};

/** One place can carry a different id on different pages, but its slug is the same. */
export function syncKey(kind: SyncKind, item: { id?: unknown; slug?: unknown }): string {
  return kind === "places" ? String(item.slug || item.id).toLowerCase() : String(item.id);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const listKey = (kind: SyncKind, userId: string) => `${LOCAL[kind].key}_${userId}`;
const stateKey = (kind: SyncKind, userId: string) => `etn_sync_${kind}_${userId}`;
const readList = (kind: SyncKind, userId: string) => readJson<Item[]>(listKey(kind, userId), []);
const readState = (kind: SyncKind, userId: string) =>
  readJson<SyncState>(stateKey(kind, userId), { synced: false, pending: {} });
const writeState = (kind: SyncKind, userId: string, state: SyncState) =>
  localStorage.setItem(stateKey(kind, userId), JSON.stringify(state));

let counter = 0;
const nextMark = () => `${Date.now()}-${counter++}`;

/** Call after changing the local list. Queues the change and sends it in the background. */
export function queueChange(
  kind: SyncKind,
  userId: string | undefined,
  key: string,
  op: "save" | "remove",
) {
  if (typeof window === "undefined" || !userId) return;
  const state = readState(kind, userId);
  state.pending[key] = { op, n: nextMark() };
  writeState(kind, userId, state);
  void syncAccount();
}

async function syncKind(kind: SyncKind, userId: string, remote: SyncRemote) {
  const first = readState(kind, userId);
  if (!first.synced) {
    // Everything saved in this browser before now belongs to the account too.
    for (const item of readList(kind, userId)) {
      first.pending[syncKey(kind, item)] ??= { op: "save", n: nextMark() };
    }
    first.synced = true;
    writeState(kind, userId, first);
  }

  const sent = { ...first.pending };
  const local = new Map(readList(kind, userId).map((item) => [syncKey(kind, item), item]));
  const keys = Object.keys(sent);
  const saves = keys.flatMap((k) => {
    const item = local.get(k);
    return sent[k]?.op === "save" && item ? [item] : [];
  });
  const removals = keys.filter((k) => sent[k]?.op === "remove");
  if (saves.length) await remote.upsert(kind, userId, saves);
  if (removals.length) await remote.remove(kind, userId, removals);

  const remoteItems = await remote.list(kind, userId);
  // Signed out or switched account while waiting: that reply says nothing about this user.
  if ((await remote.userId()) !== userId) return;

  // Read again: the user may have saved or removed something while the requests ran.
  const state = readState(kind, userId);
  for (const k of keys) if (state.pending[k]?.n === sent[k]?.n) delete state.pending[k];
  const merged = new Map(remoteItems.map((item) => [syncKey(kind, item), item]));
  for (const item of readList(kind, userId)) {
    const k = syncKey(kind, item);
    if (state.pending[k]?.op === "save") merged.set(k, item);
  }
  for (const [k, change] of Object.entries(state.pending)) {
    if (change.op === "remove") merged.delete(k);
  }
  const next = [...merged.values()].sort((a, b) =>
    String(b["savedAt"] ?? "").localeCompare(String(a["savedAt"] ?? "")),
  );
  writeState(kind, userId, state);
  const json = JSON.stringify(next);
  if (json === JSON.stringify(readList(kind, userId))) return;
  localStorage.setItem(listKey(kind, userId), json);
  window.dispatchEvent(new CustomEvent(LOCAL[kind].event, { detail: next }));
}

const supabaseRemote: SyncRemote = {
  async userId() {
    // Without a token Supabase would answer as an anonymous visitor.
    if (!(await getClerkSessionToken())) return null;
    const clerkWindow = window as unknown as { Clerk?: { user?: { id: string } | null } };
    return clerkWindow.Clerk?.user?.id ?? null;
  },
  async upsert(kind, userId, items) {
    const updated_at = new Date().toISOString();
    const { error } =
      kind === "places"
        ? await supabase.from("saved_places").upsert(
            items.map((item) => ({
              user_id: userId,
              place_key: syncKey(kind, item),
              item,
              updated_at,
            })),
            { onConflict: "user_id,place_key" },
          )
        : await supabase.from("saved_trips").upsert(
            items.map((item) => ({
              user_id: userId,
              plan_id: syncKey(kind, item),
              title: String(item["title"] || "Trip"),
              destination: String(item["destination"] || ""),
              plan: item,
              updated_at,
            })),
            { onConflict: "user_id,plan_id" },
          );
    if (error) throw new Error(error.message);
  },
  async remove(kind, userId, keys) {
    const { error } =
      kind === "places"
        ? await supabase.from("saved_places").delete().eq("user_id", userId).in("place_key", keys)
        : await supabase.from("saved_trips").delete().eq("user_id", userId).in("plan_id", keys);
    if (error) throw new Error(error.message);
  },
  // ponytail: one request, so Supabase's 1,000-row cap applies. Page it if anyone saves that many.
  async list(kind, userId) {
    if (kind === "places") {
      const { data, error } = await supabase
        .from("saved_places")
        .select("item")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data.map((row) => row.item as Item);
    }
    const { data, error } = await supabase
      .from("saved_trips")
      .select("plan")
      .eq("user_id", userId)
      .not("plan", "is", null)
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data.map((row) => row.plan as Item);
  },
};

let running = false;
let again = false;

/** Sends queued changes and loads the account's list. A failure keeps the local list and the queue. */
export async function syncAccount(remote: SyncRemote = supabaseRemote): Promise<void> {
  if (typeof window === "undefined") return;
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    do {
      again = false;
      const userId = await remote.userId();
      if (!userId) return;
      for (const kind of KINDS) {
        try {
          await syncKind(kind, userId, remote);
        } catch (err) {
          console.warn(`[AccountSync] ${kind} not synced, will retry:`, err);
        }
      }
    } while (again);
  } catch (err) {
    console.warn("[AccountSync] not synced, will retry:", err);
  } finally {
    running = false;
  }
}

/** Picks up changes from other devices when the visitor comes back to the page or back online. */
export function watchAccountSync(): () => void {
  const onVisible = () => {
    if (document.visibilityState === "visible") void syncAccount();
  };
  const onOnline = () => void syncAccount();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("online", onOnline);
  return () => {
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("online", onOnline);
  };
}
