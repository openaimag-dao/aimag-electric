import { test, expect } from "@playwright/test";

test.describe("Казахская версия", () => {
  test("страницы связаны hreflang, переключатель ведёт на ту же страницу", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/dostavka");
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
    await expect(page.locator('link[rel="alternate"][hreflang="kk"]')).toHaveAttribute(
      "href",
      /\/kk\/dostavka$/
    );
    await page.locator("header").getByRole("link", { name: "Қазақша" }).click();
    await expect(page).toHaveURL(/\/kk\/dostavka$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "kk");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Жеткізу");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/kk\/dostavka$/);
    await expect(page.locator('link[rel="alternate"][hreflang="ru"]')).toHaveAttribute(
      "href",
      /[^k]\/dostavka$/
    );
    await page.locator("header").getByRole("link", { name: "Русский" }).click();
    await expect(page).toHaveURL(/[^k]\/dostavka$/);
  });

  test("форма заявки показывает ошибки на казахском", async ({ page }) => {
    await page.goto("/kk/elektromontazh");
    await page.getByRole("button", { name: "Өтінім жіберу" }).click();
    await expect(page.getByText("Компания атауын көрсетіңіз")).toBeVisible();
    await expect(page.getByText("Телефонды көрсетіңіз")).toBeVisible();
  });

  test("при переходе в русский каталог меняется язык, неизвестный адрес даёт 404", async ({
    page,
  }) => {
    await page.goto("/kk");
    await page.getByRole("main").getByRole("link", { name: "Каталогқа өту" }).click();
    await expect(page).toHaveURL(/\/catalog$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
    expect((await page.goto("/kk/no-such-page"))?.status()).toBe(404);
  });
});
