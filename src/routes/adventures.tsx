import { createFileRoute, redirect } from "@tanstack/react-router";

/** This page listed activities across India with prices that had no source. Old links go to Places. */
export const Route = createFileRoute("/adventures")({
  beforeLoad: () => {
    throw redirect({ to: "/places", statusCode: 301 });
  },
});
