import { useSyncExternalStore } from "react";

export type Lang = "en" | "ta";

const KEY = "etn-lang";
const CHANGED = "etn-lang-changed";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

let current: Lang | undefined;

function read(): Lang {
  try {
    return localStorage.getItem(KEY) === "ta" ? "ta" : "en";
  } catch {
    return current ?? "en"; // storage blocked: keep the choice for this visit
  }
}

/** The menu language, shared by the nav, the bottom bar and the home page hero. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as Lang);
  const toggleLang = () => {
    current = lang === "en" ? "ta" : "en";
    try {
      localStorage.setItem(KEY, current);
    } catch {
      // Private browsing: `current` still holds it.
    }
    window.dispatchEvent(new Event(CHANGED));
  };
  return { lang, toggleLang };
}
