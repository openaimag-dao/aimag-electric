/**
 * Applies a list of characteristic fixes. Dry run by default; idempotent; a
 * value that is no longer the one listed is left alone. Shared by the lists in
 * this folder:
 *
 *   npx tsx scripts/data-fixes/<list>.ts                    # show what would change
 *   npx tsx scripts/data-fixes/<list>.ts --apply            # write
 *   npx tsx scripts/data-fixes/<list>.ts --revert --apply   # put the old values back
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

export type Value = string | number | null;

/** [sku, attribute key, wrong value or null, right value or null] */
export type Fix = [string, string, Value, Value];

const apply = process.argv.includes("--apply");
const revert = process.argv.includes("--revert");
const prisma = new PrismaClient();

async function run(fixes: Fix[]) {
  const count = { changed: 0, done: 0, skipped: 0 };
  // One transaction: either the whole list is applied or none of it.
  await prisma.$transaction(
    async (tx) => {
      for (const [sku, key, wrong, right] of fixes) {
        const [from, to] = revert ? [right, wrong] : [wrong, right];
        const product = await tx.product.findUnique({ where: { sku }, select: { id: true } });
        const attribute = await tx.attribute.findUnique({ where: { key }, select: { id: true } });
        const say = (text: string) =>
          console.log(`${apply ? "APPLY" : "DRY  "} ${sku} ${key}: ${text}`);
        if (!product || !attribute) {
          count.skipped++;
          say("not found — skipped");
          continue;
        }
        const id = { productId: product.id, attributeId: attribute.id };
        const row = await tx.attributeValue.findUnique({ where: { productId_attributeId: id } });
        const current = row?.valueNumber ?? row?.valueString ?? null;
        if (current === to) {
          count.done++;
          continue;
        }
        if (current !== from) {
          count.skipped++;
          say(`is ${current}, expected ${from} — left as is`);
          continue;
        }
        count.changed++;
        say(`${from ?? "∅"} → ${to ?? "∅"}`);
        if (!apply) continue;
        if (to === null) {
          await tx.attributeValue.delete({ where: { productId_attributeId: id } });
          continue;
        }
        const data =
          typeof to === "number"
            ? { valueNumber: to, valueString: null }
            : { valueString: to, valueNumber: null };
        await tx.attributeValue.upsert({
          where: { productId_attributeId: id },
          update: data,
          create: { ...id, ...data },
        });
      }
    },
    { timeout: 60_000 }
  );
  console.log(
    `${apply ? "Changed" : "Would change"}: ${count.changed}; already right: ${count.done}; skipped: ${count.skipped}`
  );
}

export function runFixes(fixes: Fix[]) {
  run(fixes)
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
