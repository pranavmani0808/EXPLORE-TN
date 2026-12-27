// Self-check: two browsers, one account, a fake database.
// npx esbuild src/lib/account-sync.check.ts --bundle --platform=node --format=esm --alias:@=./src | node --input-type=module
import assert from "node:assert";
import { queueChange, syncAccount, syncKey, type SyncKind, type SyncRemote } from "./account-sync";

type Item = Record<string, unknown>;
type Store = Map<string, string>;
let store: Store = new Map();
let events = 0;
const globals = globalThis as unknown as Record<string, unknown>;
globals["localStorage"] = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
};
globals["window"] = { dispatchEvent: () => void events++ };
console.warn = () => {};

const U = "user_1";
const KEY = { places: `etn_saved_places_${U}`, trips: `explore_tn_user_saved_trips_${U}` };
const db: Record<SyncKind, Map<string, Item>> = { places: new Map(), trips: new Map() };
let signedIn: string | null = U;
let fail = false;
let during: (() => void) | null = null;
const remote: SyncRemote = {
  userId: async () => signedIn,
  upsert: async (kind, _u, items) => {
    if (fail) throw new Error("offline");
    for (const i of items) db[kind].set(syncKey(kind, i), i);
  },
  remove: async (kind, _u, keys) => {
    if (fail) throw new Error("offline");
    for (const k of keys) db[kind].delete(k);
  },
  list: async (kind) => {
    if (fail) throw new Error("offline");
    const rows = [...db[kind].values()];
    if (kind === "places") during?.();
    return rows;
  },
};
const list = (kind: SyncKind): Item[] => JSON.parse(store.get(KEY[kind]) ?? "[]");
const ids = (kind: SyncKind) =>
  list(kind)
    .map((i) => i["id"])
    .join();
const put = (kind: SyncKind, items: Item[]) => store.set(KEY[kind], JSON.stringify(items));
const save = (kind: SyncKind, item: Item) => {
  put(kind, [item, ...list(kind).filter((i) => i["id"] !== item["id"])]);
  queueChange(kind, U, syncKey(kind, item), "save");
};
const drop = (kind: SyncKind, id: string) => {
  put(
    kind,
    list(kind).filter((i) => i["id"] !== id),
  );
  queueChange(kind, U, id, "remove");
};
// queueChange starts a background sync against the real client, which stops at once: no session here.
const sync = async () => {
  await new Promise((r) => setTimeout(r, 0));
  await syncAccount(remote);
};

const laptop: Store = new Map();
const phone: Store = new Map();

// Places and trips saved before this feature move to the account and reach the phone.
store = laptop;
put("places", [{ id: "a", savedAt: "2026-01-01" }]);
put("trips", [{ id: "trip-1", title: "Ooty", savedAt: "2026-01-01" }]);
await sync();
store = phone;
await sync();
assert.equal(ids("places"), "a");
assert.equal(ids("trips"), "trip-1");

// Newest first, and an unchanged list tells the pages nothing.
save("places", { id: "b", savedAt: "2026-02-01" });
await sync();
assert.equal(ids("places"), "b,a");
events = 0;
await sync();
assert.equal(events, 0);

// A removal on the phone reaches the laptop and does not come back from its old copy.
drop("places", "a");
await sync();
store = laptop;
await sync();
assert.equal(ids("places"), "b");
assert.equal([...db.places.keys()].join(), "b");

// Offline: the local list stays and the change is sent later.
fail = true;
save("places", { id: "c", savedAt: "2026-03-01" });
await sync();
assert.equal(ids("places"), "c,b");
assert.equal(db.places.has("c"), false);
fail = false;
await sync();
assert.equal(db.places.has("c"), true);

// A change made while a sync is running is not overwritten by the reply.
during = () => {
  during = null;
  save("places", { id: "d", savedAt: "2026-04-01" });
  drop("places", "b");
};
await sync();
assert.equal(ids("places"), "d,c");
await sync();
assert.equal([...db.places.keys()].sort().join(), "c,d");

// A trip marked completed is updated, not duplicated.
save("trips", { id: "trip-1", title: "Ooty", status: "completed", savedAt: "2026-01-01" });
await sync();
store = phone;
await sync();
assert.equal(list("trips").length, 1);
assert.equal(list("trips")[0]?.["status"], "completed");

// Signed out, or signed out half way: nothing local is lost.
signedIn = null;
await sync();
assert.equal(ids("trips"), "trip-1");
signedIn = U;
db.places.clear();
during = () => void (signedIn = null);
await sync();
assert.equal(ids("places"), "d,c");

// One place saved with two different ids counts once.
assert.equal(syncKey("places", { id: "uuid", slug: "Ooty" }), syncKey("places", { id: "ooty" }));
console.log("account-sync ok");
process.exit(0);
