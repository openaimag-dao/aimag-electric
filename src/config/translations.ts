import { EN_PAGES_UPDATED, enMainPages, enProductPages } from "@/config/en-pages";
import { enUi } from "@/config/en-ui";
import { KK_PAGES_UPDATED, kkMainPages, kkProductPages } from "@/config/kk-pages";
import { kkUi } from "@/config/kk-ui";
import type { TranslatedPage, TranslationUi } from "@/config/translated-page";
import type { TranslatedLocale } from "@/i18n/config";
import { en } from "@/i18n/dictionaries/en";
import { kk } from "@/i18n/dictionaries/kk";

interface Translation {
  ogLocale: string;
  /** Last change to the texts: goes to the sitemap, so IndexNow reports the pages as updated. */
  updated: string;
  ui: TranslationUi;
  dictionary: Record<string, string>;
  mainPages: TranslatedPage[];
  /** One page per product family, i.e. per entry of `productLandings`. */
  productPages: TranslatedPage[];
}

export const translations: Record<TranslatedLocale, Translation> = {
  kk: {
    ogLocale: "kk_KZ",
    updated: KK_PAGES_UPDATED,
    ui: kkUi,
    dictionary: kk,
    mainPages: kkMainPages,
    productPages: kkProductPages,
  },
  en: {
    ogLocale: "en_US",
    updated: EN_PAGES_UPDATED,
    ui: enUi,
    dictionary: en,
    mainPages: enMainPages,
    productPages: enProductPages,
  },
};
