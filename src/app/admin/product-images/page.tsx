import { requireStaffPage } from "@/lib/security/rbac";
import { AdminPageHeader } from "@/components/admin/page-header";
import {
  ProductImagesManager,
  type ProductImageListRow,
} from "@/components/admin/product-images/product-images-manager";
import { productImageAdminRepository } from "@/server/repositories/admin";
import { adminService } from "@/server/services/admin-service";

import { ADMIN_SERVER_TABLE_PAGE_SIZE, parseAdminTableQuery } from "@/lib/admin/table-url";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function AdminProductImagesPage({ searchParams }: PageProps) {
  await requireStaffPage();
  const query = parseAdminTableQuery(
    new URLSearchParams((await searchParams) as Record<string, string>)
  );
  const [{ rows, total }, refs] = await Promise.all([
    productImageAdminRepository.listPage({ ...query, pageSize: ADMIN_SERVER_TABLE_PAGE_SIZE }),
    adminService.refs(),
  ]);

  const data: ProductImageListRow[] = rows.map((img) => ({
    id: img.id,
    productId: img.productId,
    url: img.url ?? "",
    alt: img.alt,
    order: img.order,
    productTitle: img.product.title,
    productSku: img.product.sku,
  }));

  const products = refs.products.map((p) => ({ id: p.id, label: `${p.title} (${p.sku})` }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Фото товаров"
        description="Фотографии по товарам. Первое по порядку (0) — главное фото на карточке и странице товара."
      />
      <ProductImagesManager
        rows={data}
        total={total}
        page={query.page}
        pageCount={Math.max(1, Math.ceil(total / ADMIN_SERVER_TABLE_PAGE_SIZE))}
        products={products}
      />
    </div>
  );
}
