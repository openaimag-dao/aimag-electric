import { AdminPageHeader } from "@/components/admin/page-header";
import { PricingNotReady } from "@/components/admin/pricing-not-ready";
import { SupplierPrices } from "@/components/admin/procurement/supplier-prices";
import { Suppliers } from "@/components/admin/procurement/suppliers";
import { ADMIN_SERVER_TABLE_PAGE_SIZE, parseAdminTableQuery } from "@/lib/admin/table-url";
import { requireStaffPage } from "@/lib/security/rbac";
import { procurementRepository } from "@/server/repositories/admin/procurement-repository";
import { adminService } from "@/server/services/admin-service";
import { pricingTablesReady } from "@/server/services/price-history";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function AdminProcurementPage({ searchParams }: PageProps) {
  const actor = await requireStaffPage();
  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Закупка"
        description="Поставщики и закупочные цены. По ним считается себестоимость и маржа. Изменяет администратор."
      />
      {(await pricingTablesReady()) ? (
        <Procurement canEdit={actor.role === "ADMIN"} params={await searchParams} />
      ) : (
        <PricingNotReady />
      )}
    </div>
  );
}

async function Procurement({
  canEdit,
  params,
}: {
  canEdit: boolean;
  params: Record<string, string | undefined>;
}) {
  const query = parseAdminTableQuery(new URLSearchParams(params as Record<string, string>));
  const [suppliers, prices, refs] = await Promise.all([
    procurementRepository.suppliers(),
    procurementRepository.pricePage({ ...query, pageSize: ADMIN_SERVER_TABLE_PAGE_SIZE }),
    canEdit ? adminService.refs() : null,
  ]);
  return (
    <>
      <Suppliers
        canEdit={canEdit}
        rows={suppliers.map(({ createdAt: _c, updatedAt: _u, _count, ...s }) => ({
          ...s,
          priceCount: _count.prices,
        }))}
      />
      <SupplierPrices
        canEdit={canEdit}
        rows={prices.rows.map((p) => ({
          id: p.id,
          supplier: p.supplier.name,
          supplierVatPayer: p.supplier.vatPayer,
          productTitle: p.product.title,
          productSku: p.product.sku,
          unit: p.product.unit,
          amountTiyn: p.amountTiyn,
          extraTiyn: p.extraTiyn,
          vatIncluded: p.vatIncluded,
          validFrom: p.validFrom.toISOString(),
          actor: p.actorEmail,
        }))}
        total={prices.total}
        page={query.page}
        pageCount={Math.max(1, Math.ceil(prices.total / ADMIN_SERVER_TABLE_PAGE_SIZE))}
        suppliers={suppliers.filter((s) => s.active).map((s) => ({ id: s.id, label: s.name }))}
        products={(refs?.products ?? []).map((p) => ({ id: p.id, label: `${p.title} (${p.sku})` }))}
      />
    </>
  );
}
