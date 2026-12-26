import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy /login route redirects to /sign-in.
export const Route = createFileRoute("/login")({
  beforeLoad: () => {
    throw redirect({ to: "/sign-in/$", params: { _splat: "" } });
  },
});
