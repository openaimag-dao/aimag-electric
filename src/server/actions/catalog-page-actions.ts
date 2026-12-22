"use server";

import { headers } from "next/headers";

import { catalogService } from "@/server/services/catalog-service";
import { rateLimit } from "@/lib/security/rate-limit";
import { searchParamsToFilters } from "@/lib/catalog-url";
import type { CatalogProduct } from "@/types/catalog";

/**
 * "Показать ещё": the next catalog page for the same filters as the URL
 * (passed as its query string), so the grid can grow in place instead of
 * sending the buyer to a new page and back to the top.
 */
export async function loadCatalogPage(
  query: unknown,
  page: unknown
): Promise<{ items: CatalogProduct[]; page: number; pageCount: number }> {
  const empty = { items: [], page: 1, pageCount: 1 };
  if (typeof query !== "string" || query.length > 2000) return empty;
  const n = Number(page);
  if (!Number.isInteger(n) || n < 2 || n > 1000) return empty;

  const hdrs = await headers();
  const ip =
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || hdrs.get("x-real-ip") || "unknown";
  if (!rateLimit(`catalog-more:${ip}`, 60, 60_000).ok) return empty;

  const sp = Object.fromEntries(new URLSearchParams(query));
  const filters = { ...searchParamsToFilters(sp), page: n };
  const result = await catalogService.query(filters);
  // query clamps an out-of-range page to the last one — never append it twice.
  if (result.page !== n) return { items: [], page: result.page, pageCount: result.pageCount };
  return { items: result.items, page: result.page, pageCount: result.pageCount };
}
