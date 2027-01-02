import { expect, test, type Locator } from "@playwright/test";

import { newVisitor } from "./helpers";

const box = async (l: Locator) => (await l.boundingBox())!;

test("на телефоне подсказки поиска не закрывают поле в меню", async ({ browser }) => {
  const page = await newVisitor(browser);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  for (const [button, name] of [
    ["Каталог", "меню категорий"],
    ["Открыть меню", "главное меню"],
  ]) {
    await page.getByRole("button", { name: button, exact: true }).first().click();
    const drawer = page.getByRole("dialog");
    const field = drawer.getByRole("combobox");
    await field.click();
    const starters = drawer.getByText("Часто ищут").locator("..");
    await expect(starters, name).toBeVisible();
    // The drawer slides in: compare once it stands still.
    await expect
      .poll(async () => {
        const [f, s, d] = [await box(field), await box(starters), await box(drawer)];
        return s.y >= f.y + f.height && s.x >= d.x && s.x + s.width <= d.x + d.width;
      }, name)
      .toBe(true);
    await field.fill("кабель");
    const list = drawer.getByRole("listbox");
    await expect(list, name).toBeVisible();
    const f = await box(field);
    expect((await box(list)).y, name).toBeGreaterThanOrEqual(f.y + f.height);
    await drawer.getByRole("button", { name: "Закрыть" }).click();
    await expect(drawer).toHaveCount(0);
  }
});

test("корзина помещается в экран узкого телефона", async ({ browser }) => {
  const page = await newVisitor(browser);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/catalog");
  await page
    .getByRole("button", { name: /В корзину/ })
    .first()
    .click();
  await page.goto("/cart");
  const parts = [
    page.getByRole("link", { name: "Отправить в WhatsApp" }),
    page.getByRole("button", { name: "PDF / печать" }),
    page.getByRole("button", { name: "Удалить из корзины" }),
    page.getByRole("button", { name: "Отправить заявку" }),
  ];
  for (const part of parts) {
    await expect(part).toBeVisible();
    const b = await box(part);
    expect(b.x + b.width).toBeLessThanOrEqual(360);
  }
});

test("при переходе с главной подвал не прыгает", async ({ browser }) => {
  const page = await newVisitor(browser);
  await page.setViewportSize({ width: 384, height: 740 });
  await page.addInitScript(() => {
    const w = window as unknown as { shift: number };
    w.shift = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.shift += (e as unknown as { value: number }).value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  // A phone network: the placeholder of the next page is seen for a while.
  await page.route(/_rsc=/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: "Быстрый заказ" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Быстрый заказ" })).toBeVisible();
  await page.waitForTimeout(300);
  const shift = await page.evaluate(() => (window as unknown as { shift: number }).shift);
  // Google's limit of a good page.
  expect(shift).toBeLessThan(0.1);
});
