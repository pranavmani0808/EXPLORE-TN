import { createFileRoute, redirect } from "@tanstack/react-router";

// The old page here had stops with no real map position. Old links go to the page that covers the same area.
export const Route = createFileRoute("/hill-escapes")({
  beforeLoad: () => {
    throw redirect({
      to: "/places",
      search: { interest: "hills" },
      statusCode: 301,
    });
  },
});
