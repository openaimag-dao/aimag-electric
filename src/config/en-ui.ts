import type { TranslationUi } from "@/config/translated-page";

export const enUi: TranslationUi = {
  powerPrices: {
    heading: "TMG and TSL prices by rated power",
    power: "Power, kVA",
    oil: "TMG, oil",
    dry: "TSL, dry",
    note: "Catalog prices per piece including 16% VAT, delivery not included. If there are several versions, the lower price is shown.",
  },
  notFoundTitle: "Page not found",
  notFoundText: "The link may be out of date. Check the address or go back to the homepage.",
  toHome: "Go to homepage",
  home: "Home",
  breadcrumbs: "Breadcrumbs",
  productGroups: "Product groups",
  catalogItems: "Catalog items and prices",
  colName: "Item",
  colAvailability: "Availability",
  colPrice: "Price incl. VAT",
  allItems: "All items in the catalog (in Russian) →",
  faq: "Frequently asked questions",
  otherPages: "Other pages",
  seeAlso: "See also",
  allProductGroups: "All product groups",
  itemsCount: (count) => `${count} ${count === 1 ? "item" : "items"}`,
  countLabel: "items",
  families: {
    title: "Electrical product groups — Shymkent, Kazakhstan",
    description:
      "Insulators, crossarms, TMG and current transformers, circuit breakers, contactors, cable joints: catalog prices and how to read the designations.",
    h1: "Popular product groups",
    intro:
      "Each page lists the catalog items, explains the designations and says what to include in your request.",
  },
  homepage: {
    title: "Cable and electrical equipment supplier in Kazakhstan",
    description:
      "VVG and AVVG cable, SIP overhead cable, insulators, circuit breakers and high-voltage equipment from Shymkent. Catalog with prices, delivery across Kazakhstan.",
    eyebrow: "Electrical supplies for business · Kazakhstan",
    h1: "Cable and electrical equipment for industrial projects",
    intro:
      "Cable, wire, insulators, SIP overhead cable, cable joints and high-voltage equipment. Request a quote: we select the products and deliver across Kazakhstan.",
    toCatalog: "Open the catalog",
    stats: (items, regions) =>
      `${items} items in the catalog · delivery to ${regions} regions of Kazakhstan`,
    sections: "Product categories",
    sectionsNote: "Item names and specifications in the catalog are in Russian.",
    usefulPages: "Useful pages for buyers",
    allGroupsLink: "All product groups in English →",
    howWeWork: "How we work",
    steps: [
      {
        title: "Request and specification",
        text: "You send a list of items, a project or a task. An engineer clarifies the types, cross-sections and quantities.",
      },
      {
        title: "Selection and quote",
        text: "We select the products, check stock and prepare a quote with prices and lead times.",
      },
      {
        title: "Contract and payment",
        text: "We sign a contract and issue an invoice with VAT. We work with tenders and direct purchases.",
      },
      {
        title: "Dispatch and delivery",
        text: "We assemble the order, dispatch it from the warehouse and deliver it by freight carrier to any region of Kazakhstan.",
      },
    ],
    quoteTitle: "Get a quote",
    quoteText:
      "Send a specification or describe the task: an engineer selects the products, checks stock and prepares a quote with prices and delivery times.",
  },
};
