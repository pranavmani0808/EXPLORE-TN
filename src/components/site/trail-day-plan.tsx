import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bus, Car, Share2, Square, TrainFront, Volume2 } from "lucide-react";
import { toast } from "sonner";
import type { TrailViewStop } from "@/components/site/trail-view";
import { Button } from "@/components/ui/button";
import { useLang, useT } from "@/hooks/use-lang";
import { clockText, hasHours, indiaNow } from "@/lib/open-hours";
import { CHENNAI } from "@/lib/road-route";
import { trailLeg } from "@/lib/trail-legs";
import { byBusOrTrain, scheduleTrail } from "@/lib/trail-schedule";
import { formatDuration } from "@/lib/trip-store";

const LEAVE_TIMES = [5, 6, 7, 8].map((h) => h * 60);
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const CHOICE =
  "min-h-11 rounded-full border border-sky-200 bg-white px-4 text-sm font-semibold text-sky-800 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 aria-pressed:border-sky-800 aria-pressed:bg-sky-800 aria-pressed:text-white";

const transitUrl = (from: TrailViewStop | undefined, to: TrailViewStop) =>
  `https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=${to.latitude},${to.longitude}${
    from ? `&origin=${from.latitude},${from.longitude}` : ""
  }`;

/** Fits every temple of a trail into days, so that each is reached while its doors are open. */
export function TrailDayPlan({ slug, stops }: { slug: string; stops: TrailViewStop[] }) {
  const t = useT();
  const { lang } = useLang();
  const [fromChennai, setFromChennai] = useState(true);
  const [byCar, setByCar] = useState(true);
  const [leaveAt, setLeaveAt] = useState(5 * 60);
  const [weekday, setWeekday] = useState(6);
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);

  useEffect(() => {
    setWeekday((indiaNow().day + 1) % 7);
    setCanSpeak("speechSynthesis" in window);
    return () => window.speechSynthesis?.cancel();
  }, []);

  const home = { lat: CHENNAI[0], lng: CHENNAI[1] };
  const points = stops.map((s) => ({ slug: s.slug, lat: s.latitude, lng: s.longitude }));
  const legs = useQuery({
    queryKey: ["trail-legs", slug, points],
    queryFn: () => Promise.all([home, ...points].map((p, i) => trailLeg(p, points[i] ?? home))),
    staleTime: Infinity,
  });

  const nameOf = (s: TrailViewStop) => (lang === "ta" && s.nameTa) || t(s.name);
  const travel = (minutes: number) => (byCar ? minutes : byBusOrTrain(minutes));
  const known = legs.data?.every((l) => !!l) ? legs.data.map((l) => l!) : undefined;
  const days =
    known &&
    scheduleTrail(
      stops.map((s) => s.hours ?? []),
      known.slice(0, -1).map((l, i) => (i || fromChennai ? travel(l.minutes) : 0)),
      { leaveAt, weekday, home: fromChennai ? travel(known.at(-1)!.minutes) : undefined },
    );
  const unknownHours = stops.filter((s) => !hasHours(s.hours ?? []));

  const dayName = (d: number, w: number) => `${t("Day {n}", { n: d + 1 })}, ${t(WEEKDAYS[w]!)}`;
  const asText = () =>
    (days ?? [])
      .map((day, d) =>
        [
          dayName(d, day.weekday),
          ...(day.stops.length
            ? day.stops.map((v) => `${t(clockText(v.enter))}: ${nameOf(stops[v.stop]!)}`)
            : [t("Travel day")]),
          ...(day.homeAt !== undefined
            ? [`${t(clockText(day.homeAt))}: ${t("Back in Chennai")}`]
            : []),
        ].join("\n"),
      )
      .join("\n\n");

  const share = async () => {
    const text = `${asText()}\n\n${window.location.origin}/trails/${slug}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast.success(t("Plan copied"));
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") toast.error(t("The plan could not be shared."));
    }
  };

  const speak = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking) return setSpeaking(false);
    const say = new SpeechSynthesisUtterance(asText());
    say.lang = lang === "ta" ? "ta-IN" : "en-IN";
    const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").startsWith(lang));
    if (lang === "ta" && synth.getVoices().length && !voice) {
      toast.error(t("This phone has no Tamil voice. You can add one in its language settings."));
      return;
    }
    if (voice) say.voice = voice;
    say.onend = say.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(say);
  };

  return (
    <section aria-labelledby="trail-days">
      <h2 id="trail-days" className="font-display text-2xl font-bold">
        {t("Your temple days")}
      </h2>
      <p className="mt-1 max-w-2xl text-slate-700">
        {t(
          "Every temple is placed at a time when its doors are open, with an hour inside. Temples close in the middle of the day, so the plan waits for the evening opening.",
        )}
      </p>

      <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div role="group" aria-label={t("Start")} className="flex flex-wrap gap-2">
          <button
            type="button"
            className={CHOICE}
            aria-pressed={fromChennai}
            onClick={() => setFromChennai(true)}
          >
            {t("From Chennai and back")}
          </button>
          <button
            type="button"
            className={CHOICE}
            aria-pressed={!fromChennai}
            onClick={() => setFromChennai(false)}
          >
            {t("I am already there")}
          </button>
        </div>
        <div role="group" aria-label={t("Travel by")} className="flex flex-wrap gap-2">
          <button
            type="button"
            className={CHOICE}
            aria-pressed={byCar}
            onClick={() => setByCar(true)}
          >
            <Car className="mr-1.5 inline size-4" aria-hidden />
            {t("Car")}
          </button>
          <button
            type="button"
            className={CHOICE}
            aria-pressed={!byCar}
            onClick={() => setByCar(false)}
          >
            <Bus className="mr-1.5 inline size-4" aria-hidden />
            {t("Bus or train")}
          </button>
        </div>
        <label className="text-sm font-semibold text-slate-700">
          {t("First day")}
          <select
            value={weekday}
            onChange={(e) => setWeekday(Number(e.target.value))}
            className="ml-2 h-11 rounded-xl border border-slate-300 bg-white px-3 text-base"
          >
            {WEEKDAYS.map((w, i) => (
              <option key={w} value={i}>
                {t(w)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          {t("Leave at")}
          <select
            value={leaveAt}
            onChange={(e) => setLeaveAt(Number(e.target.value))}
            className="ml-2 h-11 rounded-xl border border-slate-300 bg-white px-3 text-base"
          >
            {LEAVE_TIMES.map((m) => (
              <option key={m} value={m}>
                {t(clockText(m))}
              </option>
            ))}
          </select>
        </label>
      </div>

      {legs.isPending ? (
        <p className="mt-6 text-slate-600">{t("Loading...")}</p>
      ) : !days ? (
        <p role="alert" className="mt-6 text-slate-700">
          {t("The road times could not be loaded, so the days cannot be worked out right now.")}
        </p>
      ) : (
        <>
          <ol className="mt-6 grid gap-5 lg:grid-cols-2" aria-live="polite">
            {days.map((day, d) => (
              <li key={d} className="rounded-3xl border border-slate-200 bg-white p-5">
                <h3 className="text-lg font-bold">{dayName(d, day.weekday)}</h3>
                {!day.stops.length && day.homeAt === undefined && (
                  <p className="mt-2 text-slate-700">{t("Travel day")}</p>
                )}
                <ol className="mt-3 space-y-4">
                  {day.stops.map((v) => {
                    const s = stops[v.stop]!;
                    const before = v.stop ? stops[v.stop - 1] : undefined;
                    const wait = v.enter - v.arrive;
                    return (
                      <li key={v.stop} className="border-l-2 border-sky-200 pl-4">
                        <p className="text-sm font-semibold text-sky-800">
                          {t(clockText(v.enter))} – {t(clockText(v.leave))}
                        </p>
                        <p className="font-bold">{nameOf(s)}</p>
                        <p className="text-sm text-slate-600">
                          {[
                            v.travelMinutes > 0 &&
                              t(byCar ? "{time} by car" : "about {time} on the way", {
                                time: t(formatDuration(v.travelMinutes)),
                              }),
                            wait >= 20 &&
                              t("arrive {time} and wait for the doors", {
                                time: clockText(v.arrive),
                              }),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {!byCar && (
                          <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                            <a
                              href={transitUrl(before, s)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-11 items-center font-semibold text-sky-800 hover:underline"
                            >
                              {t("Bus and train times")}
                            </a>
                            {s.station && (
                              <span className="inline-flex min-h-11 items-center gap-1.5 text-slate-700">
                                <TrainFront className="size-4" aria-hidden />
                                {t("{station} station, {km} km", {
                                  station: (lang === "ta" && s.station.nameTa) || s.station.name,
                                  km: Math.max(1, Math.round(s.station.km)),
                                })}
                              </span>
                            )}
                          </p>
                        )}
                      </li>
                    );
                  })}
                  {day.homeAt !== undefined && (
                    <li className="border-l-2 border-slate-200 pl-4">
                      <p className="text-sm font-semibold text-sky-800">{t(clockText(day.homeAt))}</p>
                      <p className="font-bold">{t("Back in Chennai")}</p>
                    </li>
                  )}
                </ol>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full px-5"
              onClick={share}
            >
              <Share2 className="size-4" aria-hidden /> {t("Share this plan")}
            </Button>
            {canSpeak && (
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-full px-5"
                onClick={speak}
              >
                {speaking ? (
                  <Square className="size-4" aria-hidden />
                ) : (
                  <Volume2 className="size-4" aria-hidden />
                )}
                {speaking ? t("Stop") : t("Read it aloud")}
              </Button>
            )}
          </div>
          <p className="mt-4 max-w-3xl text-sm text-slate-600">
            {t(
              "Hours are the published ones and change on festival days, so check with the temple before a long trip.",
            )}{" "}
            {!byCar &&
              t(
                "Bus and train times here are a rough allowance, not a timetable: the drive plus a third, and half an hour of waiting for each ride.",
              )}{" "}
            {unknownHours.length > 0 &&
              t("We found no published hours for {names}, so it is placed in daylight.", {
                names: unknownHours.map(nameOf).join(", "),
              })}
          </p>
        </>
      )}
    </section>
  );
}
