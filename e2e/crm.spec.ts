import { expect, test } from "@playwright/test";

import { login, makeUser, newVisitor, prisma, tamper } from "./helpers";

/** Deal stages with a history, deadlines and the list of what to do. */
test.afterAll(() => prisma.$disconnect());

const HOUR = 60 * 60 * 1000;

async function makeDeal(ownerId?: string) {
  const id = crypto.randomUUID().slice(0, 8);
  const customer = await prisma.customer.create({ data: { company: `ТОО ${id}` } });
  return prisma.deal.create({
    data: { title: `Сделка ${id}`, customerId: customer.id, ownerId, amount: 500_000 },
  });
}
const dealById = (id: string) => prisma.deal.findUniqueOrThrow({ where: { id } });
const changes = (dealId: string) =>
  prisma.dealStageChange.findMany({ where: { dealId }, orderBy: { id: "asc" } });

test("правка сделки сохраняет ответственного, проигрыш требует причину и пишется в историю", async ({
  page,
}) => {
  const manager = await makeUser("MANAGER");
  const deal = await makeDeal(manager.id);
  await login(page, manager.email, "/admin");
  await page.goto(`/admin/crm/deals?deal=${deal.id}`, { waitUntil: "networkidle" });
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Ответственный")).toHaveValue(manager.id);

  await dialog.getByLabel("Стадия").selectOption("LOST");
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(dialog.getByText("Укажите причину проигрыша")).toBeVisible();
  expect((await dealById(deal.id)).stage).toBe("NEW");

  await dialog.getByLabel("Причина проигрыша").fill("Выбрали другого поставщика");
  await dialog.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByText("Сделка обновлена")).toBeVisible();
  expect(await dealById(deal.id)).toMatchObject({
    stage: "LOST",
    ownerId: manager.id,
    lostReason: "Выбрали другого поставщика",
  });
  expect(await changes(deal.id)).toMatchObject([
    { from: "NEW", to: "LOST", reason: "Выбрали другого поставщика", actorEmail: manager.email },
  ]);
});

test("перенос карточки: стадия и история меняются, проигрыш спрашивает причину", async ({
  page,
}) => {
  const manager = await makeUser("MANAGER");
  const deal = await makeDeal();
  // Everything in view: if the page scrolls, the mouse picks up another card.
  const top = { targetPosition: { x: 140, y: 20 } };
  await page.setViewportSize({ width: 2300, height: 900 });
  await login(page, manager.email, "/admin");
  await page.goto("/admin/crm/deals", { waitUntil: "networkidle" });
  const card = page.locator("[draggable=true]", { hasText: deal.title });
  const column = (label: string) =>
    page.locator("div.w-72", { has: page.locator("span", { hasText: new RegExp(`^${label}$`) }) });

  await card.dragTo(column("Переговоры"), top);
  await expect.poll(async () => (await dealById(deal.id)).stage).toBe("NEGOTIATION");
  await page.reload({ waitUntil: "networkidle" });
  await card.dragTo(column("Проиграна"), top);
  await page.getByLabel("Причина проигрыша").fill("Нет бюджета");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect.poll(async () => (await dealById(deal.id)).lostReason).toBe("Нет бюджета");
  expect(await changes(deal.id)).toMatchObject([
    { from: "NEW", to: "NEGOTIATION" },
    { from: "NEGOTIATION", to: "LOST", reason: "Нет бюджета" },
  ]);
});

test("просроченная заявка и задача видны в списке дел и уходят из него", async ({ page }) => {
  const manager = await makeUser("MANAGER");
  const deal = await makeDeal(manager.id);
  const id = crypto.randomUUID().slice(0, 8);
  const quote = await prisma.quote.create({
    data: {
      company: `Заказчик ${id}`,
      name: "Асель",
      phone: "+7 700 000 00 00",
      message: "Нужен кабель",
      customerId: deal.customerId,
      createdAt: new Date(Date.now() - 5 * 24 * HOUR),
    },
  });
  await login(page, manager.email, "/admin");
  await page.goto(`/admin/crm/customers/${deal.customerId}`, { waitUntil: "networkidle" });
  await page.locator("select").first().selectOption("TASK");
  await page.getByPlaceholder("Тема").fill(`Позвонить ${id}`);
  const local = new Date(Date.now() - 2 * HOUR);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  await page.locator('input[type="datetime-local"]').fill(local.toISOString().slice(0, 16));
  await page.getByRole("button", { name: "Добавить" }).click();
  await expect(page.getByText("Активность добавлена")).toBeVisible();

  await page.goto("/admin/crm/tasks", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Мои/ }).click();
  const list = page.getByRole("region", { name: "Список дел" });
  const task = list.getByRole("listitem").filter({ hasText: `Позвонить ${id}` });
  await expect(task).toContainText("просрочено");
  await task.getByRole("button", { name: "Выполнено" }).click();
  await expect(task).toHaveCount(0);

  const request = page.getByRole("listitem").filter({ hasText: `Заказчик ${id}` });
  await list.getByRole("button", { name: /^Все/ }).click();
  await expect(request).toContainText("просрочено");
  await request.getByRole("link").click();
  await page.getByRole("button", { name: "Взять в работу" }).click();
  await expect(page.getByText("Статус обновлён")).toBeVisible();
  expect(await prisma.quoteReply.findUnique({ where: { quoteId: quote.id } })).toMatchObject({
    actorEmail: manager.email,
  });
  await page.goto("/admin/crm/tasks", { waitUntil: "networkidle" });
  await expect(request).toHaveCount(0);
});

test("сделка из заявки создаётся один раз", async ({ page }) => {
  const manager = await makeUser("MANAGER");
  const customer = await prisma.customer.create({ data: { company: "ТОО Заявка" } });
  const quote = await prisma.quote.create({
    data: {
      company: "ТОО Заявка",
      name: "Ерлан",
      phone: "+7 700 000 00 01",
      message: "КП",
      customerId: customer.id,
      items: { create: [{ title: "Кабель", qty: 2.5, amountTiyn: 100_100 }] },
    },
  });
  await login(page, manager.email, "/admin");
  await page.goto(`/admin/quotes?quote=${quote.id}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Создать сделку" }).click();
  await expect(page).toHaveURL(/\/admin\/crm\/deals\?deal=/);
  expect(await prisma.deal.findUnique({ where: { quoteId: quote.id } })).toMatchObject({
    amount: 250_250,
    ownerId: manager.id,
    customerId: customer.id,
  });
  await page.goto(`/admin/quotes?quote=${quote.id}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Открыть сделку" })).toBeVisible();
});

test("администратор настраивает стадии и срок, менеджер — нет", async ({ page, browser }) => {
  const admin = await makeUser("ADMIN");
  const deal = await makeDeal();
  await prisma.deal.update({
    where: { id: deal.id },
    data: { createdAt: new Date(Date.now() - 10 * 24 * HOUR) },
  });
  try {
    await login(page, admin.email, "/admin");
    await page.goto("/admin/crm/tasks", { waitUntil: "networkidle" });
    const stage = page.getByRole("form", { name: "Стадия Новая" });
    await stage.getByLabel("Норма, дней").fill("3");
    await stage.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: deal.title })).toContainText(
      "норма 3"
    );
    await page.getByLabel(/рабочих часов/).fill("4");
    await page.getByRole("button", { name: "Сохранить срок" }).click();
    await expect(page.getByText(/4 раб\. ч/)).toBeVisible();

    // The manager's page has no settings; a forged body must not help either.
    const manager = await makeUser("MANAGER");
    const other = await newVisitor(browser);
    await login(other, manager.email, "/admin");
    await other.goto("/admin/crm/tasks", { waitUntil: "networkidle" });
    await expect(other.getByRole("heading", { name: "Задачи и сроки" })).toBeVisible();
    await expect(other.getByText("Настройка сроков")).toHaveCount(0);

    // Someone demoted while the page is open.
    await prisma.user.update({ where: { id: admin.id }, data: { role: "MANAGER" } });
    await page.getByLabel(/рабочих часов/).fill("5");
    await page.getByRole("button", { name: "Сохранить срок" }).click();
    await expect(page.getByText(/Связь прервалась|Недостаточно прав/)).toBeVisible();
    expect(await prisma.crmSetting.findUnique({ where: { id: "default" } })).toMatchObject({
      replyHours: 4,
    });
  } finally {
    await prisma.crmSetting.deleteMany();
    await prisma.dealStageSetting.deleteMany();
  }
});

test("подделанный запрос не закроет сделку как проигранную без причины", async ({ page }) => {
  const manager = await makeUser("MANAGER");
  const deal = await makeDeal(manager.id);
  await login(page, manager.email, "/admin");
  await page.goto(`/admin/crm/deals?deal=${deal.id}`, { waitUntil: "networkidle" });
  await tamper(page, '"stage":"NEW"', '"stage":"LOST"');
  await page.getByRole("dialog").getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByText("Проверьте заполнение формы")).toBeVisible();
  expect((await dealById(deal.id)).stage).toBe("NEW");
});

test("сохранение с устаревшей страницы не возвращает прежнюю стадию", async ({ page }) => {
  const manager = await makeUser("MANAGER");
  const deal = await makeDeal(manager.id);
  await login(page, manager.email, "/admin");
  await page.goto(`/admin/crm/deals?deal=${deal.id}`, { waitUntil: "networkidle" });
  await prisma.deal.update({ where: { id: deal.id }, data: { stage: "WON" } });
  await page.getByRole("dialog").getByLabel("Название сделки").fill("Другое название");
  await page.getByRole("dialog").getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByText("Стадию уже изменил другой сотрудник")).toBeVisible();
  expect(await dealById(deal.id)).toMatchObject({ stage: "WON", title: deal.title });
});

test("заказ дороже 21,5 млн ₸ с дробным количеством создаётся с верной суммой", async ({
  page,
}) => {
  const manager = await makeUser("MANAGER");
  const quote = await prisma.quote.create({
    data: {
      company: "ТОО Крупный объект",
      name: "Марат",
      phone: "+7 700 000 00 02",
      message: "КП",
      status: "WON",
      items: { create: [{ title: "Кабель", qty: 2500.333, unit: "м", amountTiyn: 1_200_000 }] },
    },
  });
  await login(page, manager.email, "/admin");
  await page.goto(`/admin/quotes?quote=${quote.id}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Создать заказ" }).click();
  await expect(page).toHaveURL(/\/admin\/orders\/.+/);
  await expect(page.getByText(/30\s003\s996\s₸/).first()).toBeVisible();
});
