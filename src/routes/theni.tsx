import { createFileRoute, redirect } from "@tanstack/react-router";

/** The district page covers Theni. */
export const Route = createFileRoute("/theni")({
  beforeLoad: () => {
    throw redirect({ to: "/districts/$districtSlug", params: { districtSlug: "theni" }, statusCode: 301 });
  },
});
