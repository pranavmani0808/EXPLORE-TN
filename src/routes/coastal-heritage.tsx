import { createFileRoute, redirect } from "@tanstack/react-router";

/** Now a filter on the Places page. */
export const Route = createFileRoute("/coastal-heritage")({
  beforeLoad: () => {
    throw redirect({ to: "/places", search: { interest: "beaches" }, statusCode: 301 });
  },
});
