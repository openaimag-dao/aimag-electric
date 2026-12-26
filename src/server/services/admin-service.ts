import "server-only";

import { prisma } from "@/lib/prisma";
import { qualityWhere } from "@/lib/admin/product-quality";
import { withQuoteColumns } from "@/server/repositories/quote-self-heal";
import { orderAdminRepository } from "@/server/repositories/admin/order-admin-repository";
import { searchLogRepository } from "@/server/repositories/search-log-repository";

/** Aggregations for the admin dashboard + reference lists for form selects. */
export const adminService = {
  async dashboard() {
    const [
      products,
      categories,
      brands,
      warehouses,
      users,
      quotesTotal,
      quotesNew,
      documents,
      lowStock,
      ordersNew,
      recentQuotes,
      topProducts,
      quotesWithOrder,
      quotesWonNoOrder,
      quotesWaiting,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.category.count(),
      prisma.brand.count(),
      prisma.warehouse.count(),
      prisma.user.count(),
      prisma.quote.count(),
      prisma.quote.count({ where: { status: "NEW" } }),
      prisma.productDocument.count(),
      prisma.stock.count({ where: { quantity: { lte: 0 } } }),
      orderAdminRepository.countByStatus("NEW"),
      withQuoteColumns(() =>
        prisma.quote.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      ),
      prisma.product.findMany({
        orderBy: { popularity: "desc" },
        take: 5,
        include: { brand: true, category: true },
      }),
      withQuoteColumns(() => prisma.quote.count({ where: { order: { isNot: null } } })),
      withQuoteColumns(() => prisma.quote.count({ where: { status: "WON", order: { is: null } } })),
      // Untouched for more than a day — a customer is waiting for an answer.
      prisma.quote.count({
        where: { status: "NEW", createdAt: { lte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      }),
    ]);

    const quotesByStatus = await prisma.quote.groupBy({
      by: ["status"],
      _count: true,
    });

    return {
      counters: {
        products,
        categories,
        brands,
        warehouses,
        users,
        quotesTotal,
        quotesNew,
        quotesWaiting,
        documents,
        lowStock,
        ordersNew,
        /** КП, у которых уже есть связанный заказ (Order.quoteId) — реальная конверсия, не оценка. */
        quotesWithOrder,
        /** Одобренные (WON) КП без заказа — конкретный, действенный пробел: заказ ещё нужно создать. */
        quotesWonNoOrder,
      },
      quotesByStatus: quotesByStatus.map((q) => ({
        status: q.status as string,
        count: (q._count as number) ?? 0,
      })),
      recentQuotes: recentQuotes.map((q) => ({
        id: q.id,
        company: q.company,
        name: q.name,
        status: q.status as string,
        createdAt: q.createdAt.toISOString(),
      })),
      topProducts: topProducts.map((p) => ({
        id: p.id,
        title: p.title,
        brand: p.brand.name,
        category: p.category.title,
        popularity: p.popularity,
      })),
    };
  },

  /**
   * Data-quality & operations insights for the dashboard widgets: products
   * missing images/description/documents, low stock, and the recent audit feed.
   */
  async dashboardInsights() {
    const [
      total,
      noImages,
      noPrice,
      noSpecs,
      noDescription,
      templateDescription,
      noDocuments,
      lowStockList,
      recentAudit,
      recentImports,
      topQueries,
      topZeroResultQueries,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: qualityWhere("no-image") }),
      prisma.product.count({ where: qualityWhere("no-price") }),
      prisma.product.count({ where: qualityWhere("no-specs") }),
      prisma.product.count({ where: qualityWhere("no-description") }),
      prisma.product.count({ where: qualityWhere("template-description") }),
      prisma.product.count({ where: qualityWhere("no-documents") }),
      prisma.stock.findMany({
        where: { quantity: { lte: 5 } },
        orderBy: { quantity: "asc" },
        take: 8,
        include: {
          product: { select: { title: true, sku: true } },
          warehouse: { select: { code: true } },
        },
      }),
      // Sign-ins and sign-outs drowned out the feed (a staff member signing in is not news);
      // they stay in the journal.
      prisma.auditLog.findMany({
        where: { action: { notIn: ["LOGIN", "LOGOUT"] } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.auditLog.findMany({
        where: { action: "IMPORT" },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      searchLogRepository.topQueries(30, 8),
      searchLogRepository.topZeroResultQueries(30, 8),
    ]);

    // Average gap rate across the six independently actionable checks.
    const gapChecks = [noImages, noPrice, noSpecs, noDescription, templateDescription, noDocuments];
    const healthScore =
      total === 0
        ? 100
        : Math.round(100 * (1 - gapChecks.reduce((a, b) => a + b, 0) / (gapChecks.length * total)));

    return {
      quality: {
        total,
        noImages,
        noPrice,
        noSpecs,
        noDescription,
        templateDescription,
        noDocuments,
        healthScore,
      },
      lowStock: lowStockList.map((s) => ({
        title: s.product.title,
        sku: s.product.sku,
        warehouse: s.warehouse.code,
        quantity: s.quantity,
      })),
      recentAudit: recentAudit.map((a) => ({
        id: a.id,
        action: a.action as string,
        entity: a.entity,
        summary: a.summary,
        actor: a.actorEmail,
        createdAt: a.createdAt.toISOString(),
      })),
      recentImports: recentImports.map((a) => ({
        id: a.id,
        summary: a.summary,
        createdAt: a.createdAt.toISOString(),
      })),
      topQueries,
      topZeroResultQueries,
    };
  },

  /** Lightweight reference lists for <Select> inputs in forms. */
  async refs() {
    const [categories, brands, warehouses, products, attributes] = await Promise.all([
      prisma.category.findMany({ orderBy: { order: "asc" }, select: { id: true, title: true } }),
      prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
      prisma.warehouse.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true, city: true },
      }),
      prisma.product.findMany({
        orderBy: { title: "asc" },
        select: { id: true, title: true, sku: true },
      }),
      prisma.attribute.findMany({
        orderBy: { order: "asc" },
        select: { id: true, key: true, name: true, unit: true, type: true },
      }),
    ]);
    return { categories, brands, warehouses, products, attributes };
  },
};
