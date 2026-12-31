import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { checkRateLimit } from "../security/rate-limiter";
import { getSupabaseAdminClient } from "../security/server-auth";
import { GUEST_PLANS_PER_DAY } from "./trip-planner-ai.shared";

const DAY_MS = 24 * 60 * 60 * 1000;
const TICKET_MS = 10 * 60 * 1000;
/** One plan is one call per town, each tried at most twice, with a little to spare. */
const CALLS_PER_TICKET = 12;

const fallbackSecret = randomBytes(32).toString("hex");
const sign = (text: string) =>
  createHmac(
    "sha256",
    process.env["EXPLORETN_SECURITY_SECRET"] ||
      process.env["SUPABASE_SECRET_KEY"] ||
      fallbackSecret,
  )
    .update(`guest-plan:${text}`)
    .digest("hex");

/** Counts one plan for this address today. False when the free plans are used up. */
export async function countGuestPlan(ip: string): Promise<boolean> {
  // Only a keyed hash is kept, never the address itself.
  const who = sign(`ip:${ip}`);
  if (!process.env["UPSTASH_REDIS_REST_URL"]) {
    try {
      const { data, error } = await getSupabaseAdminClient().rpc("count_guest_plan", {
        p_visitor: who,
      });
      if (!error && typeof data === "number") return data <= GUEST_PLANS_PER_DAY;
    } catch {
      // No server key in this environment: count in memory below.
    }
  }
  // shortcut: in memory this counts per server instance; exact once the guest_plan_usage migration is applied.
  const { allowed } = await checkRateLimit(`guest-plans:${who}`, {
    limit: GUEST_PLANS_PER_DAY,
    windowMs: DAY_MS,
  });
  return allowed;
}

/**
 * Lets the browser ask for the days of a plan that was already counted. Not tied to the address: phones
 * often change address between two requests, and the ticket is short-lived and good for a few calls only.
 */
export function guestTicket(now = Date.now()): string {
  const body = `${now + TICKET_MS}.${randomBytes(8).toString("hex")}`;
  return `${body}.${sign(body)}`;
}

export function isTicketValid(ticket: string, now = Date.now()): boolean {
  const [until, id, signature] = ticket.split(".");
  if (!until || !id || !signature || !(Number(until) > now)) return false;
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(`${until}.${id}`));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function spendGuestTicket(ticket: string | undefined): Promise<boolean> {
  if (!ticket || !isTicketValid(ticket)) return false;
  const { allowed } = await checkRateLimit(`guest-ticket:${ticket}`, {
    limit: CALLS_PER_TICKET,
    windowMs: TICKET_MS,
  });
  return allowed;
}
