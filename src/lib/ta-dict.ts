/** All Tamil UI text. Loaded by the server, and by a browser only when the reader uses Tamil. */
export let TA: Record<string, string> = {};

let pattern: (text: string, dict: Record<string, string>) => string | undefined = () => undefined;
const seen = new Map<string, string | undefined>();

/** Tamil for an English text or name, or undefined when we have none. */
export function taText(text: string): string | undefined {
  if (TA[text] || !/[A-Za-z]/.test(text)) return TA[text];
  if (!seen.has(text)) seen.set(text, pattern(text, TA));
  return seen.get(text);
}

/** The English names for a Tamil one typed by the reader, shortest first. */
export const englishNames = (text: string) =>
  /[\u0B80-\u0BFF]/.test(text)
    ? Object.keys(TA)
        .filter((en) => TA[en] === text)
        .sort((a, b) => a.length - b.length)
    : [];

let loading: Promise<void> | undefined;

export const loadTamil = () =>
  (loading ??= Promise.all([
    import("./i18n-ta"),
    import("./data/ta/strings.json"),
    import("./data/ta/names.json"),
    import("./ta-patterns"),
  ]).then(
    ([ui, strings, names, patterns]) => {
      pattern = patterns.patternTa;
      seen.clear();
      TA = { ...names.default, ...strings.default, ...ui.TA };
    },
    (error) => {
      loading = undefined; // offline: the next tap tries again
      throw error;
    },
  ));
