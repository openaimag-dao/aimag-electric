import Link from "next/link";

import { translations } from "@/config/translations";
import { localePath, type TranslatedLocale } from "@/i18n/config";

export function TranslatedNotFound({ locale }: { locale: TranslatedLocale }) {
  const { ui } = translations[locale];
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-mono text-sm font-medium text-signal-700">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-primary">{ui.notFoundTitle}</h1>
      <p className="mt-3 max-w-md text-muted-foreground">{ui.notFoundText}</p>
      <Link
        href={localePath("/", locale)}
        className="mt-8 inline-flex rounded-md bg-signal px-5 py-2.5 text-sm font-semibold text-steel-950 hover:bg-signal-400"
      >
        {ui.toHome}
      </Link>
    </div>
  );
}
