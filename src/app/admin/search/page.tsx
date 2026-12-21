import { AdminPageHeader } from "@/components/admin/page-header";
import { SearchSettings } from "@/components/admin/search/search-settings";
import { prisma } from "@/lib/prisma";
import { tableSelfHeal } from "@/lib/db-self-heal";
import { REVIEW_FLAG_DDL } from "@/lib/review-flag-ddl";
import { searchSynonymRepository } from "@/server/repositories/search-synonym-repository";
import { searchLogRepository } from "@/server/repositories/search-log-repository";

export const dynamic = "force-dynamic";

/** Same no-migration-history situation as SearchLog: create the table on first use. */
const withFlags = tableSelfHeal(REVIEW_FLAG_DDL);

export default async function AdminSearchPage() {
  const [groups, zero, flags] = await Promise.all([
    searchSynonymRepository.listGroups(),
    searchLogRepository.recentZeroResults(200).catch(() => []),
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

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Поиск и качество данных"
        description="Синонимы поиска, запросы без результатов, товары на проверке и пересчёт типов для фильтров."
      />
      <SearchSettings
        synonymsText={groups.map((g) => g.phrases.join(", ")).join("\n")}
        zeroResults={zero.map((z) => ({
          id: z.id,
          query: z.query,
          page: z.page,
          createdAt: z.createdAt.toISOString(),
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
