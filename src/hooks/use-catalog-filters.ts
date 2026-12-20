"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import type { CatalogFilters } from "@/types/catalog";
import { parseFilters, filtersToParams } from "@/lib/catalog-url";
import { track } from "@/lib/analytics";

type Updater = (prev: CatalogFilters) => CatalogFilters;

/**
 * Reads catalog filters from the URL and writes them back — the URL is the
 * single source of truth, so any catalog view is shareable and bookmarkable.
 * Mutating filters (except paging/sort) resets the page to 1.
 */
export function useCatalogFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = React.useMemo(
    () => parseFilters(new URLSearchParams(searchParams.toString())),
    [searchParams]
  );

  // Navigation runs in a transition so the UI can show that results are loading.
  const [isPending, startTransition] = React.useTransition();

  const commit = React.useCallback(
    (next: CatalogFilters) => {
      const qs = filtersToParams(next).toString();
      startTransition(() => {
        router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [router, pathname]
  );

  const update = React.useCallback(
    (updater: Updater, opts?: { keepPage?: boolean }) => {
      const next = updater(filters);
      if (next.sort !== filters.sort) track("sort_change", { sort: next.sort });
      else track("catalog_filter_apply");
      if (!opts?.keepPage) next.page = 1;
      commit(next);
    },
    [filters, commit]
  );

  /** Toggle a value inside an array-typed facet. */
  const toggle = React.useCallback(
    <K extends "categories" | "manufacturers" | "materials">(key: K, value: string) => {
      update((prev) => {
        const set = new Set(prev[key]);
        set.has(value) ? set.delete(value) : set.add(value);
        return { ...prev, [key]: Array.from(set) };
      });
    },
    [update]
  );

  const toggleNum = React.useCallback(
    (key: "cores" | "crossSections" | "voltages", value: number) => {
      update((prev) => {
        const set = new Set(prev[key]);
        set.has(value) ? set.delete(value) : set.add(value);
        return { ...prev, [key]: Array.from(set) };
      });
    },
    [update]
  );

  /** Toggle a value inside a dynamic (per-attribute) facet. */
  const toggleAttr = React.useCallback(
    (key: string, value: string) => {
      update((prev) => {
        const set = new Set(prev.attrs[key] ?? []);
        set.has(value) ? set.delete(value) : set.add(value);
        return { ...prev, attrs: { ...prev.attrs, [key]: Array.from(set) } };
      });
    },
    [update]
  );

  /**
   * Categories are single-select: picking one replaces the previous choice,
   * picking the active one again clears it. Attribute filters belong to the old
   * category (сечение, жилы, напряжение…), so they are dropped on switch; the
   * search text, "only in stock" and sort carry over.
   */
  const selectCategory = React.useCallback(
    (value: string | null) => {
      update((prev) => {
        const isSame =
          value !== null && prev.categories.length === 1 && prev.categories[0] === value;
        const nextCategories = value === null || isSame ? [] : [value];
        return {
          ...prev,
          categories: nextCategories,
          manufacturers: [],
          materials: [],
          cores: [],
          crossSections: [],
          voltages: [],
          attrs: {},
          priceMin: null,
          priceMax: null,
        };
      });
    },
    [update]
  );

  return { filters, update, toggle, toggleNum, toggleAttr, selectCategory, commit, isPending };
}
