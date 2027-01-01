import type { ArticleBlock } from "@/config/articles";
import type { PowerPriceLabels } from "@/components/common/power-price-table";
import type { TranslatedPath } from "@/i18n/config";

/** A page served under /kk or /en; `path` is the Russian page it mirrors. */
export interface TranslatedPage {
  path: Exclude<TranslatedPath, "/" | "/produkciya">;
  /** Short label for links and breadcrumbs. */
  name: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** Catalog searches whose results are listed on the page. */
  products?: { queries: string[]; href: string };
  content: ArticleBlock[];
  faq: { q: string; a: string }[];
  cta: { title: string; text: string; message: string };
  /** Last change to the page, when later than the whole language's date. */
  updated?: string;
}

/** Texts around the pages themselves: labels, the homepage and the product-group index. */
export interface TranslationUi {
  notFoundTitle: string;
  /** Headings of the transformer price table. */
  powerPrices: Omit<PowerPriceLabels, "onRequest">;
  notFoundText: string;
  toHome: string;
  home: string;
  breadcrumbs: string;
  productGroups: string;
  catalogItems: string;
  colName: string;
  colAvailability: string;
  colPrice: string;
  allItems: string;
  faq: string;
  otherPages: string;
  seeAlso: string;
  allProductGroups: string;
  itemsCount: (count: number) => string;
  countLabel: string;
  families: { title: string; description: string; h1: string; intro: string };
  homepage: {
    title: string;
    description: string;
    eyebrow: string;
    h1: string;
    intro: string;
    toCatalog: string;
    stats: (items: string, regions: string) => string;
    sections: string;
    sectionsNote: string;
    usefulPages: string;
    allGroupsLink: string;
    howWeWork: string;
    steps: { title: string; text: string }[];
    quoteTitle: string;
    quoteText: string;
  };
}
