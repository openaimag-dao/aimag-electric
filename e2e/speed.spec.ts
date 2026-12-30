import { expect, test } from "@playwright/test";

test("цена со знаком ₸ не загружает лишние 100 КБ шрифтов", async ({ page }) => {
  await page.goto("/catalog");
  await expect(page.getByText("₸").first()).toBeVisible();
  const loaded = () =>
    page.evaluate(() =>
      [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.unicodeRange)
    );
  await expect.poll(loaded).toContain("U+20B8");
  // The "latin-ext" files of Google Fonts start at U+100.
  expect((await loaded()).filter((range) => range.startsWith("U+100"))).toEqual([]);
});
