/** The place in a plan title, for "Here is your <place> trip map": "OOTY 3 Days trip" and "3 days in Ooty" give Ooty. */
export function tripPlace(title: string): string {
  const place = title
    .replace(/\b\d+\s*-?\s*(days?|nights?)\b/gi, " ")
    .replace(/\b(trip|tour|plan|itinerary)\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s,&/-]*((in|to|at|and|for)\s+)*|[\s,&/-]+$/gi, "");
  return place || title;
}
