/**
 * Catalog data-quality report → catalog-check.csv (UTF-8 with BOM, opens in Excel).
 * Rules: src/lib/catalog-quality-rules.ts (марка на «А» + Медь и наоборот,
 * СИП + Медь / сечение < 16, ВВГ/АВВГ/ПВ/ПВС > 1 кВ, жилы/сечение в
 * названии ≠ полям, бренд не из справочника или со смешанной раскладкой)
 * plus open manual-review flags (ProductReviewFlag).
 *
 *   npx tsx scripts/check-catalog.ts                 # report only
 *   npx tsx scripts/check-catalog.ts --flag          # also store findings as review flags shown in the admin
 *
 * Read-only unless --flag. Never changes product data.
 */
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

import { REVIEW_FLAG_DDL } from "../src/lib/review-flag-ddl";

import { checkBrand, checkProduct, QUALITY_RULE_LABELS } from "../src/lib/catalog-quality-rules";
import { BRAND_DIRECTORY } from "../src/config/brand-directory";

const csv = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;

async function main() {
  const flag = process.argv.includes("--flag");
  const prisma = new PrismaClient();
  if (flag) for (const ddl of REVIEW_FLAG_DDL) await prisma.$executeRawUnsafe(ddl);
  const products = await prisma.product.findMany({
    select: {
      id: true,
      sku: true,
      title: true,
      published: true,
      category: { select: { slug: true } },
      brand: { select: { name: true } },
      values: {
        select: { valueString: true, valueNumber: true, attribute: { select: { key: true } } },
      },
    },
  });
  const brands = await prisma.brand.findMany({ select: { name: true, origin: true } });
  const directory = new Set(BRAND_DIRECTORY);
  const rows: string[][] = [];

  for (const p of products) {
    const attr = (k: string) => p.values.find((v) => v.attribute.key === k);
    const issues = checkProduct(
      {
        sku: p.sku,
        title: p.title,
        categorySlug: p.category.slug,
        brand: p.brand.name,
        material: attr("material")?.valueString ?? null,
        cores: attr("cores")?.valueNumber ?? null,
        crossSection: attr("crossSection")?.valueNumber ?? null,
        voltage: attr("voltage")?.valueNumber ?? null,
      },
      directory
    );
    for (const i of issues) {
      rows.push([p.sku, p.title, p.brand.name, QUALITY_RULE_LABELS[i.rule] ?? i.rule, i.message]);
      if (flag) {
        await prisma.productReviewFlag.upsert({
          where: { productId_rule: { productId: p.id, rule: i.rule } },
          update: { message: i.message },
          create: { productId: p.id, rule: i.rule, message: i.message },
        });
      }
    }
  }
  for (const b of brands) {
    for (const i of checkBrand(b))
      rows.push([
        "(бренд)",
        b.name,
        b.origin ?? "",
        QUALITY_RULE_LABELS[i.rule] ?? i.rule,
        i.message,
      ]);
  }
  const manual = await prisma.productReviewFlag.findMany({
    where: { resolvedAt: null, rule: "manual" },
    select: {
      message: true,
      product: { select: { sku: true, title: true, brand: { select: { name: true } } } },
    },
  });
  for (const m of manual)
    rows.push([m.product.sku, m.product.title, m.product.brand.name, "Ручная проверка", m.message]);

  writeFileSync(
    "catalog-check.csv",
    "\ufeffsku;название;бренд;правило;что не так\n" +
      rows.map((r) => r.map(csv).join(";")).join("\n")
  );
  const byRule = new Map<string, number>();
  rows.forEach((r) => byRule.set(r[3], (byRule.get(r[3]) ?? 0) + 1));
  console.log(
    `Checked ${products.length} products, ${brands.length} brands → ${rows.length} findings → catalog-check.csv`
  );
  for (const [rule, n] of byRule) console.log(`  ${rule}: ${n}`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
