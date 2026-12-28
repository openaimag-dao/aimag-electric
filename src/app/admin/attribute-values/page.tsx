import { requireStaffPage } from "@/lib/security/rbac";
import { AdminPageHeader } from "@/components/admin/page-header";
import {
  AttributeValuesManager,
  type AttributeValueListRow,
} from "@/components/admin/attribute-values/attribute-values-manager";
import { attributeValueAdminRepository } from "@/server/repositories/admin";
import { adminService } from "@/server/services/admin-service";

import { ADMIN_SERVER_TABLE_PAGE_SIZE, parseAdminTableQuery } from "@/lib/admin/table-url";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

function displayValue(row: {
  valueString: string | null;
  valueNumber: number | null;
  valueBool: boolean | null;
}) {
  if (row.valueNumber !== null) return String(row.valueNumber);
  if (row.valueBool !== null) return row.valueBool ? "Да" : "Нет";
  return row.valueString ?? "";
}

export default async function AdminAttributeValuesPage({ searchParams }: PageProps) {
  await requireStaffPage();
  const query = parseAdminTableQuery(
    new URLSearchParams((await searchParams) as Record<string, string>)
  );
  const [{ rows, total }, refs] = await Promise.all([
    attributeValueAdminRepository.listPage({ ...query, pageSize: ADMIN_SERVER_TABLE_PAGE_SIZE }),
    adminService.refs(),
  ]);

  const data: AttributeValueListRow[] = rows.map((v) => ({
    id: v.id,
    productId: v.productId,
    attributeId: v.attributeId,
    value: displayValue(v),
    productTitle: v.product.title,
    productSku: v.product.sku,
    attributeName: v.attribute.name,
    attributeUnit: v.attribute.unit,
  }));

  const products = refs.products.map((p) => ({ id: p.id, label: `${p.title} (${p.sku})` }));
  const attributes = refs.attributes.map((a) => ({
    id: a.id,
    label: a.unit ? `${a.name} (${a.unit})` : a.name,
    unit: a.unit,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Значения характеристик"
        description="Значения атрибутов по товарам — их набор формирует фильтры каталога для каждой категории."
      />
      <AttributeValuesManager
        rows={data}
        total={total}
        page={query.page}
        pageCount={Math.max(1, Math.ceil(total / ADMIN_SERVER_TABLE_PAGE_SIZE))}
        products={products}
        attributes={attributes}
      />
    </div>
  );
}
