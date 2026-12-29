/**
 * Characteristics that the import parsed wrongly out of product names.
 * Dry run by default; idempotent; a value that is no longer the one listed
 * here is left alone.
 *
 *   npx tsx scripts/data-fixes/2026-12-parsed-specs.ts            # show what would change
 *   npx tsx scripts/data-fixes/2026-12-parsed-specs.ts --apply    # write
 *   npx tsx scripts/data-fixes/2026-12-parsed-specs.ts --revert --apply   # put the old values back
 *
 * Nothing is invented: a wrong value is replaced only when the name states the
 * right one, otherwise it is removed and the field stays empty.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

type Value = string | number | null;

/** [sku, attribute key, wrong value, right value or null] */
const fixes: [string, string, Value, Value][] = [
  // «Кабель-канал 105*50» was read as a cable with 5 cores of 50 mm².
  ["ALG-1259", "catalogType", "Кабель силовой", "Кабельный канал и лоток"],
  ["ALG-1259", "crossSection", 50, null],
  ["ALG-1259", "cores", 5, null],
  // «Лоток перфорированный 50х30»: the same with the tray's width and height.
  ["ALG-1263", "crossSection", 30, null],
  ["ALG-1263", "cores", 50, null],
  // UTP 4x2xAWG24: eight wires of 0,48 mm, not four of 2 mm².
  ...["ALG-1253", "ALG-1256", "ALG-1257"].flatMap((sku): [string, string, Value, Value][] => [
    [sku, "crossSection", 2, null],
    [sku, "cores", 4, 8],
  ]),
  // NETLAN is the maker, not the cable mark.
  ["ALG-1258", "catalogType", "Кабель силовой", "Витая пара (UTP, FTP)"],
  ["ALG-1258", "cableMark", "NETLAN", "UTP"],
  ["ALG-1266", "catalogType", "Кабель силовой", "Кабель нагревательный"],
  // ПНСВ has a steel core.
  ["ALG-1262", "material", "Медь", "Сталь"],
  // 3×16+1×10 and 3×50+1×25 are four-core cables.
  ["ALG-1322", "cores", 3, 4],
  ["ALG-1296", "cores", 3, 4],
  // The letter of «В98» is not a trip curve; «D50» and «D80» are contactor sizes.
  ["ALG-0600", "curve", "B", null],
  ["ALG-0612", "curve", "B", null],
  ["ALG-0613", "curve", "B", null],
  ["ALG-0770", "curve", "D", null],
  ["ALG-0785", "curve", "D", null],
  ["ALG-0793", "curve", "D", null],
  // «M7» is a coil code and «DN20» a contact scheme.
  ["ALG-0770", "ratedCurrent", 7, null],
  ["ALG-0784", "ratedCurrent", 20, null],
  // ЕЛ-11 watches a 380 V network; it has no 380 V coil.
  ["ALG-0713", "coilVoltage", 380, null],
  // A whole series: the upper end of the range is not the item's own rating.
  ["ALG-0581", "ratedCurrent", 2500, null],
  ["ALG-0023", "power", 2500, null],
  ["ALG-0003", "power", 250, null],
  // Types that contradict the name.
  ["ALG-0001", "catalogType", "Трансформатор напряжения", "Трансформаторная подстанция (КТП)"],
  ["ALG-0003", "catalogType", "Трансформатор напряжения", "Трансформаторная подстанция (КТП)"],
  ["ALG-0008", "catalogType", "Трансформатор напряжения", "Трансформаторная подстанция (КТП)"],
  ["ALG-0009", "catalogType", "Трансформатор напряжения", "Трансформаторная подстанция (КТП)"],
  ["ALG-0027", "catalogType", "Трансформатор напряжения", "Трансформатор силовой масляный"],
  ["ALG-0084", "catalogType", "Узел крепления", "Контактный бокс"],
  ["ALG-0283", "catalogType", "Выключатель нагрузки", "Штанга оперативная"],
  ["ALG-0816", "catalogType", "Выключатель концевой", "Замок"],
  ["ALG-0817", "catalogType", "Выключатель концевой", "Замок"],
  ["ALG-0818", "catalogType", "Выключатель концевой", "Замок"],
  ["ALG-1170", "catalogType", "Наконечник", "Лента и трубка изоляционная"],
  ...["ALG-1572", "ALG-1573", "ALG-1574"].map((sku): [string, string, Value, Value] => [
    sku,
    "catalogType",
    "Лента и изолента",
    "Рулетка",
  ]),
  ...[
    "ALG-0756",
    "ALG-0757",
    "ALG-0760",
    "ALG-0773",
    "AEK-0232",
    "AEK-0233",
    "AEK-0234",
    "AEK-0235",
  ].map((sku): [string, string, Value, Value] => [
    sku,
    "catalogType",
    "Контактор / магнитный пускатель",
    "Блокировки и аксессуары",
  ]),
];

const apply = process.argv.includes("--apply");
const revert = process.argv.includes("--revert");
const prisma = new PrismaClient();

async function main() {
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

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
