import { requireStaffPage } from "@/lib/security/rbac";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PricesManager, type PriceListRow } from "@/components/admin/prices/prices-manager";
import { priceAdminRepository } from "@/server/repositories/admin";
import { adminService } from "@/server/services/admin-service";
import { tiynToTenge } from "@/lib/money";

import { ADMIN_SERVER_TABLE_PAGE_SIZE, parseAdminTableQuery } from "@/lib/admin/table-url";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function AdminPricesPage({ searchParams }: PageProps) {
  await requireStaffPage();
  const query = parseAdminTableQuery(
    new URLSearchParams((await searchParams) as Record<string, string>)
  );
  const [{ rows, total }, refs] = await Promise.all([
    priceAdminRepository.listPage({ ...query, pageSize: ADMIN_SERVER_TABLE_PAGE_SIZE }),
    adminService.refs(),
  ]);

  const data: PriceListRow[] = rows.map((p) => ({
    id: p.id,
    productId: p.productId,
    kind: p.kind,
    amountTenge: p.amount === null ? "" : tiynToTenge(p.amount),
    minQty: p.minQty,
    productTitle: p.product.title,
    productSku: p.product.sku,
    unit: p.product.unit,
  }));

  const products = refs.products.map((p) => ({ id: p.id, label: `${p.title} (${p.sku})` }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Цены"
        description="Базовые, оптовые и акционные цены. Хранятся в тиынах, отображаются в тенге."
      />
      <PricesManager
        rows={data}
        total={total}
        page={query.page}
        pageCount={Math.max(1, Math.ceil(total / ADMIN_SERVER_TABLE_PAGE_SIZE))}
        products={products}
      />
    </div>
  );
}
