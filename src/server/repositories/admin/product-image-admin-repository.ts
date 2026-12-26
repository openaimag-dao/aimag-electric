import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { searchWords } from "@/lib/admin/table-url";

const include = {
  product: { select: { id: true, title: true, sku: true } },
} satisfies Prisma.ProductImageInclude;

export const productImageAdminRepository = {
  list() {
    return prisma.productImage.findMany({
      orderBy: [{ productId: "asc" }, { order: "asc" }],
      include,
    });
  },
  /** One page, searched by product title/SKU (every word must match). */
  async listPage({ q, page, pageSize }: { q: string; page: number; pageSize: number }) {
    const where: Prisma.ProductImageWhereInput = {
      AND: searchWords(q).map((w) => ({
        product: {
          OR: [
            { title: { contains: w, mode: "insensitive" } },
            { sku: { contains: w, mode: "insensitive" } },
          ],
        },
      })),
    };
    const [rows, total] = await Promise.all([
      prisma.productImage.findMany({
        where,
        orderBy: [{ productId: "asc" }, { order: "asc" }, { id: "asc" }],
        include,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.productImage.count({ where }),
    ]);
    return { rows, total };
  },
  byId(id: string) {
    return prisma.productImage.findUnique({ where: { id }, include });
  },
  listForProduct(productId: string) {
    return prisma.productImage.findMany({ where: { productId }, orderBy: { order: "asc" } });
  },
  create(data: Prisma.ProductImageCreateInput) {
    return prisma.productImage.create({ data });
  },
  update(id: string, data: Prisma.ProductImageUpdateInput) {
    return prisma.productImage.update({ where: { id }, data });
  },
  remove(id: string) {
    return prisma.productImage.delete({ where: { id } });
  },
};

export type ProductImageAdminRow = Prisma.ProductImageGetPayload<{ include: typeof include }>;
