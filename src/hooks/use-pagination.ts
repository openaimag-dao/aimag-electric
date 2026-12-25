"use client";

import * as React from "react";

export const ADMIN_TABLE_PAGE_SIZE = 50;

/** The page actually shown (clamped to 1..pageCount) and its rows. */
export function pageSlice<T>(items: T[], page: number, pageSize = ADMIN_TABLE_PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  return {
    page: current,
    pageCount,
    pageItems: items.slice((current - 1) * pageSize, current * pageSize),
  };
}

/**
 * Client-side paging for admin tables that receive their whole row set.
 * Rendering thousands of rows at once (prices, product photos, attribute
 * values — 2–4 thousand each) made those pages 200 000 px tall and slow to
 * open and scroll. Goes back to page 1 whenever `resetKey` (the search query,
 * a filter) changes, and clamps the page when the list shrinks.
 */
export function usePagination<T>(items: T[], resetKey: unknown, pageSize = ADMIN_TABLE_PAGE_SIZE) {
  const [page, setPage] = React.useState(1);

  const [lastKey, setLastKey] = React.useState(resetKey);
  if (!Object.is(lastKey, resetKey)) {
    setLastKey(resetKey);
    setPage(1);
  }

  const slice = React.useMemo(() => pageSlice(items, page, pageSize), [items, page, pageSize]);
  return { ...slice, setPage };
}
