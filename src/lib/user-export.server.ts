/**
 * GET /api/v1/user/export: everything the database holds about the signed-in user.
 * Identity comes only from the verified Supabase session. Rows are matched on that user id,
 * and on the verified email for the account row (older rows have a different id).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { LOGIN_ENTITY } from "./login-log.server";

const PAGE = 1000;

interface OwnedTable {
  table: string;
  column: string;
  /** Rows saved without an account id but with the user's email. */
  emailColumn?: string;
  /** Staff ids, not the user's data. */
  drop?: string[];
}

export const OWNED_TABLES: OwnedTable[] = [
  { table: "user_profiles", column: "user_id" },
  { table: "user_stats", column: "user_id" },
  { table: "user_place_visits", column: "user_id" },
  { table: "user_district_visits", column: "user_id" },
  { table: "saved_places", column: "user_id" },
  { table: "saved_trips", column: "user_id" },
  { table: "user_reviews", column: "user_id" },
  { table: "user_queries", column: "user_id", emailColumn: "user_email", drop: ["resolved_by"] },
  { table: "place_suggestions", column: "user_id", emailColumn: "user_email", drop: ["reviewed_by"] },
  { table: "community_posts", column: "author_id", drop: ["reviewed_by"] },
  { table: "network_reports", column: "author_id" },
];

type Row = Record<string, unknown>;

async function readAll(query: () => any): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query().range(from, from + PAGE - 1);
    // A partial export would look complete, so any failure fails the whole request.
    // PGRST205: the table does not exist yet (its migration has not run), so it holds nothing.
    if (error?.code === "PGRST205") return rows;
    if (error) throw new Error(error.message);
    rows.push(...(data as Row[]));
    if (data.length < PAGE) return rows;
  }
}

const ORDER_COLUMN: Record<string, string> = {
  network_reports: "reported_at",
  saved_places: "place_key",
};

export async function buildUserExport(db: SupabaseClient, userId: string, email: string) {
  const byId = await readAll(() => db.from("users").select("*").eq("id", userId).order("id"));
  const byEmail = await readAll(() => db.from("users").select("*").eq("email", email).order("id"));
  const account = [...new Map([...byId, ...byEmail].map((r) => [r["id"], r])).values()];
  const ids = [...new Set([userId, ...account.map((r) => String(r["id"]))])];

  const tables: Record<string, Row[]> = { users: account };
  for (const { table, column, emailColumn, drop = [] } of OWNED_TABLES) {
    const order = ORDER_COLUMN[table] ?? "id";
    const rows = await readAll(() => db.from(table).select("*").in(column, ids).order(order));
    if (emailColumn) {
      // Only rows nobody else owns: another signed-in user could have typed this email.
      rows.push(
        ...(await readAll(() =>
          db.from(table).select("*").is(column, null).eq(emailColumn, email).order(order),
        )),
      );
    }
    tables[table] = rows.map((row) => {
      const copy = { ...row };
      for (const key of drop) delete copy[key];
      return copy;
    });
  }
  tables["logins"] = await readAll(() =>
    db
      .from("audit_logs")
      .select("action, entity_name, created_at")
      .eq("entity_type", LOGIN_ENTITY)
      .eq("entity_name", email)
      .order("created_at"),
  );
  return { exportedAt: new Date().toISOString(), userId, email, tables };
}
