// Run: npx tsx src/lib/ai/guest-plans.check.ts
import assert from "node:assert/strict";
import { countGuestPlan, guestTicket, isTicketValid, spendGuestTicket } from "./guest-plans.server";

delete process.env["SUPABASE_SECRET_KEY"];
delete process.env["UPSTASH_REDIS_REST_URL"];

const ticket = guestTicket("1.1.1.1");
assert.ok(isTicketValid(ticket, "1.1.1.1"));
assert.ok(!isTicketValid(ticket, "2.2.2.2"), "a ticket belongs to one address");
assert.ok(!isTicketValid(ticket, "1.1.1.1", Date.now() + 11 * 60_000), "a ticket expires");
assert.ok(!isTicketValid(ticket.replace(/^\d+/, "9999999999999"), "1.1.1.1"), "no forged expiry");
for (const bad of ["", "a.b.c", "9999999999999.x.é"]) assert.ok(!isTicketValid(bad, "1.1.1.1"));

const main = async () => {
  for (let i = 0; i < 3; i++) assert.ok(await countGuestPlan("3.3.3.3"));
  assert.ok(!(await countGuestPlan("3.3.3.3")), "the fourth plan of the day is refused");
  assert.ok(await countGuestPlan("4.4.4.4"));
  assert.ok(!(await spendGuestTicket(undefined, "1.1.1.1")));
  for (let i = 0; i < 12; i++) assert.ok(await spendGuestTicket(ticket, "1.1.1.1"));
  assert.ok(!(await spendGuestTicket(ticket, "1.1.1.1")), "a ticket cannot be used for ever");
  console.log("guest-plans: ok");
  process.exit(0);
};
main();
