// Self-check: bundle with esbuild (define import.meta.env), then run with node.
import assert from "node:assert";
import { dayPlans, driveTime, hubPlaces } from "./hub-places";
import { SUPPORTED_ORIGINS } from "./data/travel-origins";
import type { DistrictSpot } from "./data/districts";

const row = (name: string, latitude: number, longitude: number, over = {}) =>
  ({
    id: name,
    name,
    description: "",
    address: "Madurai, Tamil Nadu",
    category: "temples",
    dbCategory: "temple",
    district: "madurai",
    image: "https://upload.wikimedia.org/x.jpg",
    latitude,
    longitude,
    ...over,
  }) as DistrictSpot;

const madurai = SUPPORTED_ORIGINS["madurai"]!;
const places = hubPlaces(madurai, [
  row("Madurai City", 9.9252, 78.1198),
  row("Rough Pin Temple", 10, 78),
  row("Konar Mess Kari Dosa Shop", 9.9145, 78.1123, { dbCategory: "market" }),
  row("Test Temple", 9.93, 78.12, { image: "https://images.unsplash.com/x" }),
  row("Keeladi site", 9.863, 78.182, { district: "around", address: "Sivagangai, Tamil Nadu" }),
]);
const find = (n: string) => places.filter((p) => p.name.includes(n));

assert.equal(find("Madurai City").length, 0, "a town is not a place to visit");
assert.equal(find("Rough Pin").length, 0, "whole-degree pins are guesses");
assert.equal(find("Konar Mess").length, 1, "one place under two names is listed once");
assert.equal(find("Test Temple")[0]?.photo, undefined, "stock pictures are not shown");
assert.equal(find("Meenakshi")[0]?.inCity, true);
assert.equal(find("Keeladi")[0]?.inCity, false, "next district is around, not in");
assert.equal(find("Palani")[0]?.inCity ?? false, false);

const plans = dayPlans(madurai, places, undefined);
assert.ok(plans.length >= 2);
assert.ok(plans.every((p) => p.stops.length >= 2 && p.driveMinutes <= 360));
assert.equal(driveTime(125), "2 hr 5 min");
console.log("ok");
