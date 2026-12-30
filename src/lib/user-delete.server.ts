/** Removes everything the database holds about one account, then the account row itself. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { LOGIN_ENTITY } from "./login-log.server";

const OWNED: { table: string; column: string; emailColumn?: string }[] = [
  { table: "user_place_visits", column: "user_id" },
  { table: "user_district_visits", column: "user_id" },
  { table: "saved_places", column: "user_id" },
  { table: "saved_trips", column: "user_id" },
  { table: "user_reviews", column: "user_id" },
  { table: "user_queries", column: "user_id", emailColumn: "user_email" },
  { table: "place_suggestions", column: "user_id", emailColumn: "user_email" },
  { table: "community_posts", column: "author_id" },
  { table: "network_reports", column: "author_id" },
  { table: "client_trips", column: "created_by" },
  { table: "user_profiles", column: "user_id" },
  { table: "user_stats", column: "user_id" },
];

/** Throws on the first failure. The account row goes last, so trying again finishes the job. */
export async function deleteUserData(db: SupabaseClient, userId: string, email: string) {
  const { data, error } = await db.from("users").select("id").eq("email", email);
  if (error) throw new Error(`users: ${error.message}`);
  const ids = [...new Set([userId, ...data.map((row) => String(row.id))])];

  for (const { table, column, emailColumn } of OWNED) {
    const owned = await db.from(table).delete().in(column, ids);
    // PGRST205: the table's migration has not run yet, so it holds nothing.
    if (owned.error?.code === "PGRST205") continue;
    if (owned.error) throw new Error(`${table}: ${owned.error.message}`);
    if (emailColumn) {
      // Sent while signed out, with the same email address.
      const byEmail = await db.from(table).delete().is(column, null).eq(emailColumn, email);
      if (byEmail.error) throw new Error(`${table}: ${byEmail.error.message}`);
    }
  }

  // Sign-in notes. Staff actions in the same table stay.
  const logins = await db.from("audit_logs").delete().eq("entity_type", LOGIN_ENTITY).eq("entity_name", email);
  if (logins.error) throw new Error(`audit_logs: ${logins.error.message}`);

  const account = await db.from("users").delete().in("id", ids);
  if (account.error) throw new Error(`users: ${account.error.message}`);
}
