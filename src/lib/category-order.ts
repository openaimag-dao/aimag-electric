/**
 * The one ordering of catalog categories shown to customers — header mega
 * menu, mobile catalog drawer and the catalog's category filter all use it,
 * so the lists always read the same top to bottom. Alphabetical (Russian
 * collation): Category.order is not maintained (0 for most rows in
 * production), so it can't define a meaningful order.
 */
export function compareCategoryTitles(a: string, b: string): number {
  return a.localeCompare(b, "ru", { numeric: true });
}

export function sortCategories<T extends { title: string }>(categories: T[]): T[] {
  return [...categories].sort((a, b) => compareCategoryTitles(a.title, b.title));
}
