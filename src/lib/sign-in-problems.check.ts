// Run: npx tsx src/lib/sign-in-problems.check.ts
import assert from "node:assert/strict";
import { signInProblem } from "./sign-in-problems";

assert.equal(signInProblem(undefined), null);
assert.match(signInProblem("pkce_code_verifier_not_found")!, /your email is now confirmed/);
for (const text of ["Call this number", "toString", "__proto__", 5, ["a"]])
  assert.match(signInProblem(text)!, /^This sign-in link did not work/);
console.log("sign-in-problems: ok");
