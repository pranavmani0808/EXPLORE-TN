import { createFileRoute, redirect } from "@tanstack/react-router";

// The old page here had stops with no real map position. Old links go to the page that covers the same area.
export const Route = createFileRoute("/madurai")({
  beforeLoad: () => {
    throw redirect({
      to: "/districts/$districtSlug",
      params: { districtSlug: "madurai" },
      statusCode: 301,
    });
  },
});
