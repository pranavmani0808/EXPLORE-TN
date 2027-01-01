import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/hooks/use-lang";

type Recognition = {
  lang: string;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

const recogniser = () => {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
};

/** Turns speech into text in the site's language, with the browser's own recogniser where it has one. */
export function useSpeechInput(lang: Lang, onText: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = useRef<Recognition | null>(null);

  useEffect(() => {
    setSupported(!!recogniser());
    return () => active.current?.abort();
  }, []);

  const toggle = () => {
    if (active.current) return active.current.stop();
    const Recogniser = recogniser();
    if (!Recogniser) return;
    const r = new Recogniser();
    r.lang = lang === "ta" ? "ta-IN" : "en-IN";
    r.interimResults = true;
    r.onresult = (e) =>
      onText(
        Array.from(e.results)
          .map((x) => x[0]!.transcript)
          .join(" ")
          .slice(0, 200),
      );
    r.onerror = (e) => setFailed(e.error !== "aborted");
    r.onend = () => {
      active.current = null;
      setListening(false);
    };
    setFailed(false);
    try {
      r.start();
      active.current = r;
      setListening(true);
    } catch {
      setFailed(true);
    }
  };
  return { supported, listening, failed, toggle };
}
