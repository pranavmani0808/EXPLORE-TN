import { getSupabaseAccessToken } from "./supabase-client";

/** What this browser keeps for one user. Other people's keys on a shared device are left out. */
export function browserData(userId: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.endsWith(`_${userId}`)) continue;
    const raw = localStorage.getItem(key) ?? "";
    try {
      out[key.slice(0, -(userId.length + 1))] = JSON.parse(raw);
    } catch {
      out[key.slice(0, -(userId.length + 1))] = raw;
    }
  }
  return out;
}

/** Download the account records and this browser's saved items as one JSON file. */
export async function downloadMyData(userId: string): Promise<void> {
  const token = await getSupabaseAccessToken();
  const res = await fetch("/api/v1/user/export", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: "include",
  });
  if (!res.ok) throw new Error(`export failed (${res.status})`);
  const account = await res.json();
  const file = new Blob([JSON.stringify({ ...account, thisDevice: browserData(userId) }, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `exploretn-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
