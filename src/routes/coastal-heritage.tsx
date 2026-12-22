import { createFileRoute, redirect } from "@tanstack/react-router";

// The old page here had stops with no real map position. Old links go to the page that covers the same area.
export const Route = createFileRoute("/coastal-heritage")({
  beforeLoad: () => {
    throw redirect({
      to: "/trails/$slug",
      params: { slug: "coromandel-coastal" },
      statusCode: 301,
    });
  },
});
