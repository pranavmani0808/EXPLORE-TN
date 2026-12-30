import assert from "node:assert";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loginRowId, recordLogin } from "./login-log.server";

const rows = new Map<string, Record<string, unknown>>();
const db = {
  from: () => ({
    upsert: async (row: Record<string, unknown>) => {
      if (!rows.has(String(row["id"]))) rows.set(String(row["id"]), row);
      return { error: null };
    },
  }),
} as unknown as SupabaseClient;
const login = {
  userId: "u1",
  email: "a@x.in",
  signedInAt: "2026-12-30T11:00:30Z",
  role: "explorer",
  firstLogin: true,
  refused: false,
};

assert.match(loginRowId("u1", "t"), /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
await recordLogin(db, login);
await recordLogin(db, { ...login, firstLogin: false }); // a page reload in the same session
assert.equal(rows.size, 1);
assert.equal([...rows.values()][0]?.["details"], '{"first_login":true}');
await recordLogin(db, { ...login, signedInAt: "2026-12-31T09:00:00Z", refused: true });
assert.deepEqual([...rows.values()].map((r) => r["action"]), ["USER_LOGIN", "USER_LOGIN_REFUSED"]);
console.log("login-log ok");
