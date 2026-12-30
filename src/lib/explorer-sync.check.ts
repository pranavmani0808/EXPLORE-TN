import assert from "node:assert/strict";
import { mergePlaceVisits, normalizeDistrictKey } from "./explorer-sync";

// Place visits merge keeps remote rows + unuploaded local rows + legacy remote districts.
{
  const { merged, toUpload, districts } = mergePlaceVisits({
    userId: "u1",
    local: [
      { id: "v1", userId: "u1", placeSlug: "marina-beach", placeName: "Marina Beach", district: "Chennai", visitedAt: "2026-12-25T10:00:00Z", verificationMethod: "Manual Explorer Log" },
      { id: "v_other", userId: "u2", placeSlug: "other-place", placeName: "Other", district: "salem", visitedAt: "2026-12-25T10:00:00Z", verificationMethod: "Manual Explorer Log" },
    ],
    remote: [
      { id: "r1", userId: "u1", placeSlug: "brihadeeswarar-temple", placeName: "Big Temple", district: "thanjavur", visitedAt: "2026-12-26T10:00:00Z", verificationMethod: "GPS Check-in" },
    ],
    remoteDistricts: ["madurai", "thanjavur"],
  });
  assert.equal(merged.length, 2);
  assert.deepEqual(toUpload.map((v) => v.placeSlug), ["marina-beach"]);
  assert.deepEqual(districts, ["chennai", "madurai", "thanjavur"]);
}

assert.equal(normalizeDistrictKey(" Ramanathapuram "), "ramanathapuram");
console.log("explorer-sync.check.ts passed all assertions");
