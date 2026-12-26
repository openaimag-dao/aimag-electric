/**
 * ?q=&page= for admin tables paged on the server (prices, product photos,
 * attribute values): the URL is the source of truth, so a page survives a
 * reload and can be shared, like the products table.
 */
export const ADMIN_SERVER_TABLE_PAGE_SIZE = 50;

export interface AdminTableQuery {
  q: string;
  page: number;
}

export function parseAdminTableQuery(params: URLSearchParams): AdminTableQuery {
  const pageRaw = Number(params.get("page"));
  return {
    q: (params.get("q") ?? "").trim().slice(0, 200),
    page:
      Number.isSafeInteger(pageRaw) &&
      pageRaw > 0 &&
      (pageRaw - 1) * ADMIN_SERVER_TABLE_PAGE_SIZE <= 2_147_483_647
        ? pageRaw
        : 1,
  };
}

export function adminTableQueryToParams(q: AdminTableQuery): URLSearchParams {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  if (q.page > 1) p.set("page", String(q.page));
  return p;
}

/** Words of the search, each of which must match somewhere (AND), at most 8. */
export function searchWords(q: string): string[] {
  return q.split(/\s+/).filter(Boolean).slice(0, 8);
}
