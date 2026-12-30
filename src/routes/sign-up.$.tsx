import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { SupabaseAuthCard } from "@/components/site/supabase-auth-card";
import { useAuthGuard } from "@/lib/auth-guard-context";

export const Route = createFileRoute("/sign-up/$")({
  head: () => ({ meta: [{ title: "ExploreTN — Sign Up" }] }),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoaded } = useAuthGuard();

  const rawNext =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("redirect_url") : null;
  const safeNext = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  useEffect(() => {
    if (isLoaded && isAuthenticated) {
      navigate({ to: safeNext as any, replace: true });
    }
  }, [isLoaded, isAuthenticated, safeNext, navigate]);

  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 pt-28 pb-16">
        <SupabaseAuthCard
          initialMode="signUp"
          headingLevel="h1"
          redirectPath={safeNext}
          onSuccess={() => navigate({ to: safeNext as any, replace: true })}
        />
      </div>
    </AppShell>
  );
}
