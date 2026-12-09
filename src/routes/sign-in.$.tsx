import { SignIn } from "@clerk/tanstack-react-start";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";

export const Route = createFileRoute("/sign-in/$")({
  head: () => ({ meta: [{ title: "ExploreTN — Sign In" }] }),
  component: Page,
});

function Page() {
  return (
    <AppShell>
      <div className="flex min-h-[80vh] items-center justify-center px-4 pt-28 pb-16">
        <SignIn />
      </div>
    </AppShell>
  );
}
