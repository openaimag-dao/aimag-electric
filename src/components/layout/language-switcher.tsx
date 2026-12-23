"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { switchPath, type Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/use-t";

const OPTIONS: { locale: Locale; short: string; name: string }[] = [
  { locale: "ru", short: "RU", name: "Русский" },
  { locale: "kk", short: "ҚАЗ", name: "Қазақша" },
  { locale: "en", short: "EN", name: "English" },
];

/**
 * Plain links to the same page in the other language, so crawlers follow them
 * too. A full page load (not next/link) makes the server render the new <html lang>.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const pathname = usePathname() ?? "/";
  const current = useLocale();
  return (
    <nav
      aria-label="Язык / Тіл / Language"
      className={cn("inline-flex items-center gap-1", className)}
    >
      {OPTIONS.map(({ locale, short, name }) => (
        <a
          key={locale}
          href={switchPath(pathname, locale)}
          hrefLang={locale}
          lang={locale}
          aria-label={name}
          aria-current={locale === current ? "true" : undefined}
          className={cn(
            "inline-flex min-h-7 items-center rounded px-2 font-medium",
            locale === current ? "bg-signal text-steel-950" : "opacity-80 hover:opacity-100"
          )}
        >
          {short}
        </a>
      ))}
    </nav>
  );
}

/** Keeps <html lang> right after client-side navigation between languages. */
export function HtmlLang() {
  const locale = useLocale();
  React.useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
