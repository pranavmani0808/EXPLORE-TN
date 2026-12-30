/** Notes each sign-in on the main site in audit_logs, for the Logins tab of the staff portal. */
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export const LOGIN_ENTITY = "login"; // must match the staff portal's api/staff.ts

export interface Login {
  userId: string;
  email: string;
  signedInAt: string;
  role: string;
  /** No account row existed before this sign-in. */
  firstLogin: boolean;
  /** The account is suspended, so the site refused it. */
  refused: boolean;
}

/** Same user and sign-in time give the same id, so page reloads and other tabs add nothing. */
export function loginRowId(userId: string, signedInAt: string): string {
  const h = createHash("sha256").update(`${userId}|${signedInAt}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

export async function recordLogin(db: SupabaseClient, login: Login): Promise<void> {
  const { error } = await db.from("audit_logs").upsert(
    {
      id: loginRowId(login.userId, login.signedInAt),
      actor_id: login.userId,
      performed_by: login.email,
      role: login.role,
      action: login.refused ? "USER_LOGIN_REFUSED" : "USER_LOGIN",
      entity_type: LOGIN_ENTITY,
      entity_id: login.userId,
      entity_name: login.email,
      details: JSON.stringify({ first_login: login.firstLogin }),
      created_at: login.signedInAt,
    },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) throw new Error(`login log: ${error.message}`);
}
