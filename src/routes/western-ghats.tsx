import { createFileRoute, redirect } from "@tanstack/react-router";

/** Now a filter on the Places page. */
export const Route = createFileRoute("/western-ghats")({
  beforeLoad: () => {
    throw redirect({ to: "/places", search: { interest: "hills" }, statusCode: 301 });
  },
});
