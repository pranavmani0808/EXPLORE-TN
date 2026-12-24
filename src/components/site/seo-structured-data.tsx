import { SITE_URL } from "@/lib/site-url";

/** Who runs the site and how to search it. Page-specific data (places, events, questions) is in each route's head. */
const SITE_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "ExploreTN",
      alternateName: ["Explore TN", "Explore Tamil Nadu"],
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/favicon.svg`,
      description:
        "ExploreTN is a travel discovery site and trip planner for Tamil Nadu, free to use, with no packages or booking charges.",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "ExploreTN",
      alternateName: ["Explore TN", "Explore Tamil Nadu"],
      inLanguage: ["en-IN", "ta-IN"],
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/places?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export function SeoStructuredData() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_DATA) }}
    />
  );
}
