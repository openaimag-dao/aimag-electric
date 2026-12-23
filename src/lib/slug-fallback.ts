/**
 * Where an unknown product URL should go instead of a bare 404: a catalog
 * search built from the words of its slug ("kabel-avvg-2-2-5" → "kabel avvg",
 * which the search reads as «кабель аввг»). Numbers are dropped — the slug
 * lost the "×" and decimal comma of the size, so "2 2 5" would match nothing.
 * Returns null when the slug has no usable word (random ids, probes).
 */
export function slugSearchQuery(slug: string): string | null {
  const words = decodeURIComponent(slug)
    .toLowerCase()
    .split(/[^a-zа-яё0-9]+/i)
    .filter((w) => w.length >= 2 && !/\d/.test(w))
    .slice(0, 4);
  return words.length ? words.join(" ") : null;
}

export function catalogSearchHref(query: string): string {
  return `/catalog?${new URLSearchParams({ q: query })}`;
}
