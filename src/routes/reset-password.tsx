import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/use-lang";
import { supabase } from "@/lib/supabase-client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [{ title: "ExploreTN — Set a new password" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPasswordPage,
});

const ERRORS: Record<string, string> = {
  same_password: "Choose a password you have not used before.",
  weak_password: "Choose a stronger password.",
};

/** Opened by the "forgot password" email. src/server.ts signs the person in and leaves the cookie read here. */
function ResetPasswordPage() {
  const t = useT();
  const [state, setState] = useState<"checking" | "form" | "saved" | "no-link">("checking");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fromEmail = document.cookie.split("; ").includes("etn_password_reset=1");
    void supabase.auth
      .getSession()
      .then(({ data }) => setState(fromEmail && data.session ? "form" : "no-link"));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== repeat) return setError("The two passwords do not match.");
    setError(null);
    setBusy(true);
    const { error: failed } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (failed) {
      return setError(
        ERRORS[failed.code ?? ""] ?? "The password could not be saved. Please try again.",
      );
    }
    document.cookie = "etn_password_reset=; Path=/reset-password; Max-Age=0; SameSite=Lax; Secure";
    setState("saved");
    // Whoever knew the old password is signed out on their devices.
    void supabase.auth.signOut({ scope: "others" });
  };

  const input =
    "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white";
  const link =
    "mt-5 inline-block rounded-full bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700";

  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 pt-28 pb-16">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          {state === "saved" ? (
            <div role="status">
              <h1 className="text-2xl font-extrabold text-slate-900">
                {t("Your new password is saved")}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                {t("You are signed in. Use the new password next time.")}
              </p>
              <Link to="/" className={link}>
                {t("Go to the home page")}
              </Link>
            </div>
          ) : state === "no-link" ? (
            <>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {t("This page opens from the reset email")}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                {t(
                  "The link may have expired. Ask for a new one on the sign-in page with Forgot password.",
                )}
              </p>
              <a href="/sign-in" className={link}>
                {t("Go to sign in")}
              </a>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold text-slate-900">{t("Set a new password")}</h1>
              <p className="mt-1.5 text-sm text-slate-600">
                {t("Choose a new password for your ExploreTN account.")}
              </p>
              <form onSubmit={save} className="mt-6 space-y-4">
                <label className="block text-xs font-bold text-slate-700">
                  <span className="mb-1.5 block">{t("New Password")}</span>
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={input}
                  />
                </label>
                <label className="block text-xs font-bold text-slate-700">
                  <span className="mb-1.5 block">{t("Confirm New Password")}</span>
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={repeat}
                    onChange={(e) => setRepeat(e.target.value)}
                    className={input}
                  />
                </label>
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    {t(error)}
                  </div>
                )}
                <Button
                  type="submit"
                  disabled={busy || state === "checking"}
                  className="h-11 w-full rounded-xl bg-sky-600 font-bold text-white hover:bg-sky-700"
                >
                  {busy ? t("Saving…") : t("Save new password")}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
