// Run: npx tsx src/lib/ai/guest-plans.check.ts
import assert from "node:assert/strict";
import { countGuestPlan, guestTicket, isTicketValid, spendGuestTicket } from "./guest-plans.server";

delete process.env["SUPABASE_SECRET_KEY"];
delete process.env["UPSTASH_REDIS_REST_URL"];

const ticket = guestTicket();
assert.ok(isTicketValid(ticket));
assert.ok(!isTicketValid(ticket, Date.now() + 11 * 60_000), "a ticket expires");
assert.ok(!isTicketValid(ticket.replace(/^\d+/, "9999999999999")), "no forged expiry");
for (const bad of ["", "a.b.c", "9999999999999.x.é"]) assert.ok(!isTicketValid(bad));

const main = async () => {
  for (let i = 0; i < 3; i++) assert.ok(await countGuestPlan("3.3.3.3"));
  assert.ok(!(await countGuestPlan("3.3.3.3")), "the fourth plan of the day is refused");
  assert.ok(await countGuestPlan("4.4.4.4"));
  assert.ok(!(await spendGuestTicket(undefined)));
  for (let i = 0; i < 12; i++) assert.ok(await spendGuestTicket(ticket));
  assert.ok(!(await spendGuestTicket(ticket)), "a ticket cannot be used for ever");
  console.log("guest-plans: ok");
  process.exit(0);
};
main();
