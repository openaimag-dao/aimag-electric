import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { openHistory } from "@/server/services/price-history";

export const warehouseAdminRepository = {
  list() {
    return prisma.warehouse.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { stock: true } } },
    });
  },
  byId(id: string) {
    return prisma.warehouse.findUnique({ where: { id } });
  },
  byIdWithStock(id: string) {
    return prisma.warehouse.findUnique({
      where: { id },
      include: {
        stock: {
          orderBy: { quantity: "desc" },
          include: {
            product: {
              select: {
                id: true,
                slug: true,
                sku: true,
                title: true,
                unit: true,
                prices: { orderBy: [{ kind: "asc" }, { minQty: "asc" }, { id: "asc" }] },
              },
            },
          },
        },
      },
    });
  },
  create(data: Prisma.WarehouseCreateInput) {
    return prisma.warehouse.create({ data });
  },
  update(id: string, data: Prisma.WarehouseUpdateInput) {
    return prisma.warehouse.update({ where: { id }, data });
  },
  remove(id: string) {
    return prisma.warehouse.delete({ where: { id } });
  },
  async updateStockQuantity(stockId: string, quantity: number, actorEmail: string) {
    const history = await openHistory({ source: "MANUAL", actorEmail });
    return prisma.$transaction(async (tx) => {
      const before = await tx.stock.findUniqueOrThrow({ where: { id: stockId } });
      const after = await tx.stock.update({ where: { id: stockId }, data: { quantity } });
      const { productId, warehouseId } = after;
      await history.stock(tx, [
        { productId, warehouseId, oldQuantity: before.quantity, newQuantity: quantity },
      ]);
      return after;
    });
  },
};
