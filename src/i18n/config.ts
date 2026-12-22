export const locales = ["ru", "kk"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ru";

/** Request header the middleware sets on /kk pages so the root layout can render <html lang>. */
export const LOCALE_HEADER = "x-site-locale";

/** Russian paths that also exist in Kazakh under /kk. The URL is the only source of the language. */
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
] as const;
export type TranslatedPath = (typeof translatedPaths)[number];

export function localeFromPath(pathname: string): Locale {
  return pathname === "/kk" || pathname.startsWith("/kk/") ? "kk" : defaultLocale;
}

export function kkPath(path: TranslatedPath): string {
  return path === "/" ? "/kk" : `/kk${path}`;
}

/** Same page in the other language, or that language's homepage when there is no translation. */
export function switchPath(pathname: string, to: Locale): string {
  const ru = localeFromPath(pathname) === "kk" ? pathname.slice(3) || "/" : pathname;
  const translated = translatedPaths.find((path) => path === ru);
  if (to === "kk") return kkPath(translated ?? "/");
  return localeFromPath(pathname) === "ru" ? pathname : (translated ?? "/");
}

export function isTranslatedPath(path: string): path is TranslatedPath {
  return (translatedPaths as readonly string[]).includes(path);
}

/** `alternates` metadata: canonical for this language plus hreflang links both ways. */
export function translatedAlternates(path: TranslatedPath, locale: Locale) {
  return {
    canonical: locale === "kk" ? kkPath(path) : path,
    languages: { ru: path, kk: kkPath(path), "x-default": path },
  };
}
