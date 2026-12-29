import { expect, test, type Page } from "@playwright/test";

import { login, makeUser, newVisitor, prisma, tamper } from "./helpers";

/**
 * No price below cost without permission, whichever way it is set; every
 * price change is recorded and a bulk one can be undone.
 */
test.afterAll(() => prisma.$disconnect());

/** Sells for 2 000 ₸; bought for 1 160 ₸ with 16% VAT, so not below 1 160 ₸. */
async function makeProduct({ cost = true, group = "" } = {}) {
  const id = crypto.randomUUID().slice(0, 8);
  const [category, brand] = await Promise.all([
    prisma.category.findFirstOrThrow(),
    prisma.brand.findFirstOrThrow(),
  ]);
  return prisma.product.create({
    data: {
      sku: `P2-${id}`,
      slug: `p2-${id}`,
      title: `Кабель проверочный ${id} ${group}`.trim(),
      published: false,
      categoryId: category.id,
      brandId: brand.id,
      prices: { create: { kind: "BASE", amount: 200_000 } },
      ...(cost
        ? {
            supplierPrices: {
              create: { amountTiyn: 116_000, supplier: { create: { name: `ТОО ${id}` } } },
            },
          }
        : {}),
    },
  });
}

const basePrice = async (productId: string) =>
  (await prisma.price.findFirstOrThrow({ where: { productId, kind: "BASE" } })).amount;
const history = (productId: string) =>
  prisma.priceHistory.findMany({ where: { productId }, orderBy: { id: "asc" } });

async function setPrice(page: Page, sku: string, tenge: string) {
  await page.goto(`/admin/prices?q=${sku}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Действия" }).click();
  await page.getByRole("menuitem", { name: "Редактировать" }).click();
  await page.getByLabel("Цена, ₸").fill(tenge);
  await page.getByRole("button", { name: "Сохранить" }).click();
}

test("менеджер не может поставить цену ниже себестоимости без согласования", async ({
  browser,
}) => {
  const [manager, admin, product] = [
    await makeUser("MANAGER"),
    await makeUser("ADMIN"),
    await makeProduct(),
  ];
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/prices");

  // Exactly at the limit is fine and needs nobody.
  await setPrice(page, product.sku, "1160");
  await expect(page.getByText("Цена обновлена")).toBeVisible();
  expect(await basePrice(product.id)).toBe(116_000);

  await setPrice(page, product.sku, "1159.99");
  const dialog = page.getByRole("dialog", { name: "Цена ниже допустимой" });
  await expect(dialog).toContainText("ниже себестоимости");
  expect(await basePrice(product.id)).toBe(116_000);
  await dialog.getByLabel("Причина").fill("Распродажа остатка");
  await dialog.getByRole("button", { name: "Отправить на согласование" }).click();
  await expect(page.getByText("отправлена администратору")).toBeVisible();
  expect(await basePrice(product.id)).toBe(116_000);

  // The manager sees the request but has no buttons to decide it.
  await page.goto("/admin/margin");
  await expect(page.locator("tr", { hasText: product.sku }).first()).toContainText(
    "Ждёт администратора"
  );

  const boss = await newVisitor(browser);
  await login(boss, admin.email, "/admin/margin");
  await boss
    .locator("tr", { hasText: product.sku })
    .getByRole("button", { name: "Разрешить" })
    .click();
  await expect(boss.locator("tr", { hasText: product.sku }).first()).toContainText("Разрешено");
  expect(await basePrice(product.id)).toBe(115_999);
  expect((await history(product.id)).map((h) => [h.newAmount, h.source, h.actorEmail])).toEqual([
    [116_000, "MANUAL", manager.email],
    [115_999, "APPROVAL", admin.email],
  ]);

  // The permission covers this price again, but not after the cost has risen.
  await setPrice(page, product.sku, "1200");
  await expect.poll(() => basePrice(product.id)).toBe(120_000);
  await setPrice(page, product.sku, "1159.99");
  await expect.poll(() => basePrice(product.id)).toBe(115_999);
  const old = await prisma.supplierPrice.findFirstOrThrow({ where: { productId: product.id } });
  await prisma.supplierPrice.create({
    data: { productId: product.id, supplierId: old.supplierId, amountTiyn: 150_000 },
  });
  await setPrice(page, product.sku, "1300");
  await expect(dialog).toContainText("1 500");
  expect(await basePrice(product.id)).toBe(115_999);
});

test("массовая скидка обходит защищённые товары и отменяется", async ({ browser }) => {
  const manager = await makeUser("MANAGER");
  const group = `группа${crypto.randomUUID().slice(0, 8)}`;
  const [guarded, free, later] = [
    await makeProduct({ group }),
    await makeProduct({ group, cost: false }),
    await makeProduct({ group, cost: false }),
  ];
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/products");
  await page.getByPlaceholder("Поиск по названию, SKU…").fill(group);
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await page.getByRole("checkbox", { name: "Выбрать все на странице" }).click();
  await page.getByPlaceholder(/%/).fill("-50");
  await page.getByRole("button", { name: "Применить" }).first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Применить" }).click();
  await expect(page.getByText(/Цена не снижена/)).toContainText(guarded.sku);
  expect(await basePrice(guarded.id)).toBe(200_000);
  expect(await basePrice(free.id)).toBe(100_000);
  expect(await basePrice(later.id)).toBe(100_000);

  await prisma.price.updateMany({ where: { productId: later.id }, data: { amount: 123_400 } });
  await page.goto("/admin/history", { waitUntil: "networkidle" });
  await page
    .locator("li", { hasText: manager.email })
    .getByRole("button", { name: "Отменить" })
    .click();
  await page.getByRole("button", { name: "Вернуть цены" }).click();
  await expect(page.getByText("Возвращено цен: 1, оставлено изменённых позже: 1")).toBeVisible();
  expect(await basePrice(free.id)).toBe(200_000);
  expect(await basePrice(later.id)).toBe(123_400);
  expect((await history(free.id)).map((h) => h.source)).toEqual(["BULK", "UNDO"]);
  await expect(page.locator("li", { hasText: manager.email })).toContainText("Отменено");
});

test("импорт не записывает цену ниже себестоимости", async ({ browser }) => {
  const manager = await makeUser("MANAGER");
  const [low, fine] = [await makeProduct(), await makeProduct()];
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/import");
  await page.goto("/admin/import", { waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: /^Закупочные цены/ })).toHaveCount(0);
  await page.getByRole("button", { name: /^Цены/ }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "ceny.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`Артикул;Цена\n${low.sku};500\n${fine.sku};1500\n`),
  });
  await page.getByRole("button", { name: /^Импортировать/ }).click();
  await expect(page.getByText(/ниже себестоимости.*Строка не записана/)).toBeVisible();
  expect(await basePrice(low.id)).toBe(200_000);
  expect(await basePrice(fine.id)).toBe(150_000);
  expect((await history(fine.id)).map((h) => h.source)).toEqual(["IMPORT"]);
});

test("закупочные цены загружает администратор, менеджеру отказано", async ({ browser }) => {
  const [admin, manager] = [await makeUser("ADMIN"), await makeUser("MANAGER")];
  const product = await makeProduct();
  const supplier = await prisma.supplier.findFirstOrThrow({
    where: { prices: { some: { productId: product.id } } },
  });
  const csv = `Артикул;Поставщик;Закупочная цена;С НДС\n${product.sku};${supplier.name};1500;нет\n`;
  const file = { name: "zakupka.csv", mimeType: "text/csv", buffer: Buffer.from(csv) };
  const costs = () =>
    prisma.supplierPrice.findMany({
      where: { productId: product.id },
      orderBy: { createdAt: "asc" },
    });

  const other = await newVisitor(browser);
  await login(other, manager.email, "/admin/import");
  await other.goto("/admin/import", { waitUntil: "networkidle" });
  await other.getByRole("button", { name: /^Остатки/ }).click();
  await other.locator('input[type="file"]').setInputFiles({
    ...file,
    buffer: Buffer.from(`Артикул;Склад;Количество\n${product.sku};SHY;1\n`),
  });
  await tamper(other, '"stock"', '"costs"');
  await other.getByRole("button", { name: /^Импортировать/ }).click();
  await expect(other.getByText(/загружает только администратор/).first()).toBeVisible();
  expect(await costs()).toHaveLength(1);

  const page = await newVisitor(browser);
  await login(page, admin.email, "/admin/import");
  await page.goto("/admin/import", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Закупочные цены/ }).click();
  await page.locator('input[type="file"]').setInputFiles(file);
  await page.getByRole("button", { name: /^Импортировать/ }).click();
  await expect(page.getByRole("heading", { name: "Импорт завершён" })).toBeVisible();
  const rows = await costs();
  expect(rows).toHaveLength(2); // the old price stays as history
  expect(rows[1]).toMatchObject({ amountTiyn: 150_000, vatIncluded: false });
  // 1 500 ₸ + 16% VAT = 1 740 ₸.
  await page.goto("/admin/prices");
  await setPrice(page, product.sku, "1700");
  await expect(page.getByRole("dialog", { name: "Цена ниже допустимой" })).toContainText("1 740");
});

test("КП с ценой ниже себестоимости менеджер не отправит и заказ не создаст", async ({
  browser,
}) => {
  const manager = await makeUser("MANAGER");
  const product = await makeProduct();
  const quote = await prisma.quote.create({
    data: {
      company: `ТОО Скидка ${product.sku}`,
      name: "Тест",
      phone: "+7 700 000 00 00",
      message: "Проверка",
      status: "IN_PROGRESS",
      items: {
        create: {
          productId: product.id,
          sku: product.sku,
          title: product.title,
          qty: 2,
          amountTiyn: 50_000,
        },
      },
    },
  });
  const status = async () =>
    (await prisma.quote.findUniqueOrThrow({ where: { id: quote.id } })).status;
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/quotes");
  const row = page.locator("tr", { hasText: quote.company });
  const send = async () => {
    await row.getByRole("button").nth(1).click();
    await page.getByRole("menuitem", { name: "КП отправлено" }).click();
  };
  await send();
  await expect(page.getByText(/Цена ниже допустимой/)).toBeVisible();
  expect(await status()).toBe("IN_PROGRESS");

  // Accepted by the customer anyway: still no order without an administrator.
  await prisma.quote.update({ where: { id: quote.id }, data: { status: "WON" } });
  await page.goto(`/admin/quotes?quote=${quote.id}`);
  await page.getByRole("button", { name: "Создать заказ" }).click();
  await expect(page.getByText(/попросите администратора/)).toBeVisible();
  expect(await prisma.order.count({ where: { quoteId: quote.id } })).toBe(0);

  // The catalog price is no concession: fine even without permission.
  await prisma.quoteItem.updateMany({
    where: { quoteId: quote.id },
    data: { amountTiyn: 200_000 },
  });
  await page.getByRole("button", { name: "Создать заказ" }).click();
  await expect(page).toHaveURL(/\/admin\/orders\//);
});
