"use client";

import { usePathname } from "next/navigation";

import { kk } from "@/i18n/dictionaries/kk";
import { localeFromPath, type Locale } from "@/i18n/config";

export function useLocale(): Locale {
  return localeFromPath(usePathname() ?? "/");
}

const identity = (text: string) => text;
const toKazakh = (text: string) => kk[text] ?? text;

/**
 * Translator for the shared interface (header, footer, quote form). Russian text
 * is the key; anything missing from dictionaries/kk.ts stays Russian, and
 * dictionaries.test.ts fails when a literal t("…") has no translation.
 */
export function useT(): (text: string) => string {
  return useLocale() === "kk" ? toKazakh : identity;
}
