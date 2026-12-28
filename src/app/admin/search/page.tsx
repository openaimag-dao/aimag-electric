import { requireStaffPage } from "@/lib/security/rbac";
import { AdminPageHeader } from "@/components/admin/page-header";
import { SearchSettings } from "@/components/admin/search/search-settings";
import { prisma } from "@/lib/prisma";
import { tableSelfHeal } from "@/lib/db-self-heal";
import { REVIEW_FLAG_DDL } from "@/lib/review-flag-ddl";
import { searchSynonymRepository } from "@/server/repositories/search-synonym-repository";
import { searchLogRepository } from "@/server/repositories/search-log-repository";
import { getSearchIndex } from "@/server/services/search-service";
import { search } from "@/lib/search/engine";
import { groupZeroSearches } from "@/lib/admin/zero-searches";

export const dynamic = "force-dynamic";

/** Same no-migration-history situation as SearchLog: create the table on first use. */
const withFlags = tableSelfHeal(REVIEW_FLAG_DDL);

export default async function AdminSearchPage() {
  await requireStaffPage();
  const [groups, zero, flags] = await Promise.all([
    searchSynonymRepository.listGroups(),
    searchLogRepository.recentZeroResults(500).catch(() => []),
    withFlags(() =>
      prisma.productReviewFlag.findMany({
        where: { resolvedAt: null },
        orderBy: { createdAt: "desc" },
        take: 300,
        select: {
          id: true,
          rule: true,
          message: true,
          product: { select: { id: true, sku: true, title: true, slug: true } },
        },
      })
    ).catch(() => []),
  ]);

  // Re-run each query against today's catalog: many old «nothing found»
  // searches are answered now (new products, synonyms, search fixes), and
  // only the ones still empty are real assortment gaps.
  const zeroGroups = groupZeroSearches(zero).slice(0, 150);
  const index = zeroGroups.length ? await getSearchIndex().catch(() => null) : null;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Поиск и качество данных"
        description="Синонимы поиска, запросы без результатов, товары на проверке и пересчёт типов для фильтров."
      />
      <SearchSettings
        synonymsText={groups.map((g) => g.phrases.join(", ")).join("\n")}
        zeroResults={zeroGroups.map((g) => ({
          query: g.query,
          count: g.count,
          page: g.page,
          lastAt: g.lastAt.toISOString(),
          nowFound: index ? search(index, g.query.slice(0, 100)).ids.length : null,
        }))}
        flags={flags.map((f) => ({
          id: f.id,
          rule: f.rule,
          message: f.message,
          sku: f.product.sku,
          title: f.product.title,
          productId: f.product.id,
          slug: f.product.slug,
        }))}
      />
    </div>
  );
}
