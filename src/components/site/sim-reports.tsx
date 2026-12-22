import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { FOCUS } from "@/components/site/guide-parts";
import { useT } from "@/hooks/use-lang";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { postDate } from "@/lib/community";
import {
  SIGNALS,
  fetchNetworkSummary,
  sendNetworkReport,
  townKey,
  type SignalLevel,
} from "@/lib/network-reports";

const SIMS = [
  ["jio", "Jio"],
  ["airtel", "Airtel"],
  ["vi", "Vi"],
  ["bsnl", "BSNL"],
] as const;

/** Which SIM worked, counted from signed-in visitors' reports. Hidden while they cannot be loaded. */
export function SimReports({ name }: { name: string }) {
  const t = useT();
  const { requireAuth } = useAuthGuard();
  const town = townKey(name);
  const reports = useQuery({
    queryKey: ["network-reports", town],
    queryFn: () => fetchNetworkSummary(town),
    enabled: !!town,
    staleTime: 60_000,
    retry: false,
  });
  const [open, setOpen] = useState(false);
  const [sim, setSim] = useState<string>();
  const [signal, setSignal] = useState<SignalLevel>();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  if (!reports.data) return null;

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!sim || !signal) return;
    setSending(true);
    setMessage(null);
    try {
      await sendNetworkReport(town, sim, signal);
      setOpen(false);
      setSim(undefined);
      setSignal(undefined);
      setMessage({ ok: true, text: "Thank you. Your report is counted." });
      void reports.refetch();
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setSending(false);
    }
  };

  const latest = reports.data
    .map((r) => r.latest)
    .sort()
    .at(-1);
  return (
    <div className="mt-5 border-t border-sky-100 pt-5">
      <h4 className="text-body font-bold">{t("What visitors say")}</h4>
      {latest ? (
        <>
          <dl className="mt-2 divide-y divide-sky-100">
            {SIMS.map(([key, label]) => {
              const r = reports.data.find((x) => x.operator === key);
              return (
                r && (
                  <div key={key} className="flex flex-wrap justify-between gap-x-4 py-2">
                    <dt className="font-semibold">{label}</dt>
                    <dd className="text-slate-700">
                      {SIGNALS.filter(([s]) => r[s] > 0)
                        .map(([s, text]) => `${t(text)}: ${r[s]}`)
                        .join(" · ")}
                    </dd>
                  </div>
                )
              );
            })}
          </dl>
          <p className="mt-1 text-caption text-slate-600">
            {t("Number of visitors, last 6 months. Newest report: {date}. We do not check these.", {
              date: postDate(latest),
            })}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-slate-600">
          {t("No reports for {town} yet.", { town: name })}
        </p>
      )}

      {open ? (
        <form onSubmit={send} className="mt-4 space-y-4">
          <Choice
            legend={t("Which SIM did you use?")}
            name="sim"
            options={SIMS}
            value={sim}
            onChange={setSim}
          />
          <Choice
            legend={t("How was the signal in {town}?", { town: name })}
            name="signal"
            options={SIGNALS.map(([key, text]) => [key, t(text)] as const)}
            value={signal}
            onChange={setSignal}
          />
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={sending || !sim || !signal}
              className={`min-h-11 rounded-xl bg-[#0670B8] px-5 text-button font-semibold text-white enabled:hover:bg-[#055A94] disabled:bg-slate-200 disabled:text-slate-600 ${FOCUS}`}
            >
              {t(sending ? "Sending" : "Send report")}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`min-h-11 rounded-xl px-4 text-button font-semibold text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
            >
              {t("Cancel")}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() =>
            requireAuth(
              () => {
                setMessage(null);
                setOpen(true);
              },
              t("Sign in to report the network in {town}.", { town: name }),
            )
          }
          className={`mt-3 min-h-11 rounded-xl border border-sky-200 px-5 text-button font-semibold text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
        >
          {t("I was there: report my SIM")}
        </button>
      )}
      <p
        role="status"
        className={`mt-2 text-sm ${message && !message.ok ? "text-rose-700" : "text-slate-700"}`}
      >
        {message && t(message.text)}
      </p>
    </div>
  );
}

function Choice<K extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly (readonly [K, string])[];
  value: K | undefined;
  onChange: (key: K) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([key, label]) => (
          <label
            key={key}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-slate-300 px-4 text-sm font-semibold has-checked:border-[#0670B8] has-checked:bg-[#0670B8] has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#0670B8]"
          >
            <input
              type="radio"
              name={name}
              checked={value === key}
              onChange={() => onChange(key)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
