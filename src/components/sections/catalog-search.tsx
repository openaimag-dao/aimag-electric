"use client";

import { SearchBar } from "@/components/layout/search-bar";

/**
 * Prominent catalog search used in the hero — the same component (and the
 * same suggestions, keyboard handling and no-JS GET fallback) as the header
 * search, in a larger, higher-contrast style.
 */
export function CatalogSearch() {
  return (
    <SearchBar variant="hero" placeholder="Найти по каталогу: ВВГ 3×2,5, СИП-2, автомат 16А…" />
  );
}
