import { useEffect } from "react";
import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { SupabaseAuthCard } from "@/components/site/supabase-auth-card";
import { signInProblem } from "@/lib/sign-in-problems";
import { useAuthGuard } from "@/lib/auth-guard-context";

export const Route = createFileRoute("/sign-in/$")({
  head: () => ({ meta: [{ title: "ExploreTN — Sign In" }] }),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoaded } = useAuthGuard();

  // Read from the router, so the server and the browser render the same message.
  const search: { error?: unknown } = useSearch({ strict: false });
  const error = signInProblem(search.error);
  const rawNext =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("redirect_url") : null;
  const safeNext = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  useEffect(() => {
    if (isLoaded && isAuthenticated && !error) {
      navigate({ to: safeNext as any, replace: true });
    }
  }, [isLoaded, isAuthenticated, error, safeNext, navigate]);

  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 pt-28 pb-16">
        <SupabaseAuthCard
          initialMode="signIn"
          headingLevel="h1"
          promptMessage={error}
          redirectPath={safeNext}
          onSuccess={() => navigate({ to: safeNext as any, replace: true })}
        />
      </div>
    </AppShell>
  );
}
