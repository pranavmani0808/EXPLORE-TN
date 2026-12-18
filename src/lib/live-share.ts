// Share your live location from /drive with family: they open /follow/<id> and see the car move.
// The database side is in supabase/migrations/20261217_live_location_shares.sql; the browser only
// talks to its four functions. The write token stays in this tab (sessionStorage) so a reload keeps
// sharing, and only the driver's tab can move the car.

import { supabase } from "@/lib/supabase-client";

export type LiveShare = { id: string; token: string };

export type LiveShareView = {
  traveller_name: string | null;
  destination: string | null;
  dest_lat: number | null;
  dest_lng: number | null;
  mode: string | null;
  lat: number | null;
  lng: number | null;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
  remaining_m: number | null;
  eta_at: string | null;
  updated_at: string | null;
  expires_at: string;
  ended_at: string | null;
};

const KEY = "etn_live_share";

export function followUrl(id: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/follow/${id}`;
}

export function getActiveShare(): LiveShare | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as LiveShare) : null;
    return v?.id && v?.token ? v : null;
  } catch {
    return null;
  }
}

function setActiveShare(s: LiveShare | null) {
  try {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
}

export async function startLiveShare(opts: {
  name?: string;
  destination: string;
  destLat: number;
  destLng: number;
  mode: string;
}): Promise<LiveShare> {
  const { data, error } = await supabase.rpc("live_share_start", {
    p_name: opts.name ?? "",
    p_destination: opts.destination,
    p_dest_lat: opts.destLat,
    p_dest_lng: opts.destLng,
    p_mode: opts.mode,
  });
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row?.share_id) {
    throw new Error("Live sharing isn't available right now. Please try again later.");
  }
  const share = { id: String(row.share_id), token: String(row.write_token) };
  setActiveShare(share);
  return share;
}

export async function pushLiveShare(
  share: LiveShare,
  p: {
    lat: number;
    lng: number;
    heading: number | null;
    speed: number | null;
    accuracy: number;
    remainingM: number | null;
    etaAt: Date | null;
  },
): Promise<"ok" | "ended" | "error"> {
  const { data, error } = await supabase.rpc("live_share_update", {
    p_id: share.id,
    p_token: share.token,
    p_lat: p.lat,
    p_lng: p.lng,
    p_heading: p.heading,
    p_speed: p.speed,
    p_accuracy: p.accuracy,
    p_remaining_m: p.remainingM == null ? null : Math.round(p.remainingM),
    p_eta_at: p.etaAt ? p.etaAt.toISOString() : null,
  });
  if (error) return "error";
  return data === true ? "ok" : "ended";
}

export async function stopLiveShare(share: LiveShare): Promise<void> {
  setActiveShare(null);
  await supabase.rpc("live_share_stop", { p_id: share.id, p_token: share.token });
}

export async function getLiveShare(id: string): Promise<LiveShareView | null> {
  const { data, error } = await supabase.rpc("live_share_get", { p_id: id });
  if (error) throw new Error("Could not load this live location.");
  const row = Array.isArray(data) ? data[0] : data;
  return (row as LiveShareView) ?? null;
}
