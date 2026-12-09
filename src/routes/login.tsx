import { createFileRoute, redirect } from "@tanstack/react-router";

// Sign-in moved to Clerk (/sign-in); keep old /login links working.
export const Route = createFileRoute("/login")({
  beforeLoad: () => {
    throw redirect({ to: "/sign-in/$", params: { _splat: "" } });
  },
});
