import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { EmailOtpType } from "@supabase/supabase-js";
import { AppShell } from "@/components/site/app-shell";
import { signInProblem } from "@/lib/sign-in-problems";
import { useT } from "@/hooks/use-lang";
import { supabase } from "@/lib/supabase-client";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({ meta: [{ title: "ExploreTN — Completing Sign-In" }] }),
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const t = useT();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const rawNext = params.get("next") || "/";
      const safeNext = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
      if (params.get("error_description") || params.get("error")) {
        if (!cancelled) setErrorMsg(signInProblem(params.get("error_code") ?? "link_failed"));
        return;
      }

      const code = params.get("code");
      const tokenHash = params.get("token_hash");
      const type = params.get("type") as EmailOtpType | null;

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (!cancelled) setErrorMsg(signInProblem(error.code ?? "link_failed"));
          return;
        }
      } else if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
        if (error) {
          if (!cancelled) setErrorMsg(signInProblem(error.code ?? "link_failed"));
          return;
        }
      } else {
        // Fallback for implicit-grant URL hashes or already-verified cookies.
        await supabase.auth.getSession();
      }

      if (!cancelled) {
        navigate({ to: safeNext as any, replace: true });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <AppShell>
      <div className="flex min-h-[70vh] items-center justify-center px-4 pt-28 pb-16">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          {errorMsg ? (
            <>
              <h1 className="text-lg font-bold text-rose-700">{t("Sign-in link failed")}</h1>
              <p className="mt-2 text-sm text-slate-600">{t(errorMsg)}</p>
              <a
                href="/sign-in"
                className="mt-4 inline-block rounded-full bg-sky-600 px-5 py-2 text-xs font-bold text-white hover:bg-sky-700"
              >
                {t("Back to Sign In")}
              </a>
            </>
          ) : (
            <>
              <h1 className="text-lg font-bold text-slate-900">{t("Completing sign-in…")}</h1>
              <p className="mt-2 text-sm text-slate-600">{t("Hold on while we verify your ExploreTN session.")}</p>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
