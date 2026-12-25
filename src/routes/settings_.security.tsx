import { createFileRoute, redirect } from "@tanstack/react-router";

/** Old address of the account security page. It is a tab of Settings now. */
export const Route = createFileRoute("/settings_/security")({
  beforeLoad: () => {
    throw redirect({ href: "/settings?tab=security", statusCode: 301 });
  },
});
