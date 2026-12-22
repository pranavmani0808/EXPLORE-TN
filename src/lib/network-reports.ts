// What visitors say about each SIM in a town. Database side:
// supabase/migrations/20261223_network_reports.sql.
import { supabase } from "@/lib/supabase-client";

export const SIGNALS = [
  ["good", "Good"],
  ["weak", "Weak"],
  ["none", "No signal"],
] as const;
export type SignalLevel = (typeof SIGNALS)[number][0];

export type NetworkSummary = Record<SignalLevel, number> & { operator: string; latest: string };

/** "The Nilgiris" to "the-nilgiris"; empty when the name has no Latin letters. */
export const townKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
    .replace(/-$/, "");

/** Report counts from the last six months. Throws when they cannot be loaded. */
export async function fetchNetworkSummary(town: string): Promise<NetworkSummary[]> {
  const { data, error } = await supabase.rpc("network_summary", { p_town: town });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Saves one report. Throws an error whose message can be shown to the visitor. */
export async function sendNetworkReport(town: string, operator: string, signal: SignalLevel) {
  const { error } = await supabase.rpc("report_network", {
    p_town: town,
    p_operator: operator,
    p_signal: signal,
  });
  if (!error) return;
  if (error.message.includes("sign_in_first"))
    throw new Error("Please sign in again, then send it.");
  if (error.message.includes("too_many"))
    throw new Error("You have sent a lot in the last hour. Please try again later.");
  throw new Error("It was not saved. Please try again in a few minutes.");
}
