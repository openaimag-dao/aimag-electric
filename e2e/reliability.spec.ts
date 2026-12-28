import { expect, test, type Page } from "@playwright/test";

import { login, makeUser, newVisitor, prisma } from "./helpers";

/** Nothing gets lost, overwritten, duplicated or shown to the wrong person. */
test.afterAll(() => prisma.$disconnect());

async function makeProduct() {
  const id = crypto.randomUUID().slice(0, 8);
  const [category, brand] = await Promise.all([
    prisma.category.findFirstOrThrow(),
    prisma.brand.findFirstOrThrow(),
  ]);
  const product = await prisma.product.create({
    data: {
      sku: `E2E-${id}`,
      slug: `krasivyy-adres-${id}`,
      title: "Старое название",
      description: "Подробное описание",
      warranty: "24 месяца",
      leadTime: "3 дня",
      badge: "HIT",
      popularity: 77,
      unit: "м",
      published: false,
      categoryId: category.id,
      brandId: brand.id,
      prices: { create: { kind: "BASE", amount: 100_000, minQty: 5 } },
      images: { create: { url: "https://example.com/1.jpg", alt: "Фото", order: 0 } },
    },
  });
  return { product, category, brand };
}

const read = (sku: string) =>
  prisma.product.findUniqueOrThrow({
    where: { sku },
    include: { prices: true, stock: true, images: true, values: true },
    omit: { updatedAt: true },
  });

async function importFile(page: Page, kind: string, name: string, csv: string) {
  await page.goto("/admin/import", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: new RegExp(`^${kind}`) }).click();
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from(csv) });
  await page.getByRole("button", { name: /^Импортировать/ }).click();
  await expect(page.getByRole("heading", { name: "Импорт завершён" })).toBeVisible();
}

async function undo(page: Page, name: string) {
  await page.locator("tr", { hasText: name }).getByRole("button", { name: "Отменить" }).click();
  await page.getByRole("button", { name: "Отменить импорт" }).click();
  await expect(page.locator("tr", { hasText: name })).toContainText("Отменён");
}

test("импорт меняет только то, что есть в файле, и отменяется", async ({ browser }) => {
  const manager = await makeUser("MANAGER");
  const { product, category, brand } = await makeProduct();
  const before = await read(product.sku);
  const total = await prisma.product.count();
  const created = `NEW-${product.sku}`;
  const file = `tovary-${product.sku}.csv`;
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/import");

  const line = (sku: string) => `${sku},Новое название,${category.slug},${brand.slug},2500\n`;
  await importFile(
    page,
    "Товары",
    file,
    `Артикул,Название,Категория,Производитель,Цена\n${line(product.sku)}${line(created)}`
  );

  const after = await read(product.sku);
  expect(after).toEqual({
    ...before,
    title: "Новое название",
    prices: [{ ...before.prices[0], amount: 250_000 }],
  });
  expect(await prisma.product.count()).toBeGreaterThanOrEqual(total + 1);

  await undo(page, file);
  expect(await read(product.sku)).toEqual(before);
  // A product the import created is hidden, not deleted.
  expect((await read(created)).published).toBe(false);
});

test("отмена не затирает правки, сделанные после импорта", async ({ browser }) => {
  const manager = await makeUser("MANAGER");
  const [a, b] = [(await makeProduct()).product, (await makeProduct()).product];
  const file = `ceny-${a.sku}.csv`;
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/import");
  await importFile(page, "Цены", file, `Артикул;Цена\n${a.sku};2000\n${b.sku};3000\n`);
  expect((await read(a.sku)).prices[0]).toMatchObject({ amount: 200_000, minQty: 5 });

  await prisma.price.updateMany({ where: { productId: b.id }, data: { amount: 999_900 } });
  await undo(page, file);
  expect((await read(a.sku)).prices[0].amount).toBe(100_000);
  expect((await read(b.sku)).prices[0].amount).toBe(999_900);
  await expect(page.getByText(/изменили уже после импорта/).first()).toContainText(b.sku);
});

test("ошибочные строки и испорченный файл не портят каталог", async ({ browser }) => {
  const manager = await makeUser("MANAGER");
  const { product } = await makeProduct();
  const before = await read(product.sku);
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/import");
  await page.goto("/admin/import", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Цены/ }).click();
  const input = page.locator('input[type="file"]');

  await input.setInputFiles({
    name: "bad.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.alloc(200, 7)]),
  });
  await expect(page.getByText(/Не удалось прочитать файл/)).toBeVisible();

  await input.setInputFiles({
    name: "bad.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`sku,price\n${product.sku},дорого\n${product.sku},-5\nНЕТ-ТАКОГО,10\n`),
  });
  await expect(page.getByRole("button", { name: /^Импортировать/ })).toBeDisabled();
  expect(await read(product.sku)).toEqual(before);
});

test("повторная отправка той же заявки не создаёт вторую", async ({ browser }) => {
  const company = `ТОО Повтор ${crypto.randomUUID().slice(0, 8)}`;
  const page = await newVisitor(browser);
  await page.goto("/", { waitUntil: "networkidle" });

  // The first reply is lost on the way back: the visitor sees an error and resends.
  let lost = false;
  await page.route("**/*", async (route) => {
    const isAction = Boolean(route.request().headers()["next-action"]);
    if (!isAction || lost || !route.request().postData()?.includes(company))
      return route.continue();
    lost = true;
    await route.fetch();
    await route.abort();
  });
  const form = page.locator("form").filter({ hasText: "Отправить заявку" });
  await form.getByLabel(/Компания/).fill(company);
  await form.getByLabel(/Контактное лицо/).fill("Тест");
  await form.getByLabel(/Телефон/).fill("+7 700 000 00 00");
  await form.getByLabel(/Сообщение|Что нужно|Комментарий/).fill("Кабель ВВГ, 100 метров");
  const send = form.getByRole("button", { name: "Отправить заявку" });
  await send.click();
  await expect(page.getByText(/Не удалось получить подтверждение/)).toBeVisible();
  expect(await prisma.quote.count({ where: { company } })).toBe(1);

  await send.click();
  await expect(page.getByText("Заявка отправлена").first()).toBeVisible();
  expect(await prisma.quote.count({ where: { company } })).toBe(1);
});

test("клиент не видит чужой заказ", async ({ browser }) => {
  const [owner, stranger] = [await makeUser("CUSTOMER"), await makeUser("CUSTOMER")];
  const number = `E2E-${crypto.randomUUID().slice(0, 8)}`;
  const order = await prisma.order.create({ data: { number, userId: owner.id } });

  const own = await newVisitor(browser);
  await login(own, owner.email);
  await own.goto(`/account/orders/${order.id}`);
  await expect(own.getByText(number).first()).toBeVisible();

  const other = await newVisitor(browser);
  await login(other, stranger.email);
  await other.goto("/account/orders");
  await expect(other.locator("main")).not.toContainText(number);
  await other.goto(`/account/orders/${order.id}`);
  await expect(other.locator("body")).not.toContainText(number);
});

test("проверка доступности отвечает", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
