export const locales = ["ru", "kk", "en"] as const;
export type Locale = (typeof locales)[number];
/** Languages served under their own URL prefix: /kk, /en. */
export type TranslatedLocale = Exclude<Locale, "ru">;
export const defaultLocale: Locale = "ru";

/** Request header the middleware sets on /kk and /en pages so the root layout can render <html lang>. */
export const LOCALE_HEADER = "x-site-locale";

/** Russian paths that also exist under /kk and /en. The URL is the only source of the language. */
export const translatedPaths = [
  "/",
  "/kabeli-vvg-avvg",
  "/kabeli-sip",
  "/elektromontazh",
  "/dostavka",
  "/oplata",
  "/o-kompanii",
  "/kontakty",
  "/produkciya",
  "/produkciya/izolyatory-vl",
  "/produkciya/izolyatory-podvesnye",
  "/produkciya/izolyatory-shtyrevye",
  "/produkciya/izolyatory-opornye",
  "/produkciya/kabel-vvgng",
  "/produkciya/provod-as",
  "/produkciya/silovye-transformatory",
  "/produkciya/transformatory-toka",
  "/produkciya/traversy-tm",
  "/produkciya/stojki-sv",
  "/produkciya/transformatory-tmg",
  "/produkciya/transformatornye-podstancii-ktp",
  "/produkciya/kabelnye-mufty",
  "/produkciya/prohodnye-opornye-izolyatory",
  "/produkciya/zazhimy-soedinitelnye-plashechnye",
  "/produkciya/zazhimy-natyazhnye-podderzhivayushchie",
  "/produkciya/scepnaya-armatura-vl",
  "/produkciya/razryadniki-opn",
  "/produkciya/avtomaty-va98",
  "/produkciya/rs83-relejnaya-zaschita",
  "/produkciya/kontaktory-cjx2",
  "/produkciya/transformatory-toka-tol",
  "/produkciya/razediniteli-vysokovoltnye",
  "/produkciya/rubilniki-vr32",
  "/produkciya/vakuumnye-vyklyuchateli",
  "/produkciya/predohraniteli",
  "/produkciya/transformatory-toka-t-066",
  "/produkciya/transformatory-napryazheniya",
  "/produkciya/suhie-transformatory-tsl",
  "/produkciya/shiny-ad31",
  "/produkciya/nakonechniki-kabelnye",
  "/produkciya/termousadochnaya-trubka",
  "/produkciya/provod-pv-pugv",
  "/produkciya/metallokonstrukcii-opor-vl",
  "/produkciya/transformatory-toka-tpol-tzlm",
  "/produkciya/uzo-difavtomaty",
  "/produkciya/avtomaty-va47",
  "/produkciya/vozdushnye-avtomaty",
  "/produkciya/avr",
  "/produkciya/vyklyuchateli-nagruzki-vna",
  "/produkciya/vyklyuchateli-nagruzki-vn32",
  "/produkciya/kulachkovye-pereklyuchateli",
  "/produkciya/ampermetry-voltmetry",
  "/produkciya/bolty-gayki-shayby-din",
  "/produkciya/khomuty-neylonovye",
] as const;
export type TranslatedPath = (typeof translatedPaths)[number];

export function localeFromPath(pathname: string): Locale {
  const prefix = pathname.split("/")[1];
  return prefix === "kk" || prefix === "en" ? prefix : defaultLocale;
}

/** URL of a translated page in the given language. */
export function localePath(path: TranslatedPath, locale: Locale): string {
  if (locale === defaultLocale) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Same page in the other language, or that language's homepage when there is no translation. */
export function switchPath(pathname: string, to: Locale): string {
  const from = localeFromPath(pathname);
  if (from === to) return pathname;
  const ru = from === defaultLocale ? pathname : pathname.slice(from.length + 1) || "/";
  return localePath(translatedPaths.find((path) => path === ru) ?? "/", to);
}

export function isTranslatedPath(path: string): path is TranslatedPath {
  return (translatedPaths as readonly string[]).includes(path);
}

/** `alternates` metadata: canonical for this language plus hreflang links between all of them. */
export function translatedAlternates(path: TranslatedPath, locale: Locale) {
  return {
    canonical: localePath(path, locale),
    languages: {
      ...Object.fromEntries(locales.map((item) => [item, localePath(path, item)])),
      "x-default": path,
    },
  };
}
