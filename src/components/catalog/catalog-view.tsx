"use client";

import * as React from "react";

import { activeFilterCount, type CatalogFacets } from "@/lib/catalog";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { useCatalogLayout } from "@/hooks/use-catalog-layout";
import { cn } from "@/lib/utils";
import { logCatalogSearch } from "@/server/actions/search-actions";
import { track } from "@/lib/analytics";
import { getProductsByIds } from "@/server/actions/product-lookup-actions";
import { loadCatalogPage } from "@/server/actions/catalog-page-actions";
import { filtersToParams } from "@/lib/catalog-url";
import { translateKazakh } from "@/lib/search/kazakh";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pluralGoods } from "@/lib/plural";
import { FilterSidebar } from "@/components/catalog/filter-sidebar";
import { MobileFilterDrawer } from "@/components/catalog/mobile-filter-drawer";
import { LayoutToggle } from "@/components/catalog/layout-toggle";
import { QuickPicks } from "@/components/catalog/quick-picks";
import { SortSelect } from "@/components/catalog/sort-select";
import { ActiveFilterChips } from "@/components/catalog/active-filter-chips";
import { ProductCard } from "@/components/catalog/product-card";
import { CatalogPagination } from "@/components/catalog/catalog-pagination";
import { CatalogEmptyState } from "@/components/catalog/empty-state";
import { BackToTop } from "@/components/common/back-to-top";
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
  /** False when `similar` is the most popular products rather than ones related to the query. */
  similarRelated?: boolean;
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
  similarRelated,
  afterFirstRow,
}: CatalogViewProps) {
  const { filters } = useCatalogFilters();
  const [layout, setLayout] = useCatalogLayout();
  const activeCount = activeFilterCount(filters);

  // "Показать ещё": later pages appended in place. Any new server result
  // (filters, sort, page link) starts over from that result.
  const [extra, setExtra] = React.useState<{
    base: CatalogProduct[];
    items: CatalogProduct[];
    page: number;
  }>({ base: items, items: [], page });
  const more = extra.base === items ? extra : { base: items, items: [], page };
  const loadedPage = more.page;
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [loadError, setLoadError] = React.useState(false);
  const loadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    setLoadError(false);
    try {
      const query = filtersToParams({ ...filters, page: 1 }).toString();
      const res = await loadCatalogPage(query, loadedPage + 1);
      if (res.items.length === 0) throw new Error("empty page");
      setExtra({ base: items, items: [...more.items, ...res.items], page: res.page });
    } catch {
      setLoadError(true);
    } finally {
      setLoadingMore(false);
    }
  };
  const allItems = React.useMemo(
    () => (more.items.length ? [...items, ...more.items] : items),
    [items, more.items]
  );

  // A logged-in company member's negotiated CompanyPrice isn't part of the
  // catalog listing query, so resolve it client-side for just the current
  // page's ids, reusing the same lookup /compare uses.
  // Looked up per page-sized batch (the lookup caps ids per call); already-resolved ids are skipped.
  const visibleIds = React.useMemo(() => allItems.map((p) => p.id), [allItems]);
  const [companyPrices, setCompanyPrices] = React.useState<Map<string, number | null>>(new Map());
  const requestedRef = React.useRef(new Set<string>());
  React.useEffect(() => {
    const pending = visibleIds.filter((id) => !requestedRef.current.has(id));
    pending.forEach((id) => requestedRef.current.add(id));
    // No cancellation: results are keyed by id, so a late answer is still correct.
    for (let i = 0; i < pending.length; i += PAGE_SIZE) {
      getProductsByIds(pending.slice(i, i + PAGE_SIZE))
        .then((rows) => {
          if (rows.length === 0) return;
          setCompanyPrices((prev) => {
            const next = new Map(prev);
            for (const row of rows) next.set(row.id, row.companyPriceTenge ?? null);
            return next;
          });
        })
        .catch(() => undefined);
    }
  }, [visibleIds]);
  const displayItems = React.useMemo(
    () =>
      allItems.map((p) =>
        companyPrices.has(p.id) ? { ...p, companyPriceTenge: companyPrices.get(p.id) } : p
      ),
    [allItems, companyPrices]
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
  const to = Math.min(loadedPage * PAGE_SIZE, total);
  const remaining = total - to;

  const counter =
    total > 0 ? (
      <>
        Показано{" "}
        <span className="font-semibold text-primary">
          {from}–{to}
        </span>{" "}
        из <span className="font-semibold text-primary">{total}</span>
      </>
    ) : (
      "Нет позиций"
    );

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

        <p className="mb-2 text-sm text-muted-foreground sm:hidden">
          {total > 0 ? (
            <>
              <span className="font-semibold text-primary">
                {from}–{to}
              </span>{" "}
              из <span className="font-semibold text-primary">{total}</span> {pluralGoods(total)}
            </>
          ) : (
            "Нет позиций"
          )}
        </p>

        {/* Toolbar — on phones it stays pinned under the header while scrolling,
            so filters and sorting are one tap away from anywhere in the list. */}
        <div className="sticky top-[var(--header-h,7.25rem)] z-30 -mx-6 flex flex-col gap-2 border-b border-border bg-background/95 px-6 py-2 backdrop-blur sm:static sm:mx-0 sm:flex-row-reverse sm:items-center sm:justify-between sm:rounded-xl sm:border sm:bg-card sm:p-4">
          <div className="flex min-w-0 items-center gap-2">
            <MobileFilterDrawer facets={facets} activeCount={activeCount} total={total} />
            <SortSelect />
            <LayoutToggle value={layout} onChange={setLayout} />
          </div>
          <p className="hidden text-sm text-muted-foreground sm:block">{counter}</p>
        </div>

        {correctedQuery && filters.q.trim() && (
          <p
            role="status"
            className="mt-4 rounded-lg border border-signal/40 bg-signal/10 px-4 py-2.5 text-sm text-primary"
          >
            {translateKazakh(filters.q) ? (
              <span lang="kk">
                «{filters.q.trim()}» сұрауы бойынша «
                <span className="font-semibold">{correctedQuery}</span>» нәтижелері көрсетілген.
              </span>
            ) : (
              <>
                По запросу «{filters.q.trim()}» ничего не нашлось. Показаны результаты по запросу «
                <span className="font-semibold">{correctedQuery}</span>».
              </>
            )}
          </p>
        )}

        {/* Active chips */}
        <div className="mt-3 sm:mt-4">
          <ActiveFilterChips facets={facets} />
        </div>

        {/* Grid */}
        {items.length === 0 ? (
          <div className="mt-6">
            <CatalogEmptyState similar={similar} related={similarRelated} />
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

            {loadedPage < pageCount && (
              <div className="mt-8 flex flex-col items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto sm:min-w-72"
                  onClick={loadMore}
                  disabled={loadingMore}
                >
                  {loadingMore && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  Показать ещё {Math.min(PAGE_SIZE, remaining)}{" "}
                  {pluralGoods(Math.min(PAGE_SIZE, remaining))}
                </Button>
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  {loadError
                    ? "Не удалось загрузить — попробуйте ещё раз"
                    : `Загружено ${to} из ${total}`}
                </p>
              </div>
            )}

            <div className="mt-6">
              <CatalogPagination page={loadedPage} pageCount={pageCount} />
            </div>
            <BackToTop />
          </>
        )}
      </div>
    </div>
  );
}
