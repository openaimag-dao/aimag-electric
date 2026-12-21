import "server-only";

import { prisma } from "@/lib/prisma";
import { columnSelfHeal, tableSelfHeal } from "@/lib/db-self-heal";

const withTable = tableSelfHeal([
  `CREATE TABLE IF NOT EXISTS "SearchLog" (
    "id" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "resultCount" INTEGER,
    "productSlug" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SearchLog_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "SearchLog_query_idx" ON "SearchLog"("query")`,
  `CREATE INDEX IF NOT EXISTS "SearchLog_kind_idx" ON "SearchLog"("kind")`,
  `CREATE INDEX IF NOT EXISTS "SearchLog_createdAt_idx" ON "SearchLog"("createdAt")`,
]);
// Added Dec 2026: page the search was made on. Older deploys lack the column.
const withPage = columnSelfHeal(`ALTER TABLE "SearchLog" ADD COLUMN IF NOT EXISTS "page" TEXT`);

export interface TopQueryRow {
  query: string;
  count: number;
}

/**
 * Real, unfabricated search-demand log — see the SearchLog model comment in
 * schema.prisma. Writes are best-effort from the caller's point of view
 * (search-actions.ts swallows failures here so a logging hiccup never breaks
 * an actual search).
 */
export const searchLogRepository = {
  logSearch(
    query: string,
    resultCount: number,
    kind: "suggestion" | "search_submitted" | "search_filtered",
    page: string | null = null
  ) {
    return withTable(() =>
      withPage(() => prisma.searchLog.create({ data: { query, kind, resultCount, page } }))
    );
  },

  logClick(query: string, productSlug: string) {
    return withTable(() =>
      withPage(() => prisma.searchLog.create({ data: { query, kind: "click", productSlug } }))
    );
  },

  /** Recent confirmed searches that found nothing — the admin «Поиск без результатов» list. */
  async recentZeroResults(take = 200) {
    return withTable(() =>
      withPage(() =>
        prisma.searchLog.findMany({
          where: { kind: "search_submitted", resultCount: 0 },
          orderBy: { createdAt: "desc" },
          take,
          select: { id: true, query: true, page: true, createdAt: true },
        })
      )
    );
  },

  /** Confirmed catalog searches only; legacy mixed events and autocomplete are excluded. */
  async topQueries(days = 30, take = 10): Promise<TopQueryRow[]> {
    return withTable(async () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const rows = await prisma.searchLog.groupBy({
        by: ["query"],
        where: { kind: { in: ["search_submitted", "search_filtered"] }, createdAt: { gte: since } },
        _count: { _all: true },
        orderBy: { _count: { query: "desc" } },
        take,
      });
      return rows.map((r) => ({ query: r.query, count: r._count._all }));
    });
  },

  /** Full-catalog searches only: restrictive facets must not masquerade as missing assortment. */
  async topZeroResultQueries(days = 30, take = 10): Promise<TopQueryRow[]> {
    return withTable(async () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const rows = await prisma.searchLog.groupBy({
        by: ["query"],
        where: { kind: "search_submitted", resultCount: 0, createdAt: { gte: since } },
        _count: { _all: true },
        orderBy: { _count: { query: "desc" } },
        take,
      });
      return rows.map((r) => ({ query: r.query, count: r._count._all }));
    });
  },
};
