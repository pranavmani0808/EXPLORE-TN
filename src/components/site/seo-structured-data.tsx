import { FAQS } from "@/lib/faqs";

export function SeoStructuredData() {
  const jsonLdData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://explore-tn-ochre.vercel.app/#organization",
      "name": "ExploreTN",
      "url": "https://explore-tn-ochre.vercel.app",
      "logo": "https://explore-tn-ochre.vercel.app/favicon.svg",
      "description":
        "ExploreTN is a travel discovery site and trip planner for Tamil Nadu, free to use, with no packages or booking charges.",
      "sameAs": [
        "https://en.wikipedia.org/wiki/Tourism_in_Tamil_Nadu",
        "https://www.wikidata.org/wiki/Q1445",
        "https://github.com/pranavmani0808/tamil-tide-charge-trails"
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": "https://explore-tn-ochre.vercel.app/#website",
      "url": "https://explore-tn-ochre.vercel.app/",
      "name": "ExploreTN",
      "publisher": {
        "@id": "https://explore-tn-ochre.vercel.app/#organization"
      },
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://explore-tn-ochre.vercel.app/places?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": "https://explore-tn-ochre.vercel.app/#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://explore-tn-ochre.vercel.app/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Trip Planner",
          "item": "https://explore-tn-ochre.vercel.app/planner"
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": "Districts",
          "item": "https://explore-tn-ochre.vercel.app/districts"
        }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": "https://explore-tn-ochre.vercel.app/#faq",
      "mainEntity": FAQS.map((f) => ({
        "@type": "Question",
        "name": f.question,
        "acceptedAnswer": { "@type": "Answer", "text": f.answer }
      }))
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": "https://explore-tn-ochre.vercel.app/#webpage",
      "url": "https://explore-tn-ochre.vercel.app/",
      "name": "ExploreTN — Discover Tamil Nadu Trails & Heritage",
      "speakable": {
        "@type": "SpeakableSpecification",
        "cssSelector": ["h1"]
      }
    }
  ];

  return (
    <>
      {jsonLdData.map((item, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }}
        />
      ))}
    </>
  );
}
