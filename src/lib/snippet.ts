/** Cuts a text at a whole word, for a search result or a card. */
export function snippet(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/[\s,;:.–—-]+\S*$/, "")}…`;
}
