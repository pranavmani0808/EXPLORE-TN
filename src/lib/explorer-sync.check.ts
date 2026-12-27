import assert from "node:assert/strict";
import { mergePlaceVisits, mergeSavedPlaces, normalizeDistrictKey, normalizeSavedSlug } from "./explorer-sync";

// 1. Saved places pre-sync merge preserves legacy local + guest saves, deduplicating by slug.
{
  const { merged, toUpload } = mergeSavedPlaces({
    local: [
      { id: "ooty-lake", slug: "ooty-lake", name: "Ooty Lake", category: "nature", district: "nilgiris", savedAt: "2026-12-20T00:00:00Z" },
    ],
    guest: [
      { id: "kodaikanal-lake", slug: "kodaikanal-lake", name: "Kodaikanal Lake", category: "nature", district: "dindigul", savedAt: "2026-12-22T00:00:00Z" },
    ],
    remote: [
      { id: "ooty-lake", slug: "ooty-lake", name: "Ooty Lake", category: "nature", district: "nilgiris", savedAt: "2026-12-20T00:00:00Z" },
      { id: "shore-temple", slug: "shore-temple", name: "Shore Temple", category: "temple", district: "chengalpattu", savedAt: "2026-12-25T00:00:00Z" },
    ],
    hasSyncedBefore: false,
  });
  assert.equal(merged.length, 3);
  assert.deepEqual(toUpload.map((p) => p.slug), ["kodaikanal-lake"]);
  assert.equal(merged[0]!.slug, "shore-temple");
}

// 2. Previously synced accounts respect remote deletes (local stale copy does not resurrect),
//    and pending offline deletes suppress stale remote rows.
{
  const { merged, toUpload } = mergeSavedPlaces({
    local: [
      { id: "deleted-elsewhere", slug: "deleted-elsewhere", name: "Old", category: "temple", district: "madurai", savedAt: "2026-12-20T00:00:00Z" },
    ],
    guest: [],
    remote: [
      { id: "kept-item", slug: "kept-item", name: "Kept", category: "temple", district: "madurai", savedAt: "2026-12-21T00:00:00Z" },
      { id: "offline-del", slug: "offline-del", name: "OfflineDel", category: "beach", district: "chennai", savedAt: "2026-12-21T00:00:00Z" },
    ],
    hasSyncedBefore: true,
    pendingDeletes: new Set(["offline-del"]),
  });
  assert.deepEqual(merged.map((p) => p.slug), ["kept-item"]);
  assert.equal(toUpload.length, 0);
}

// 3. Place visits merge keeps remote rows + unuploaded local rows + legacy remote districts.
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

assert.equal(normalizeSavedSlug("Shore Temple "), "shore-temple");
assert.equal(normalizeDistrictKey(" Ramanathapuram "), "ramanathapuram");
console.log("explorer-sync.check.ts passed all assertions");
