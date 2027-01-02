import "server-only";

import { landingForProduct } from "@/config/product-landings";
import { mergedCategorySlugs } from "@/config/category-merges";
import { cableFamilyPage } from "@/lib/product-family";
import { catalogSearchHref, slugSearchQuery } from "@/lib/slug-fallback";
import { productRepository } from "@/server/repositories";
import { landingService } from "@/server/services/landing-service";
import { resolveSearch } from "@/server/services/search-service";

/**
 * Where the address of a product that is no longer shown should lead, or null
 * for a plain 404. Search engines keep such addresses for months, and a search
 * that finds nothing is a dead end both for the visitor and for the crawler:
 *  - withdrawn product: the page of its group, else a search that has results,
 *    else its catalog section;
 *  - unknown address: a search for its words, only when that finds something.
 */
export async function missingProductTarget(slug: string): Promise<string | null> {
  const hidden = await productRepository.findHiddenBySlug(slug);
  if (!hidden) {
    const query = slugSearchQuery(slug);
    return query && (await resolveSearch(query)).ids.length ? catalogSearchHref(query) : null;
  }

  const category = mergedCategorySlugs[hidden.category.slug] ?? hidden.category.slug;
  const landing = landingForProduct(hidden.title, category);
  if (landing && (await landingService.live()).some(({ slug }) => slug === landing.slug)) {
    return `/produkciya/${landing.slug}`;
  }
  const family = cableFamilyPage(hidden.title, category);
  if (family) return family.href;

  // A corrected query kept only a part of the name ("М10"), so it may find unrelated goods.
  const found = await resolveSearch(hidden.title);
  if (found.ids.length && !found.correctedQuery) return catalogSearchHref(hidden.title);
  return (await productRepository.hasPublishedIn(category))
    ? `/catalog?cat=${category}`
    : "/catalog";
}
