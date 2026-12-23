"use client";

import { usePathname } from "next/navigation";

import { en } from "@/i18n/dictionaries/en";
import { kk } from "@/i18n/dictionaries/kk";
import { localeFromPath, type Locale } from "@/i18n/config";

export function useLocale(): Locale {
  return localeFromPath(usePathname() ?? "/");
}

const translators: Record<Locale, (text: string) => string> = {
  ru: (text) => text,
  kk: (text) => kk[text] ?? text,
  en: (text) => en[text] ?? text,
};

/**
 * Translator for the shared interface (header, footer, quote form). Russian text
 * is the key; anything missing from a dictionary stays Russian, and
 * dictionaries.test.ts fails when a literal t("…") has no translation.
 */
export function useT(): (text: string) => string {
  return translators[useLocale()];
}
