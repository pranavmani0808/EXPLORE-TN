/**
 * Escape text for use inside an HTML string (Leaflet popups, tooltips and
 * divIcon html all parse their string as HTML). Place names, event titles and
 * other data come from people and outside sources, so they must be escaped
 * before they go into one of those strings.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
