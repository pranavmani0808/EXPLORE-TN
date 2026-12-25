import { useEffect, useState } from "react";
import { ArrowUpRight, Signal } from "lucide-react";
import { LINK } from "@/components/site/guide-parts";
import { SimReports } from "@/components/site/sim-reports";
import { useT } from "@/hooks/use-lang";

const COVERAGE_MAPS = [
  ["Jio", "https://www.jio.com/selfcare/coverage-map/"],
  ["Airtel", "https://www.airtel.in/wirelesscoverage/"],
  ["Vi", "https://www.myvi.in/vicoverage/"],
  ["BSNL", "https://bsnl.co.in/coverage-map"],
] as const;

type Connection = EventTarget & { downlink?: number; type?: string };

/** Each company's own coverage map, and the speed the browser reports for this phone. */
export function NetworkCheck({ town }: { town: string }) {
  const t = useT();
  const [phone, setPhone] = useState<string>();
  useEffect(() => {
    // Only Chrome and Android browsers report the speed; others only say online or offline.
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const read = () => {
      const mbps = connection?.downlink;
      setPhone(
        !navigator.onLine
          ? t("You are offline now.")
          : mbps
            ? // Browsers never report more than 10.
              t(
                mbps >= 10
                  ? "Your connection now: 10 Mbps or more."
                  : "Your connection now: about {n} Mbps.",
                { n: mbps },
              )
            : t("You are online now."),
      );
    };
    read();
    connection?.addEventListener("change", read);
    window.addEventListener("online", read);
    window.addEventListener("offline", read);
    return () => {
      connection?.removeEventListener("change", read);
      window.removeEventListener("online", read);
      window.removeEventListener("offline", read);
    };
  }, [t]);
  return (
    <div>
      <h3 className="flex items-center gap-2 text-h3 font-bold">
        <Signal className="size-5 text-[#0670B8]" aria-hidden /> {t("Mobile network")}
      </h3>
      <p className="mt-2 text-body text-slate-700">
        {t(
          "Check your SIM on the company's own coverage map before you go. Signal can be weaker than the map in hills and forests.",
        )}
      </p>
      <ul className="mt-2 flex flex-wrap gap-x-6">
        {COVERAGE_MAPS.map(([name, url]) => (
          <li key={name}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex min-h-11 items-center gap-1 text-body font-semibold ${LINK}`}
            >
              {t(name)} <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
      {phone && (
        <p aria-live="polite" className="text-sm text-slate-600">
          {phone} {t("This is where you are, not this town.")}
        </p>
      )}
      <SimReports name={town} />
    </div>
  );
}
