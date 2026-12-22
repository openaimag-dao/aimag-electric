"use client";

import * as React from "react";

import { activeFilterCount, type CatalogFacets } from "@/lib/catalog";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { useCatalogLayout } from "@/hooks/use-catalog-layout";
import { cn } from "@/lib/utils";
import { logCatalogSearch } from "@/server/actions/search-actions";
import { track } from "@/lib/analytics";
import { getProductsByIds } from "@/server/actions/product-lookup-actions";
import { FilterSidebar } from "@/components/catalog/filter-sidebar";
import { MobileFilterDrawer } from "@/components/catalog/mobile-filter-drawer";
import { LayoutToggle } from "@/components/catalog/layout-toggle";
import { QuickPicks } from "@/components/catalog/quick-picks";
import { SortSelect } from "@/components/catalog/sort-select";
import { ActiveFilterChips } from "@/components/catalog/active-filter-chips";
import { ProductCard } from "@/components/catalog/product-card";
import { CatalogPagination } from "@/components/catalog/catalog-pagination";
import { CatalogEmptyState } from "@/components/catalog/empty-state";
import { PAGE_SIZE } from "@/config/catalog-sort";
import type { CatalogProduct } from "@/types/catalog";

interface CatalogViewProps {
  /** Already the current page's items — filtering/sorting/pagination happened server-side (see catalog-service.query). */
  items: CatalogProduct[];
  total: number;
  page: number;
  pageCount: number;
  facets: CatalogFacets;
  /** Results are for this corrected query (layout switch / transliteration). */
  correctedQuery?: string | null;
  /** "Возможно, вы искали…" for an empty search. */
  similar?: CatalogProduct[];
  /** Secondary content (buying guides, "help me choose") placed under the first row of products. */
  afterFirstRow?: React.ReactNode;
}

export function CatalogView({
  items,
  total,
  page,
  pageCount,
  facets,
  correctedQuery,
  similar,
  afterFirstRow,
}: CatalogViewProps) {
  const { filters } = useCatalogFilters();
  const [layout, setLayout] = useCatalogLayout();
  const activeCount = activeFilterCount(filters);

  // A logged-in company member's negotiated CompanyPrice isn't part of the
  // catalog listing query, so resolve it client-side for just the current
  // page's ids, reusing the same lookup /compare uses.
  const visibleIds = React.useMemo(() => items.map((p) => p.id), [items]);
  const [companyPrices, setCompanyPrices] = React.useState<Map<string, number | null>>(new Map());
  React.useEffect(() => {
    if (visibleIds.length === 0) return;
    let cancelled = false;
    getProductsByIds(visibleIds).then((rows) => {
      if (cancelled) return;
      setCompanyPrices((prev) => {
        const next = new Map(prev);
        for (const row of rows) next.set(row.id, row.companyPriceTenge ?? null);
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [visibleIds]);
  const displayItems = React.useMemo(
    () =>
      items.map((p) =>
        companyPrices.has(p.id) ? { ...p, companyPriceTenge: companyPrices.get(p.id) } : p
      ),
    [items, companyPrices]
  );

  // Log once per query and scope, not once per filter or page change. Removing
  // facets must record the full-catalog result separately from a restricted search.
  const hasSearchFilters = activeFilterCount({ ...filters, q: "" }) > 0;
  const loggedQueryRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    const q = filters.q.trim();
    if (!q) {
      loggedQueryRef.current = null;
      return;
    }
    const key = JSON.stringify([q, hasSearchFilters]);
    if (loggedQueryRef.current === key) return;
    loggedQueryRef.current = key;
    // Page where the query was typed (header search on any page) — falls back to the catalog itself.
    let source = "/catalog";
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.origin === window.location.origin) source = ref.pathname + ref.search;
    } catch {
      /* ignore malformed referrer */
    }
    void logCatalogSearch(q, total, hasSearchFilters, source).catch(() => undefined);
    // GA4 recommended "search" event uses search_term; Metrika gets the same params.
    track("search", { search_term: q, query: q, results: total });
  }, [filters.q, hasSearchFilters, total]);

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overscroll-contain rounded-xl [scrollbar-width:thin]">
          <FilterSidebar facets={facets} />
        </div>
      </aside>

      {/* Results */}
      <div className="min-w-0">
        <QuickPicks facets={facets} />

        {/* Toolbar */}
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3 sm:flex-row-reverse sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-2">
            <MobileFilterDrawer facets={facets} activeCount={activeCount} total={total} />
            <SortSelect />
            <LayoutToggle value={layout} onChange={setLayout} />
          </div>
          <p className="text-sm text-muted-foreground">
            {total > 0 ? (
              <>
                Показано{" "}
                <span className="font-semibold text-primary">
                  {from}–{to}
                </span>{" "}
                из <span className="font-semibold text-primary">{total}</span>
              </>
            ) : (
              "Нет позиций"
            )}
          </p>
        </div>

        {correctedQuery && filters.q.trim() && (
          <p
            role="status"
            className="mt-4 rounded-lg border border-signal/40 bg-signal/10 px-4 py-2.5 text-sm text-primary"
          >
            По запросу «{filters.q.trim()}» ничего не нашлось. Показаны результаты по запросу «
            <span className="font-semibold">{correctedQuery}</span>».
          </p>
        )}

        {/* Active chips */}
        <div className="mt-4">
          <ActiveFilterChips facets={facets} />
        </div>

        {/* Grid */}
        {items.length === 0 ? (
          <div className="mt-6">
            <CatalogEmptyState similar={similar} />
          </div>
        ) : (
          <>
            <div
              className={cn(
                "mt-4 grid grid-cols-1 gap-3 sm:mt-6",
                layout === "grid" && "sm:grid-cols-2 sm:gap-5 xl:grid-cols-3"
              )}
            >
              {displayItems.map((product, i) => (
                <React.Fragment key={product.id}>
                  <ProductCard product={product} priority={i === 0} layout={layout} />
                  {afterFirstRow && i === Math.min(2, displayItems.length - 1) && (
                    <div className="col-span-full">{afterFirstRow}</div>
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className="mt-10">
              <CatalogPagination page={page} pageCount={pageCount} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
