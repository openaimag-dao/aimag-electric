import { expect, test, type Browser, type Page } from "@playwright/test";
import { PrismaClient, type UserRole } from "@prisma/client";
import { hash } from "bcryptjs";

/**
 * Who can do what, checked against the running app and a real database.
 * Requests are tampered with on the wire where a button wouldn't allow it —
 * a Server Action is a public endpoint, hiding the button protects nothing.
 */
const prisma = new PrismaClient();
test.afterAll(() => prisma.$disconnect());

const PASSWORD = "Correct-horse-42";

async function makeUser(role: UserRole, password = PASSWORD) {
  const email = `${role.toLowerCase()}-${crypto.randomUUID()}@example.test`;
  return prisma.user.create({
    data: { email, name: `Тест ${role}`, role, passwordHash: await hash(password, 10) },
  });
}

/** Own address per page, so the tests don't use up each other's limits. */
async function newVisitor(browser: Browser): Promise<Page> {
  const octet = () => Math.floor(Math.random() * 250) + 1;
  const context = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` },
  });
  return context.newPage();
}

async function submitLogin(page: Page, email: string, password: string) {
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
}

async function login(page: Page, email: string, to = "/account") {
  await page.goto(`/login?callbackUrl=${to}`);
  await submitLogin(page, email, PASSWORD);
  await expect(page).toHaveURL((url) => url.pathname === to);
}

/** Rewrites the body of the next Server Action sent from this page. */
async function tamper(page: Page, from: string | RegExp, to: string) {
  await page.route("**/*", async (route) => {
    const request = route.request();
    const body = request.postData();
    if (!request.headers()["next-action"] || !body) return route.continue();
    await route.continue({ postData: body.replace(from, to) });
  });
}

test("менеджер не может создать администратора, даже подделав запрос", async ({ browser }) => {
  const manager = await makeUser("MANAGER");
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/users");
  const email = `escalated-${crypto.randomUUID()}@example.test`;

  await page.getByRole("button", { name: "Добавить пользователя" }).click();
  await page.getByRole("dialog").getByLabel("E-mail").fill(email);
  await tamper(page, '"role":"CUSTOMER"', '"role":"ADMIN"');
  await page.getByRole("dialog").getByRole("button", { name: "Создать" }).click();

  await expect
    .poll(() =>
      prisma.auditLog.count({ where: { actorId: manager.id, entity: "User", action: "CREATE" } })
    )
    .toBeGreaterThan(0);
  expect(await prisma.user.count({ where: { email } })).toBe(0);
});

test("менеджер не видит действий над сотрудниками и ролей выше клиента", async ({ browser }) => {
  const [manager, admin] = [await makeUser("MANAGER"), await makeUser("ADMIN")];
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin/users");
  await page.getByPlaceholder("Поиск по имени").fill(admin.email);
  const row = page.locator("tbody tr").filter({ hasText: admin.email });
  await expect(row).toHaveCount(1);
  await expect(row.getByRole("button", { name: "Действия" })).toHaveCount(0);
});

test("понижение роли и сброс пароля действуют сразу, а не через месяц", async ({ browser }) => {
  const manager = await makeUser("MANAGER");
  const page = await newVisitor(browser);
  await login(page, manager.email, "/admin");
  await prisma.user.update({ where: { id: manager.id }, data: { role: "CUSTOMER" } });
  await page.goto("/admin/quotes");
  await expect(page).toHaveURL((url) => url.pathname === "/account");

  await prisma.user.update({
    where: { id: manager.id },
    data: { passwordHash: await hash("Another-pass-43", 10) },
  });
  await page.goto("/account");
  await expect(page).toHaveURL((url) => url.pathname === "/login");
});

test("данные для импорта не отдаются без входа", async ({ browser, baseURL }) => {
  const manager = await makeUser("MANAGER");
  const page = await newVisitor(browser);
  const actionIds = new Set<string>();
  page.on("request", (r) => {
    const id = r.headers()["next-action"];
    if (id) actionIds.add(id);
  });
  await login(page, manager.email, "/admin/import");
  const { sku } = await prisma.product.findFirstOrThrow({ where: { published: true } });
  await page.goto("/admin/import", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Товары/ }).click();
  actionIds.clear();
  await page.locator('input[type="file"]').setInputFiles({
    name: "p.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`sku,title,category,brand\n${sku},Test,x,y\n`),
  });
  await expect.poll(() => actionIds.size).toBeGreaterThan(0);

  const stranger = await newVisitor(browser);
  for (const id of actionIds) {
    // Posted to a public page: the middleware only guards /admin addresses.
    const res = await stranger.request.post(`${baseURL}/login`, {
      headers: { "next-action": id, "content-type": "text/plain;charset=UTF-8" },
      data: "[]",
    });
    expect(await res.text()).not.toContain(sku);
  }
});

test("вошедший клиент отправляет заявку и видит её в кабинете", async ({ browser }) => {
  const customer = await makeUser("CUSTOMER");
  const page = await newVisitor(browser);
  await login(page, customer.email);
  const company = `ТОО Проверка ${crypto.randomUUID().slice(0, 8)}`;
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByLabel("Компания").fill(company);
  await page.getByLabel("Контактное лицо").fill("Тест");
  await page.getByLabel("Телефон").fill("+7 700 000 00 00");
  await page.getByLabel("Что нужно").fill("Кабель ВВГнг 3х2,5 — 100 м");
  await page.getByRole("button", { name: "Отправить заявку", exact: true }).click();
  await expect
    .poll(async () => (await prisma.quote.findFirst({ where: { company } }))?.userId)
    .toBe(customer.id);
});

test("после десяти неверных паролей вход блокируется, даже с верным", async ({ browser }) => {
  const customer = await makeUser("CUSTOMER");
  const page = await newVisitor(browser);
  await page.goto("/login");
  for (let i = 0; i < 10; i++) {
    const answered = page.waitForResponse((r) => r.url().includes("/callback/credentials"));
    await submitLogin(page, customer.email, `wrong-${i}`);
    await answered;
  }
  await submitLogin(page, customer.email, PASSWORD);
  await expect(page.getByText("Слишком много попыток входа")).toBeVisible();
  const failures = await prisma.auditLog.findMany({
    where: { entityId: customer.id, summary: { startsWith: "Неудачный вход" } },
  });
  expect(failures.length).toBe(10);
  expect(JSON.stringify(failures)).not.toContain("wrong-");
});

test("с опубликованным паролем войти нельзя", async ({ browser }) => {
  const user = await makeUser("MANAGER", "aimag123");
  const page = await newVisitor(browser);
  await page.goto("/login");
  await submitLogin(page, user.email, "aimag123");
  await expect(page.getByText("Неверный e-mail или пароль")).toBeVisible();
});

test("файл не того типа и чужая ссылка в заявке не принимаются", async ({ browser }) => {
  const page = await newVisitor(browser);
  await page.goto("/", { waitUntil: "networkidle" });
  await page
    .locator('input[type="file"]')
    .last()
    .setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: Buffer.from("<html><script>alert(1)</script></html>"),
    });
  await expect(page.getByText(/Поддерживаются только изображения/)).toBeVisible();

  const company = `ТОО Подделка ${crypto.randomUUID().slice(0, 8)}`;
  await page.getByLabel("Компания").fill(company);
  await page.getByLabel("Контактное лицо").fill("Тест");
  await page.getByLabel("Телефон").fill("+7 700 000 00 00");
  await page.getByLabel("Что нужно").fill("Проверка ссылки");
  await tamper(
    page,
    '"documents":[]',
    '"documents":[{"title":"Счёт","url":"https://evil.example/login","size":"1 КБ"}]'
  );
  await page.getByRole("button", { name: "Отправить заявку", exact: true }).click();
  await expect(page.getByText("Прикрепите файл заново через форму")).toBeVisible();
  expect(await prisma.quote.count({ where: { company } })).toBe(0);
});
