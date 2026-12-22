import { createFileRoute, redirect } from "@tanstack/react-router";

/** The district page covers Madurai. */
export const Route = createFileRoute("/madurai")({
  beforeLoad: () => {
    throw redirect({ to: "/districts/$districtSlug", params: { districtSlug: "madurai" }, statusCode: 301 });
  },
});
