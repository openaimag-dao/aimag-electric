"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { adminTableQueryToParams, parseAdminTableQuery } from "@/lib/admin/table-url";

/**
 * Search box and page of a server-paged admin table, kept in ?q=&page=.
 * Typing is debounced (no navigation per keystroke) and a new search goes
 * back to page 1.
 */
export function useAdminTableUrl() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = React.useMemo(
    () => parseAdminTableQuery(new URLSearchParams(searchParams.toString())),
    [searchParams]
  );

  const go = React.useCallback(
    (q: string, page: number) => {
      // Other parameters of the page (a tab, say) stay.
      const params = new URLSearchParams(searchParams.toString());
      params.delete("q");
      params.delete("page");
      adminTableQueryToParams({ q: q.trim(), page }).forEach((v, k) => params.set(k, v));
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  const [searchInput, setSearchInput] = React.useState(query.q);
  React.useEffect(() => setSearchInput(query.q), [query.q]);
  React.useEffect(() => {
    if (searchInput.trim() === query.q) return;
    const t = setTimeout(() => go(searchInput, 1), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run only when the typed text changes
  }, [searchInput]);

  const setPage = React.useCallback(
    (page: number) => {
      go(query.q, page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [go, query.q]
  );

  return { query, searchInput, setSearchInput, setPage };
}
