import { expect, test } from "@playwright/test";

import { login, makeUser, newVisitor, prisma } from "./helpers";

/** The quality page shows facts from this database and invents nothing. */
test.afterAll(() => prisma.$disconnect());

test("quality control shows real values and names what is not measured", async ({ browser }) => {
  const [manager, category, brand] = await Promise.all([
    makeUser("MANAGER"),
    prisma.category.findFirstOrThrow(),
    prisma.brand.findFirstOrThrow(),
  ]);
  const id = crypto.randomUUID().slice(0, 8);
  await prisma.product.create({
    data: {
      sku: `QC-${id}`,
      slug: `qc-${id}`,
      title: `Товар на проверке ${id}`,
      published: false,
      categoryId: category.id,
      brandId: brand.id,
      reviewFlags: { create: { rule: "manual", message: "Проверить" } },
    },
  });

  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/quality");
  const card = (name: string) => page.getByRole("listitem", { name, exact: true });

  await expect(card("База данных")).toContainText("В порядке");
  await expect(card("База данных")).toContainText("Ответ за");
  await expect(card("Каталог")).toContainText("Внимание");
  await expect(card("Каталог")).toContainText(/На ручной проверке: [1-9]/);
  // Nobody measures these here: never "в порядке".
  for (const name of ["Тесты", "Резервная копия базы", "Скорость у посетителей", "Интеграция с 1С"])
    await expect(card(name)).toContainText("Не проверено");
});

test("customers do not get to quality control", async ({ browser }) => {
  const customer = await makeUser("CUSTOMER");
  const page = await newVisitor(browser);
  await login(page, customer.email);
  await page.goto("/admin/quality");
  await expect(page.getByRole("heading", { name: "AIMAG QUALITY CONTROL" })).toHaveCount(0);
});
