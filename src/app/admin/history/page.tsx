import Link from "next/link";

import { HistoryManager } from "@/components/admin/history/history-manager";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PricingNotReady } from "@/components/admin/pricing-not-ready";
import { Button } from "@/components/ui/button";
import { ADMIN_SERVER_TABLE_PAGE_SIZE, parseAdminTableQuery } from "@/lib/admin/table-url";
import { requireStaffPage } from "@/lib/security/rbac";
import { priceHistoryRepository } from "@/server/services/price-history";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function AdminHistoryPage({ searchParams }: PageProps) {
  await requireStaffPage();
  const params = await searchParams;
  const view = params.view === "stock" ? "stock" : "prices";
  const query = parseAdminTableQuery(new URLSearchParams(params as Record<string, string>));
  const [data, bulkRuns] = await Promise.all([
    priceHistoryRepository.page(view, { ...query, pageSize: ADMIN_SERVER_TABLE_PAGE_SIZE }),
    priceHistoryRepository.bulkRuns(),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="История цен и остатков"
        description="Кто, когда и на сколько изменил цену или остаток. Ведётся с момента включения."
        action={
          <div className="flex gap-2">
            <Button asChild variant={view === "prices" ? "signal" : "outline"} size="sm">
              <Link href="/admin/history">Цены</Link>
            </Button>
            <Button asChild variant={view === "stock" ? "signal" : "outline"} size="sm">
              <Link href="/admin/history?view=stock">Остатки</Link>
            </Button>
          </div>
        }
      />
      {data ? (
        <HistoryManager
          key={view}
          view={view}
          rows={data.rows}
          total={data.total}
          page={query.page}
          pageCount={Math.max(1, Math.ceil(data.total / ADMIN_SERVER_TABLE_PAGE_SIZE))}
          bulkRuns={view === "prices" ? bulkRuns : []}
        />
      ) : (
        <PricingNotReady />
      )}
    </div>
  );
}
