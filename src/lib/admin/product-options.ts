export interface ProductOption {
  id: string;
  label: string;
}

export const PRODUCT_OPTIONS_SHOWN = 100;

/** Lower case, and "3х2,5" / "3x2.5" / "3*2,5" written as "3×2,5" like the titles. */
function norm(s: string): string {
  return s.toLowerCase().replace(/(\d)\s*[xх*]\s*(?=\d)/g, "$1×");
}

/**
 * Options for the product dropdown in admin forms: the products whose
 * "Название (SKU)" holds every typed word, at most `limit` of them, with the
 * selected product always first so the form never loses it to the filter.
 */
export function filterProductOptions(
  products: ProductOption[],
  query: string,
  selectedId: string,
  limit = PRODUCT_OPTIONS_SHOWN
): { options: ProductOption[]; matched: number } {
  const words = norm(query).split(/\s+/).filter(Boolean);
  const hits = words.length
    ? products.filter((p) => {
        const label = norm(p.label);
        return words.every((w) => label.includes(w));
      })
    : products;
  const selected = selectedId ? products.find((p) => p.id === selectedId) : undefined;
  const shown = hits.filter((p) => p.id !== selectedId).slice(0, selected ? limit - 1 : limit);
  return { options: selected ? [selected, ...shown] : shown, matched: hits.length };
}
