import { test, expect } from "@playwright/test";

test.describe("Английская версия", () => {
  test("переключатель ведёт на ту же страницу на каждом языке", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/kk/dostavka");
    await page.locator("header").getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\/dostavka$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Delivery");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/dostavka$/);
    for (const lang of ["ru", "kk", "en", "x-default"]) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${lang}"]`)).toHaveCount(1);
    }
  });

  test("форма заявки показывает ошибки на английском", async ({ page }) => {
    await page.goto("/en/elektromontazh");
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByText("Enter the company name")).toBeVisible();
    await expect(page.getByText("Enter a phone number")).toBeVisible();
  });

  test("неизвестный адрес даёт 404", async ({ page }) => {
    expect((await page.goto("/en/no-such-page"))?.status()).toBe(404);
  });
});
