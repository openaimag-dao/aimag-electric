import { expect, test } from "@playwright/test";

import { newVisitor, prisma } from "./helpers";

test.afterAll(() => prisma.$disconnect());

const visits = async () =>
  (await prisma.webVitalCount.aggregate({ where: { page: "article" }, _sum: { count: true } }))._sum
    .count ?? 0;

test("скорость визита сохраняется без данных о посетителе", async ({ browser }) => {
  const page = await newVisitor(browser);
  // Tests are not counted as visits, so this one hides that it is a test.
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { value: false }));
  const before = await visits();
  await page.goto("/blog");
  await page.locator("h1").click();
  const beacon = page.waitForRequest("**/api/vitals");
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  });
  const sent = (await beacon).postDataJSON();
  expect(Object.keys(sent).sort()).toEqual(["path", "phone", "values"]);
  expect(sent.values.LCP).toBeGreaterThan(0);
  await expect.poll(visits).toBeGreaterThan(before);
});

test("поддельные и чужие замеры не записываются", async ({ request }) => {
  const send = (data: unknown, headers = {}) => request.post("/api/vitals", { data, headers });
  const good = { path: "/kp/x", phone: true, values: { LCP: 1000 } };
  const count = () => prisma.webVitalCount.count({ where: { page: "order" } });
  const before = await count();
  await send({ ...good, values: { LCP: -5 } });
  await send({ ...good, values: { HACK: 1 } });
  await send({ ...good, path: "/admin" });
  await send(good, { "sec-fetch-site": "cross-site" });
  expect((await send(good, { "user-agent": "Googlebot/2.1" })).status()).toBe(204);
  expect(await count()).toBe(before);
});
