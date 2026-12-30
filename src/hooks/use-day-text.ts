import { format } from "date-fns";
import { ta } from "date-fns/locale/ta";
import { useLang } from "./use-lang";

/** Writes a date with a date-fns pattern, with Tamil day and month names in Tamil mode. */
export function useDayText() {
  const { lang } = useLang();
  return (date: Date, pattern: string) =>
    lang === "ta" ? format(date, pattern, { locale: ta }) : format(date, pattern);
}
