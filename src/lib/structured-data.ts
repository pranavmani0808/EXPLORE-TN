import type { ComponentProps } from "react";
import type { Place } from "@/data/places";
import type { ExploreTNEvent } from "@/lib/types/events";
import { SITE_URL } from "@/lib/site-url";

/**
 * schema.org data for search engines. Put the result in a route's `head().meta` as
 * `{ "script:ld+json": … }`. Only facts the page itself shows belong here: no ratings, no guesses.
 */

const abs = (path: string) => (/^https?:/.test(path) ? path : SITE_URL + path);

// The router turns this entry into a script tag, but its types only know meta tags.
export const ldJson = (data: Record<string, unknown>) =>
  ({ "script:ld+json": { "@context": "https://schema.org", ...data } }) as ComponentProps<"meta">;

/** Cuts a text for a search result at a whole word. */
export function snippet(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/[\s,;:.–—-]+\S*$/, "")}…`;
}

export const breadcrumbs = (items: [name: string, path: string][]) =>
  ldJson({
    "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"] as const, ...items].map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: abs(path),
    })),
  });

export const itemList = (name: string, items: { name: string; path: string }[]) =>
  ldJson({
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      url: abs(it.path),
    })),
  });

export function placeLd(
  place: Place,
  opts: { name: string; description: string; image?: string | undefined },
) {
  const region = place.state ?? "Tamil Nadu";
  return ldJson({
    "@type": "TouristAttraction",
    name: opts.name,
    ...(place.nameTa && { alternateName: place.nameTa }),
    description: opts.description,
    url: abs(`/place/${encodeURIComponent(place.slug)}`),
    ...(opts.image && { image: abs(opts.image) }),
    address: {
      "@type": "PostalAddress",
      ...(place.district && { addressLocality: place.district }),
      addressRegion: region,
      addressCountry: "IN",
    },
    ...(place.latitude &&
      place.longitude && {
        geo: {
          "@type": "GeoCoordinates",
          latitude: place.latitude,
          longitude: place.longitude,
        },
      }),
  });
}

/** Undefined for yearly festivals with no confirmed date: an Event without a date is invalid. */
export function eventLd(event: ExploreTNEvent) {
  if (!event.startDate) return undefined;
  return ldJson({
    "@type": "Event",
    name: event.title,
    description: event.shortDescription,
    startDate: event.startDate,
    endDate: event.endDate || event.startDate,
    eventStatus:
      event.status === "CANCELLED"
        ? "https://schema.org/EventCancelled"
        : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url: abs(`/events/${event.slug}`),
    ...(event.coverImage && { image: abs(event.coverImage) }),
    ...(event.isFree && { isAccessibleForFree: true }),
    location: {
      "@type": "Place",
      name: event.locationName,
      address: {
        "@type": "PostalAddress",
        streetAddress: event.address,
        addressLocality: event.district,
        addressRegion: "Tamil Nadu",
        addressCountry: "IN",
      },
    },
  });
}
