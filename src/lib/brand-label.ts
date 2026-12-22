import { NO_BRAND } from "@/config/category-filters";

/** Brand to show next to a product, or null when the catalog only has the "Без бренда" placeholder. */
export function brandLabel(manufacturer: string | null | undefined): string | null {
  const name = manufacturer?.trim();
  return !name || name.toLowerCase() === NO_BRAND.toLowerCase() ? null : name;
}
