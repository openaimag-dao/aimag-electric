import { expect, test } from "@playwright/test";

import { prisma } from "./helpers";

async function withdrawn(title: string, categorySlug: string) {
  const category = await prisma.category.findUniqueOrThrow({ where: { slug: categorySlug } });
  const brand = await prisma.brand.findFirstOrThrow();
  const id = crypto.randomUUID().slice(0, 8);
  const { slug } = await prisma.product.create({
    data: {
      sku: `OLD-${id}`,
      slug: `snyat-${id}`,
      title,
      published: false,
      categoryId: category.id,
      brandId: brand.id,
    },
  });
  return `/catalog/${slug}`;
}

test("адрес снятого товара ведёт к похожим товарам, а не к пустому поиску", async ({ request }) => {
  const open = async (path: string) => {
    const response = await request.get(path, { maxRedirects: 0 });
    return [response.status(), response.headers().location];
  };

  // Cable group page.
  expect(await open(await withdrawn("Провод СИП-2 9×95", "provoda"))).toEqual([308, "/kabeli-sip"]);
  // Nothing similar by name: the section of the catalog.
  expect(await open(await withdrawn("Эхолокатор судовой", "avtomaty"))).toEqual([
    308,
    "/catalog?cat=avtomaty",
  ]);
  // Found by name: the search.
  const [status, location] = await open(await withdrawn("Зажим анкерный ЗАБ 16", "armatura-sip"));
  expect(status).toBe(308);
  expect(location).toMatch(/^\/catalog\?q=/);
});

test("незнакомый адрес товара без похожих названий даёт 404", async ({ request }) => {
  const response = await request.get("/catalog/zzqx-wvvkj", { maxRedirects: 0 });
  expect(response.status()).toBe(404);
});
