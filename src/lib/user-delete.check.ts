// Self-check with a fake database.
// npx esbuild src/lib/user-delete.check.ts --bundle --platform=node --format=esm | node --input-type=module
import assert from "node:assert";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteUserData } from "./user-delete.server";

type Row = Record<string, unknown>;
function fakeDb(tables: Record<string, Row[]>, broken?: string) {
  const from = (table: string) => {
    let remove = false;
    const tests: ((r: Row) => boolean)[] = [];
    const query = {
      select: () => query,
      delete: () => ((remove = true), query),
      eq: (c: string, v: unknown) => (tests.push((r) => r[c] === v), query),
      in: (c: string, v: unknown[]) => (tests.push((r) => v.includes(r[c])), query),
      is: (c: string, v: unknown) => (tests.push((r) => (r[c] ?? null) === v), query),
      then: (done: (r: unknown) => void) => {
        if (remove && table === broken) return done({ data: null, error: { message: "down" } });
        const rows = tables[table] ?? [];
        const hit = rows.filter((r) => tests.every((t) => t(r)));
        if (remove) tables[table] = rows.filter((r) => !hit.includes(r));
        done({ data: hit, error: null });
      },
    };
    return query;
  };
  return { from } as unknown as SupabaseClient;
}

const seed = () => ({
  users: [
    { id: "user_a", email: "a@x.in" },
    { id: "user_b", email: "b@x.in" },
  ],
  saved_places: [{ user_id: "user_a" }, { user_id: "user_b" }],
  audit_logs: [
    { entity_type: "login", entity_name: "a@x.in" },
    { entity_type: "login", entity_name: "b@x.in" },
    { entity_type: "user", entity_name: "a@x.in" },
  ],
  user_queries: [
    { user_id: "user_a", user_email: "a@x.in" },
    { user_id: null, user_email: "a@x.in" },
    { user_id: "user_b", user_email: "a@x.in" },
  ],
});

// Everything of A goes, including the account row. B keeps theirs, even with A's email typed in.
const t = seed();
await deleteUserData(fakeDb(t), "user_a", "a@x.in");
assert.deepEqual(t.users, [{ id: "user_b", email: "b@x.in" }]);
assert.deepEqual(t.saved_places, [{ user_id: "user_b" }]);
assert.deepEqual(t.user_queries, [{ user_id: "user_b", user_email: "a@x.in" }]);

assert.deepEqual(t.audit_logs, [
  { entity_type: "login", entity_name: "b@x.in" },
  { entity_type: "user", entity_name: "a@x.in" },
]);

// An older row with another id is found by email.
const old = { users: [{ id: "old-id", email: "a@x.in" }], user_stats: [{ user_id: "old-id" }] };
await deleteUserData(fakeDb(old), "user_a", "a@x.in");
assert.deepEqual(old, { ...old, users: [], user_stats: [] });

// A failure is reported and leaves the account, so the user can try again.
const half = seed();
await assert.rejects(deleteUserData(fakeDb(half, "user_queries"), "user_a", "a@x.in"), /down/);
assert.equal(half.users.length, 2);
await deleteUserData(fakeDb(half), "user_a", "a@x.in");
assert.equal(half.users.length, 1);
console.log("user-delete ok");
