/**
 * One-off catalog data fixes from the December 2026 usability audit.
 * Idempotent; dry run by default.
 *
 *   npx tsx scripts/data-fixes/2026-12-catalog-fixes.ts           # show what would change
 *   npx tsx scripts/data-fixes/2026-12-catalog-fixes.ts --apply   # write
 *
 * Only changes what is provably wrong; everything that needs a person to
 * look at documents is stored as a review flag (Админка → Товары → «На проверке»)
 * instead of inventing a value.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

import { REVIEW_FLAG_DDL } from "../../src/lib/review-flag-ddl";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();
const log = (s: string) => console.log(`${apply ? "APPLY" : "DRY  "} ${s}`);

async function setAttr(sku: string, key: string, from: string | number, to: string | number) {
  const product = await prisma.product.findUnique({ where: { sku }, select: { id: true } });
  if (!product) return log(`${sku}: not found — skipped`);
  const attr = await prisma.attribute.findUnique({ where: { key } });
  if (!attr) return log(`${sku}: attribute ${key} missing — skipped`);
  const v = await prisma.attributeValue.findUnique({
    where: { productId_attributeId: { productId: product.id, attributeId: attr.id } },
  });
  const current = typeof to === "number" ? v?.valueNumber : v?.valueString;
  if (current === to) return log(`${sku}: ${key} already ${to}`);
  if (v && current !== from)
    return log(`${sku}: ${key} is ${current}, expected ${from} — left as is, check manually`);
  log(`${sku}: ${key} ${current ?? "∅"} → ${to}`);
  if (!apply) return;
  const data =
    typeof to === "number"
      ? { valueNumber: to, valueString: null }
      : { valueString: to, valueNumber: null };
  await prisma.attributeValue.upsert({
    where: { productId_attributeId: { productId: product.id, attributeId: attr.id } },
    update: data,
    create: { productId: product.id, attributeId: attr.id, ...data },
  });
}

async function flag(sku: string, message: string) {
  const product = await prisma.product.findUnique({ where: { sku }, select: { id: true } });
  if (!product) return log(`${sku}: not found — skipped`);
  log(`${sku}: review flag — ${message}`);
  if (!apply) return;
  await prisma.productReviewFlag.upsert({
    where: { productId_rule: { productId: product.id, rule: "manual" } },
    update: { message, resolvedAt: null },
    create: { productId: product.id, rule: "manual", message },
  });
}

async function main() {
  if (apply) for (const ddl of REVIEW_FLAG_DDL) await prisma.$executeRawUnsafe(ddl);
  // KAB-1002 «Кабель АВВГ 2×2,5»: АВВГ is a ≤1 кВ cable — 10 кВ is impossible.
  await setAttr("KAB-1002", "voltage", 10, 0.66);
  // Its photo shows three copper cores and another site's watermark — remove it;
  // the card then shows the neutral «Фото по запросу» placeholder.
  const kab = await prisma.product.findUnique({
    where: { sku: "KAB-1002" },
    select: { id: true, images: true },
  });
  if (kab?.images.length) {
    for (const img of kab.images)
      log(`KAB-1002: remove wrong photo ${img.url} (keep this URL if you need to restore it)`);
    if (apply) await prisma.productImage.deleteMany({ where: { productId: kab.id } });
  }
  // PRO-1016 «Провод ПВ-3 1×6»: ПВ-3 is a copper installation wire.
  await setAttr("PRO-1016", "material", "Алюминий", "Медь");
  // PRO-1013 «Провод СИП-2 1×1,5»: СИП is aluminium and starts at 16 мм² — the whole
  // card (title, section, material) needs checking against the supplier's documents.
  await flag(
    "PRO-1013",
    "СИП-2 с медной жилой 1×1,5 мм² не выпускается (СИП — алюминий, от 16 мм²). Сверить марку, сечение и материал по документам поставщика."
  );
  // VYS-1043 «Разъединитель РЛНД-10»: РЛНД is a Soviet/Russian design, ABB doesn't make it.
  await flag(
    "VYS-1043",
    "Бренд ABB для РЛНД-10 сомнителен (РЛНД выпускают заводы РФ/РБ/КЗ). Уточнить производителя у поставщика."
  );
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
