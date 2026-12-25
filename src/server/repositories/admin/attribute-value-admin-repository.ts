import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { searchWords } from "@/lib/admin/table-url";

const include = {
  product: { select: { id: true, title: true, sku: true } },
  attribute: { select: { id: true, key: true, name: true, unit: true, type: true } },
} satisfies Prisma.AttributeValueInclude;

export const attributeValueAdminRepository = {
  list() {
    return prisma.attributeValue.findMany({
      orderBy: [{ product: { title: "asc" } }, { attribute: { order: "asc" } }],
      include,
    });
  },
  /** One page, searched by product title/SKU, attribute name or text value (every word must match). */
  async listPage({ q, page, pageSize }: { q: string; page: number; pageSize: number }) {
    const where: Prisma.AttributeValueWhereInput = {
      AND: searchWords(q).map((w) => ({
        OR: [
          { product: { title: { contains: w, mode: "insensitive" } } },
          { product: { sku: { contains: w, mode: "insensitive" } } },
          { attribute: { name: { contains: w, mode: "insensitive" } } },
          { valueString: { contains: w, mode: "insensitive" } },
        ],
      })),
    };
    const [rows, total] = await Promise.all([
      prisma.attributeValue.findMany({
        where,
        orderBy: [{ product: { title: "asc" } }, { attribute: { order: "asc" } }, { id: "asc" }],
        include,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.attributeValue.count({ where }),
    ]);
    return { rows, total };
  },
  byId(id: string) {
    return prisma.attributeValue.findUnique({ where: { id }, include });
  },
  create(data: Prisma.AttributeValueCreateInput) {
    return prisma.attributeValue.create({ data });
  },
  update(id: string, data: Prisma.AttributeValueUpdateInput) {
    return prisma.attributeValue.update({ where: { id }, data });
  },
  remove(id: string) {
    return prisma.attributeValue.delete({ where: { id } });
  },
};

export type AttributeValueAdminRow = Prisma.AttributeValueGetPayload<{ include: typeof include }>;
