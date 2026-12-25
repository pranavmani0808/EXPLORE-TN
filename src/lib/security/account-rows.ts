/** Rules for matching a signed-in Clerk account to its rows in public.users. */

export interface AccountRow {
  id: string;
  email: string | null;
  role: string | null;
  status: string | null;
  suspended_until?: string | null;
}

/** A timed suspension ends by itself; one with no end date lasts until staff lift it. */
export function isBlocked(row: Pick<AccountRow, "status" | "suspended_until">, now = Date.now()): boolean {
  if (row.status === "blocked") return true;
  if (row.status !== "suspended") return false;
  return !row.suspended_until || new Date(row.suspended_until).getTime() > now;
}
