"use client";

import { AdminPagination } from "@/components/admin/admin-pagination";

/**
 * Pager under a client-paged admin table: switching the page brings the
 * table header back into view instead of leaving the reader at the bottom.
 */
export function TablePager({
  page,
  pageCount,
  setPage,
}: {
  page: number;
  pageCount: number;
  setPage: (page: number) => void;
}) {
  return (
    <AdminPagination
      page={page}
      pageCount={pageCount}
      onPageChange={(p) => {
        setPage(p);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    />
  );
}
