/**
 * DEV ONLY — fills a LOCAL database with a realistic catalog snapshot taken
 * from the public Yandex Market feed (https://www.aimag.kz/yandex-market.xml),
 * so search / filters / data-quality rules can be tested against real 1С
 * titles without access to the production DB.
 *
 *   curl -o /tmp/ym.xml https://www.aimag.kz/yandex-market.xml
 *   npm run db:seed && npx tsx scripts/dev/load-yml-feed.ts /tmp/ym.xml
 *
 * Never point DATABASE_URL at production when running this: it inserts rows.
 * The feed only contains priced products, so "price on request" items and
 * attributes are missing — attributes come from scripts/enrich-catalog.ts.
 */
import { readFileSync } from "node:fs";
import { PrismaClient, PriceKind } from "@prisma/client";

const CATEGORIES: Record<string, string> = {
  "Автоматические выключатели": "avtomaty",
  "Арматура СИП": "armatura-sip",
  "Высоковольтное оборудование": "vysokovoltnoe",
  "Защита и реле": "zashchita",
  "Изоляторы и линейная арматура": "izolyatory-armatura",
  "Инструмент и расходники": "instrument",
  "Кабель и провод": "kabel-provod",
  "Кабельная арматура": "kabelnaya-armatura",
  "КИП (приборы учёта и контроля)": "kip",
  "Коммутационная аппаратура": "kommutatsiya",
  Крепёж: "krepezh",
  "Опоры ВЛ, траверсы и оттяжки": "opory-vl",
  Освещение: "osveshchenie",
  Прочее: "prochee",
  "СИЗ и хозтовары": "szi-gsm",
  Трансформаторы: "transformatory",
  "Шины и металлопрокат": "shiny-metall",
  "Щиты и корпуса": "shchity-korpusa",
  "Электроустановочные изделия": "elektroustanovochnye",
};

const unescape = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const tag = (block: string, name: string) => {
  const m = block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? unescape(m[1].trim()) : null;
};
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-zа-я0-9]+/gi, "-")
    .replace(/^-|-$/g, "");

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("usage: tsx scripts/dev/load-yml-feed.ts <feed.xml>");
  if (/neon|supabase|vercel|aimag\.kz/i.test(process.env.DATABASE_URL ?? "")) {
    throw new Error("Refusing to run against a non-local database");
  }
  const xml = readFileSync(file, "utf8");
  const prisma = new PrismaClient();

  const catIdByFeedId = new Map<string, string>();
  for (const m of xml.matchAll(/<category id="(\d+)">([^<]+)<\/category>/g)) {
    const title = unescape(m[2]);
    const slug = CATEGORIES[title] ?? slugify(title);
    const row = await prisma.category.upsert({
      where: { slug },
      update: { title },
      create: { slug, title, order: Number(m[1]) },
    });
    catIdByFeedId.set(m[1], row.id);
  }
  const wh = await prisma.warehouse.findFirstOrThrow({ where: { code: "SHY" } });
  const brandIds = new Map<string, string>();
  let n = 0;
  for (const m of xml.matchAll(
    /<offer id="([^"]+)" available="(true|false)">([\s\S]*?)<\/offer>/g
  )) {
    const [, sku, available, block] = m;
    const title = tag(block, "name")!;
    const url = tag(block, "url")!;
    const slug = url.split("/catalog/")[1];
    const price = Number(tag(block, "price"));
    const vendor = tag(block, "vendor") ?? "Без бренда";
    const picture = tag(block, "picture");
    const categoryId = catIdByFeedId.get(tag(block, "categoryId")!)!;
    let brandId = brandIds.get(vendor);
    if (!brandId) {
      const b = await prisma.brand.upsert({
        where: { slug: slugify(vendor) || "no-brand" },
        update: {},
        create: { slug: slugify(vendor) || "no-brand", name: vendor },
      });
      brandId = b.id;
      brandIds.set(vendor, brandId);
    }
    const existing = await prisma.product.findUnique({ where: { sku } });
    const data = { slug, title, categoryId, brandId, popularity: (n * 37) % 200 };
    const product = existing
      ? await prisma.product.update({ where: { sku }, data })
      : await prisma.product.create({
          data: { ...data, sku, unit: /кабель|провод/i.test(title) ? "м" : "шт" },
        });
    await prisma.price.upsert({
      where: { productId_kind: { productId: product.id, kind: PriceKind.BASE } },
      update: { amount: price * 100 },
      create: { productId: product.id, kind: PriceKind.BASE, amount: price * 100 },
    });
    await prisma.stock.upsert({
      where: { productId_warehouseId: { productId: product.id, warehouseId: wh.id } },
      update: { quantity: available === "true" && n % 3 !== 0 ? 100 : 0 },
      create: {
        productId: product.id,
        warehouseId: wh.id,
        quantity: available === "true" && n % 3 !== 0 ? 100 : 0,
      },
    });
    if (picture && !existing) {
      await prisma.productImage.create({
        data: { productId: product.id, url: picture, alt: title },
      });
    }
    n++;
  }
  console.log(`Loaded ${n} offers`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
