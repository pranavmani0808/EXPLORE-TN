/** Tamil Nadu pincodes, from India Post's open directory (scripts/build-tn-pincodes.mjs). */
import type { PlaceSuggestion } from "./tn-places";

/** pincode -> [main post office, district, lat, lng] */
type PincodeList = Record<string, [office: string, district: string, lat: number, lng: number]>;

/** "625001" and "625 001" give "625001"; anything else gives null. */
export function readPincode(typed: string): string | null {
  return /^\s*([1-9]\d{2})\s?(\d{3})\s*$/.test(typed) ? typed.replace(/\s/g, "") : null;
}

let pending: Promise<PincodeList> | undefined;

/** Fetched only when someone types a full pincode. */
function loadPincodes(): Promise<PincodeList> {
  pending ??= fetch("/data/tn-pincodes.json")
    .then((res) => {
      if (!res.ok) throw new Error(`Pincode list: ${res.status}`);
      return res.json() as Promise<PincodeList>;
    })
    .catch((err) => {
      pending = undefined; // try again next time
      throw err;
    });
  return pending;
}

/** The area a pincode covers, or null when it is not a Tamil Nadu pincode. */
export async function findPincode(typed: string): Promise<PlaceSuggestion | null> {
  const pin = readPincode(typed);
  const row = pin && (await loadPincodes())[pin];
  if (!row) return null;
  const [office, district, lat, lng] = row;
  return { id: `pin-${pin}`, name: `${office} ${pin}`, sublabel: `${district} district`, lat, lng };
}
