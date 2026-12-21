/**
 * Fills product "Тип" and title-derived filter parameters (ток, полюса,
 * характеристика, марка, жилы, сечение…) — see src/lib/catalog-enrichment.ts.
 *
 *   npx tsx scripts/enrich-catalog.ts            # dry run: prints what would change
 *   npx tsx scripts/enrich-catalog.ts --apply    # writes AttributeValue rows
 *   npx tsx scripts/enrich-catalog.ts --apply --overwrite   # also replaces existing auto values
 *
 * The same thing is available in the admin: Товары → «Пересчитать типы и параметры».
 * Products no rule recognised are listed in catalog-type-unmatched.csv for review.
 */
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

import { enrichCatalog } from "../src/lib/catalog-enrichment";

const csv = (v: string) => `"${v.replace(/"/g, '""')}"`;

async function main() {
  const apply = process.argv.includes("--apply");
  const overwrite = process.argv.includes("--overwrite");
  const prisma = new PrismaClient();
  const report = await enrichCatalog(prisma, { dryRun: !apply, overwrite });
  console.log(
    `${apply ? "Applied" : "Dry run"}: ${report.products} products, ${report.valuesCreated} values to create, ${report.valuesUpdated} to update`
  );
  for (const [cat, types] of Object.entries(report.typesPerCategory)) {
    const list = Object.entries(types).sort((a, b) => b[1] - a[1]);
    console.log(
      `  ${cat}: ${list.length} types — ${list.map(([t, n]) => `${t} (${n})`).join(", ")}`
    );
  }
  writeFileSync(
    "catalog-type-unmatched.csv",
    "\ufeffsku;category;title\n" +
      report.unmatched.map((u) => [u.sku, u.category, u.title].map(csv).join(";")).join("\n")
  );
  console.log(`Unmatched (type «Прочее»): ${report.unmatched.length} → catalog-type-unmatched.csv`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
