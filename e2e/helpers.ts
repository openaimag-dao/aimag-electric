import { expect, type Browser, type Page } from "@playwright/test";
import { PrismaClient, type UserRole } from "@prisma/client";
import { hash } from "bcryptjs";

export const prisma = new PrismaClient();

export const PASSWORD = "Correct-horse-42";

export async function makeUser(role: UserRole, password = PASSWORD) {
  const email = `${role.toLowerCase()}-${crypto.randomUUID()}@example.test`;
  return prisma.user.create({
    data: { email, name: `Тест ${role}`, role, passwordHash: await hash(password, 10) },
  });
}

/** Own address per page, so the tests don't use up each other's limits. */
export async function newVisitor(browser: Browser): Promise<Page> {
  const octet = () => Math.floor(Math.random() * 250) + 1;
  const context = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` },
  });
  return context.newPage();
}

export async function submitLogin(page: Page, email: string, password: string) {
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
}

export async function login(page: Page, email: string, to = "/account") {
  await page.goto(`/login?callbackUrl=${to}`);
  await submitLogin(page, email, PASSWORD);
  await expect(page).toHaveURL((url) => url.pathname === to);
}

/** Rewrites the body of the next Server Action sent from this page. */
export async function tamper(page: Page, from: string | RegExp, to: string) {
  await page.route("**/*", async (route) => {
    const request = route.request();
    const body = request.postData();
    if (!request.headers()["next-action"] || !body) return route.continue();
    await route.continue({ postData: body.replace(from, to) });
  });
}
