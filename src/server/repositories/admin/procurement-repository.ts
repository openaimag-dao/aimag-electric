import "server-only";

import type { Prisma } from "@prisma/client";

import { searchWords } from "@/lib/admin/table-url";
import { prisma } from "@/lib/prisma";
import { DEFAULT_MARGIN_RULE } from "@/server/services/pricing-service";

/** Suppliers and what they charge us. Check pricingTablesReady() first. */
export const procurementRepository = {
  suppliers() {
    return prisma.supplier.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
      include: { _count: { select: { prices: true } } },
    });
  },
  createSupplier(data: Prisma.SupplierCreateInput) {
    return prisma.supplier.create({ data });
  },
  updateSupplier(id: string, data: Prisma.SupplierUpdateInput) {
    return prisma.supplier.update({ where: { id }, data });
  },

  async pricePage({ q, page, pageSize }: { q: string; page: number; pageSize: number }) {
    const where: Prisma.SupplierPriceWhereInput = {
      AND: searchWords(q).map((w) => ({
        OR: [
          { product: { title: { contains: w, mode: "insensitive" } } },
          { product: { sku: { contains: w, mode: "insensitive" } } },
          { supplier: { name: { contains: w, mode: "insensitive" } } },
        ],
      })),
    };
    const [rows, total] = await Promise.all([
      prisma.supplierPrice.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        include: {
          supplier: { select: { name: true, vatPayer: true } },
          product: { select: { title: true, sku: true, unit: true } },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.supplierPrice.count({ where }),
    ]);
    return { rows, total };
  },
  addPrice(data: Prisma.SupplierPriceUncheckedCreateInput) {
    return prisma.supplierPrice.create({ data });
  },
  removePrice(id: string) {
    return prisma.supplierPrice.delete({ where: { id } });
  },

  marginRules() {
    return prisma.marginRule.findMany();
  },
  saveMarginRule(id: string, minPercent: number, actorEmail: string) {
    return prisma.marginRule.upsert({
      where: { id },
      create: { id, minPercent, actorEmail },
      update: { minPercent, actorEmail },
    });
  },
  /** The category goes back to the default rule. */
  removeMarginRule(id: string) {
    return prisma.marginRule.delete({ where: { id, NOT: { id: DEFAULT_MARGIN_RULE } } });
  },
  saveVatRate(data: {
    effectiveFrom: Date;
    percent: number;
    weArePayer: boolean;
    actorEmail: string;
  }) {
    const { effectiveFrom, ...rest } = data;
    return prisma.vatRate.upsert({ where: { effectiveFrom }, create: data, update: rest });
  },
};
