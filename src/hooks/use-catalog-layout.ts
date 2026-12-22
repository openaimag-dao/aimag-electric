"use client";

import * as React from "react";

export type CatalogLayout = "grid" | "list";

const STORAGE_KEY = "aimag:catalog-layout";

/** Buyer's tile/list choice, remembered in this browser. Starts as "grid" so server and client markup match. */
export function useCatalogLayout() {
  const [layout, setLayout] = React.useState<CatalogLayout>("grid");

  React.useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "list") setLayout("list");
    } catch {
      /* storage blocked — keep the default */
    }
  }, []);

  const change = React.useCallback((next: CatalogLayout) => {
    setLayout(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage blocked — the choice lasts until reload */
    }
  }, []);

  return [layout, change] as const;
}
