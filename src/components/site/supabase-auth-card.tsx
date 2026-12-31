import React, { useEffect, useState } from "react";
import { Mail, Lock, Sparkles, ArrowRight, CheckCircle2, KeyRound, User as UserIcon } from "lucide-react";
import { supabase, supabaseAnonKey, supabaseUrl } from "@/lib/supabase-client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useT } from "@/hooks/use-lang";

export type AuthMode = "signIn" | "signUp" | "magicLink" | "forgot";

interface SupabaseAuthCardProps {
  initialMode?: "signIn" | "signUp";
  headingLevel?: "h1" | "h2";
  promptMessage?: string | null;
  redirectPath?: string;
  onSuccess?: () => void;
}

function getSafeNextPath(raw?: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export function SupabaseAuthCard({
  initialMode = "signIn",
  headingLevel = "h1",
  promptMessage,
  redirectPath,
  onSuccess,
}: SupabaseAuthCardProps) {
  const t = useT();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [googleOn, setGoogleOn] = useState(false);

  // Offer Google only while it is switched on in Supabase; otherwise the button leads to an error page.
  useEffect(() => {
    let active = true;
    fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey } })
      .then((res) => (res.ok ? res.json() : null))
      .then((settings: { external?: { google?: boolean } } | null) => {
        if (active) setGoogleOn(settings?.external?.google === true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const origin = typeof window !== "undefined" ? window.location.origin : "https://explore-tn-ochre.vercel.app";
  const nextPath = getSafeNextPath(
    redirectPath ??
      (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("redirect_url") ?? "/" : "/"),
  );
  const callbackUrl = `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

  const HeadingTag = headingLevel;

  const title =
    mode === "signUp"
      ? "Create your ExploreTN account"
      : mode === "magicLink"
        ? "Sign in with email link"
        : mode === "forgot"
          ? "Reset your password"
          : "Sign in to ExploreTN";

  const subtitle =
    mode === "signUp"
      ? "Save routes, record district visits, and plan personalised Tamil Nadu trips."
      : mode === "magicLink"
        ? "We'll email you a one-click sign-in link — no password needed."
        : mode === "forgot"
          ? "Enter your account email to receive a password reset link."
          : `Welcome back. Continue with ${googleOn ? "Google, " : ""}password, or a magic email link.`;

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl },
      });
      if (error) throw error;
    } catch (err: unknown) {
      setBusy(false);
      setErrorMsg(err instanceof Error ? err.message : "Could not start Google sign-in.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "magicLink") {
        const { error } = await supabase.auth.signInWithOtp({
          email: trimmedEmail,
          options: { emailRedirectTo: callbackUrl },
        });
        if (error) throw error;
        setInfoMsg(`Magic sign-in link sent to ${trimmedEmail}. Check your inbox (and spam folder).`);
        setBusy(false);
        return;
      }

      if (mode === "forgot") {
        const resetUrl = `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`;
        const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
          redirectTo: resetUrl,
        });
        if (error) throw error;
        setInfoMsg(`Password reset link sent to ${trimmedEmail}.`);
        setBusy(false);
        return;
      }

      if (password.length < 8) {
        setBusy(false);
        setErrorMsg("Password must be at least 8 characters long.");
        return;
      }

      if (mode === "signUp") {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: callbackUrl,
            ...(fullName.trim() ? { data: { full_name: fullName.trim(), name: fullName.trim() } } : {}),
          },
        });
        if (error) throw error;
        if (!data.session) {
          setInfoMsg(`Confirmation link sent to ${trimmedEmail}. Please verify your email before signing in.`);
          setBusy(false);
          return;
        }
        toast.success(t("Account created! Welcome to ExploreTN."));
        onSuccess?.();
        setBusy(false);
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) throw error;
      if (data.session) {
        toast.success(t("Signed in to ExploreTN"));
        onSuccess?.();
      }
      setBusy(false);
    } catch (err: unknown) {
      setBusy(false);
      const code = (err as { code?: string } | null)?.code;
      setErrorMsg(
        code === "user_banned"
          ? "This account is suspended. Contact support if you think this is a mistake."
          : err instanceof Error
            ? err.message
            : "Authentication failed. Please try again.",
      );
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl shadow-slate-900/5">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 mb-3">
          <Sparkles className="size-3.5" />
          <span>{t("ExploreTN Account")}</span>
        </div>
        <HeadingTag className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t(title)}
        </HeadingTag>
        <p className="mt-1.5 text-sm text-slate-600">{t(subtitle)}</p>
        {promptMessage && (
          <p className="mt-3 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2 text-xs font-medium text-sky-900">
            {t(promptMessage)}
          </p>
        )}
      </div>

      {googleOn && (mode === "signIn" || mode === "signUp") && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.23 1.15-3.25 0-6.01-2.19-7-5.15H.99v3.14C3.03 21.18 7.21 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5 14.01c-.25-.75-.39-1.55-.39-2.37s.14-1.62.39-2.37V6.13H.99C.36 7.4 0 8.83 0 11.64s.36 4.24.99 5.51l4.01-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.79 0 3.4.62 4.66 1.82l3.49-3.49C18.07 1.19 15.3 0 12 0 7.21 0 3.03 2.82.99 6.87l4.01 3.14C5.99 6.94 8.75 4.75 12 4.75Z"
              />
            </svg>
            <span>{t("Continue with Google")}</span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{t("or with email")}</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signUp" && (
          <div>
            <label htmlFor="auth-fullname" className="mb-1.5 block text-xs font-bold text-slate-700">
              {t("Full Name")}
            </label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3.5 top-3 size-4 text-slate-400" />
              <input
                id="auth-fullname"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t("Your name")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-xs font-bold text-slate-700">
            {t("Email Address")}
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-3 size-4 text-slate-400" />
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
            />
          </div>
        </div>

        {(mode === "signIn" || mode === "signUp") && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="auth-password" className="text-xs font-bold text-slate-700">
                {t("Password")}
              </label>
              {mode === "signIn" && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    setMode("forgot");
                  }}
                  className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  {t("Forgot password?")}
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 size-4 text-slate-400" />
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "signUp" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("Min 8 characters")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {t(errorMsg)}
          </div>
        )}

        {infoMsg && (
          <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600 mt-0.5" />
            <span>{t(infoMsg)}</span>
          </div>
        )}

        <Button
          type="submit"
          disabled={busy}
          className="h-11 w-full rounded-xl bg-sky-600 font-bold text-white hover:bg-sky-700 cursor-pointer"
        >
          <span>
            {t(
              busy
              ? "Please wait…"
              : mode === "signUp"
                ? "Create account"
                : mode === "magicLink"
                  ? "Send magic sign-in link"
                  : mode === "forgot"
                    ? "Send password reset email"
                    : "Sign in")}
          </span>
          {!busy && <ArrowRight className="ml-2 size-4" />}
        </Button>
      </form>

      <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
        {mode !== "magicLink" ? (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setInfoMsg(null);
              setMode("magicLink");
            }}
            className="inline-flex items-center justify-center gap-1.5 font-semibold text-sky-700 hover:underline cursor-pointer"
          >
            <KeyRound className="size-3.5" />
            <span>{t("Sign in with a passwordless magic email link")}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setInfoMsg(null);
              setMode("signIn");
            }}
            className="font-semibold text-sky-700 hover:underline cursor-pointer"
          >
            {t("Use email & password instead")}
          </button>
        )}

        {mode === "signUp" ? (
          <p>
            {t("Already have an account?")}{" "}
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setInfoMsg(null);
                setMode("signIn");
              }}
              className="font-bold text-slate-900 hover:underline cursor-pointer"
            >
              {t("Sign in")}
            </button>
          </p>
        ) : (
          <p>
            {t("New to ExploreTN?")}{" "}
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setInfoMsg(null);
                setMode("signUp");
              }}
              className="font-bold text-slate-900 hover:underline cursor-pointer"
            >
              {t("Create an account")}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
