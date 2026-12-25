import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Compass, Mail, Phone } from "lucide-react";
import { useT } from "@/hooks/use-lang";
import { useShowStories } from "@/lib/site-counts";

// TODO(owner): set VITE_CONTACT_EMAIL to a mailbox you own. Until then no address is shown.
const CONTACT_EMAIL: string | undefined = import.meta.env["VITE_CONTACT_EMAIL"];

/** Numbers as printed on each department's own site (checked 23 Dec 2026). */
const HELPLINES = [
  {
    label: "Tamil Nadu Tourism (toll free)",
    number: "1800-425-31111",
    source: "https://tamilnadutourism.tn.gov.in/contact",
  },
  {
    label: "Forest Department 24x7 helpline",
    number: "1800 425 4409",
    source: "https://www.forests.tn.gov.in/",
  },
];

const LINK = "flex min-h-9 w-fit items-center gap-2 hover:text-primary hover:underline";

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">{title}</h2>
      <div className="mt-2 text-sm text-foreground/80">{children}</div>
    </div>
  );
}

export function SiteFooter() {
  const t = useT();
  const showStories = useShowStories();
  return (
    <footer className="relative z-10 mt-16 border-t-2 border-slate-200 bg-white py-14 shadow-[0_-10px_30px_rgba(0,0,0,0.02)] font-sans">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              to="/"
              className="flex w-fit items-center gap-2.5 font-display text-xl font-bold text-foreground"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-sky-500 text-white shadow-md shadow-sky-500/25">
                <Compass className="size-5" aria-hidden />
              </span>
              <span>
                {t("Explore")}
                <span className="text-primary">{t("TN")}</span>
              </span>
            </Link>
            <p className="mt-3 text-sm text-foreground/80">
              {t(
                "Type a town and see the areas worth visiting. Free to use. No packages, no booking charges.",
              )}
            </p>
          </div>

          <Column title={t("Explore")}>
            <Link to="/places" className={LINK}>
              {t("Places")}
            </Link>
            <Link to="/districts" className={LINK}>
              {t("All 38 districts")}
            </Link>
            <Link to="/explore" className={LINK}>
              {t("Map Explorer")}
            </Link>
            <Link to="/map" className={LINK}>
              {t("Map")}
            </Link>
            <Link to="/planner" className={LINK}>
              {t("Plan a trip")}
            </Link>
            <Link to="/events" className={LINK}>
              {t("Events")}
            </Link>
            {showStories && (
              <Link to="/community" className={LINK}>
                {t("Travel guides")}
              </Link>
            )}
          </Column>

          <Column title={t("Help and legal")}>
            <Link to="/support" className={LINK}>
              {t("Support")}
            </Link>
            <Link to="/legal/privacy" className={LINK}>
              {t("Privacy policy")}
            </Link>
            <Link to="/legal/terms" className={LINK}>
              {t("Terms of service")}
            </Link>
            <Link to="/legal/cookies" className={LINK}>
              {t("Cookies")}
            </Link>
            <Link to="/legal/security" className={LINK}>
              {t("Security")}
            </Link>
            <Link to="/legal/photo-credits" className={LINK}>
              {t("Photo credits")}
            </Link>
          </Column>

          <Column title={t("Contact and helplines")}>
            {CONTACT_EMAIL && (
              <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>
                <Mail className="size-4 text-primary" aria-hidden /> {CONTACT_EMAIL}
              </a>
            )}
            {HELPLINES.map((h) => (
              <p key={h.number} className="mb-3">
                {t(h.label)}
                <a
                  href={`tel:${h.number.replace(/\D/g, "")}`}
                  className={`${LINK} font-bold text-foreground`}
                >
                  <Phone className="size-4 text-primary" aria-hidden /> {h.number}
                </a>
                <a
                  href={h.source}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-muted-foreground underline hover:text-primary"
                >
                  {t("Source")}: {new URL(h.source).hostname}
                </a>
              </p>
            ))}
          </Column>
        </div>
        <p className="mt-10 border-t border-border pt-6 text-sm text-muted-foreground">
          © {new Date().getFullYear()} ExploreTN
        </p>
      </div>
    </footer>
  );
}
