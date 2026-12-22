import { DELIVERY_CITIES } from "@/config/delivery-cities";
import { focusGroups } from "@/config/focus-groups";
import { siteConfig } from "@/config/site";

/** Stable ids, so product offers and pages point at one and the same company. */
export const ORGANIZATION_ID = `${siteConfig.url}/#organization`;
export const STORE_ID = `${siteConfig.url}/#store`;

/**
 * Organization + WebSite JSON-LD for the site root. Establishes the brand
 * entity (name, contact, area served) and the site search action for rich
 * results. Rendered once in the root layout.
 */
export function buildOrganizationJsonLd() {
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: siteConfig.name,
    url: siteConfig.url,
    // Square, ≥112×112 per Google's logo guideline for Organization markup.
    logo: `${siteConfig.url}/apple-icon.png`,
    description: siteConfig.description,
    areaServed: [
      { "@type": "City", name: siteConfig.contacts.address.addressLocality },
      { "@type": "Country", name: "Казахстан" },
    ],
    knowsAbout: focusGroups.map((group) => group.name),
    address: {
      "@type": "PostalAddress",
      ...siteConfig.contacts.address,
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: siteConfig.contacts.phone,
      email: siteConfig.contacts.email,
      contactType: "sales",
      areaServed: "KZ",
      availableLanguage: ["ru", "kk"],
    },
  };

  // Separate LocalBusiness entity (rather than retyping Organization itself)
  // for the real Shymkent office/warehouse — openingHoursSpecification and a
  // place-bound address are schema.org properties of LocalBusiness, not
  // Organization. Uses only facts already published elsewhere on the site
  // (siteConfig.contacts): real street address and real working hours.
  const localBusiness = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": STORE_ID,
    name: siteConfig.name,
    url: siteConfig.url,
    image: `${siteConfig.url}/apple-icon.png`,
    parentOrganization: { "@id": ORGANIZATION_ID },
    currenciesAccepted: "KZT",
    areaServed: [
      { "@type": "City", name: siteConfig.contacts.address.addressLocality },
      ...DELIVERY_CITIES.map((city) => ({ "@type": "City", name: city.name })),
      { "@type": "Country", name: "Казахстан" },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Каталог электротехнической продукции",
      itemListElement: focusGroups.map((group) => ({
        "@type": "OfferCatalog",
        name: group.name,
        url: `${siteConfig.url}${group.href}`,
      })),
    },
    telephone: siteConfig.contacts.phone,
    email: siteConfig.contacts.email,
    address: {
      "@type": "PostalAddress",
      ...siteConfig.contacts.address,
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "18:00",
    },
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    inLanguage: "ru-KZ",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/catalog?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return { organization, website, localBusiness };
}
