import { siteConfig } from "@/config/site";

/** Search engines cut titles at roughly this length. */
export const MAX_SEO_TITLE = 65;

/**
 * <title> of any other page. The root layout adds " · AIMAG ELECTRIC"; a title
 * that would be cut because of it goes without the shop name.
 */
export function pageTitle(title: string): string | { absolute: string } {
  return title.length + ` · ${siteConfig.name}`.length <= MAX_SEO_TITLE
    ? title
    : { absolute: title };
}

/**
 * <title> of a product page. City + "цена" match how buyers search («купить ВВГ
 * 3х1,5 Шымкент цена»), but catalog names are often long, so the suffix shrinks
 * until the whole title fits — the model name always stays complete and first.
 */
export function productSeoTitle(productTitle: string): string {
  const suffixes = [
    ` — купить в Шымкенте, цена · ${siteConfig.name}`,
    " — купить в Шымкенте, цена",
    " — цена в Шымкенте",
    " — цена",
  ];
  const suffix = suffixes.find((s) => productTitle.length + s.length <= MAX_SEO_TITLE) ?? "";
  return productTitle + suffix;
}

/**
 * ", Moeller" after the product name for the meta description — unless the
 * name already says it ("… Z-MS-16/3 Moeller, Moeller." read as a typo in
 * the search snippet) or the brand is the "Без бренда" placeholder.
 */
export function brandSuffix(productTitle: string, manufacturer: string | null | undefined): string {
  const brand = manufacturer?.trim();
  if (!brand || brand.toLowerCase() === "без бренда") return "";
  if (productTitle.toLowerCase().includes(brand.toLowerCase())) return "";
  return `, ${brand}`;
}
