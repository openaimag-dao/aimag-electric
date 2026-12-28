/**
 * Creates the first administrator of a new installation.
 *
 *   ADMIN_EMAIL=you@company.kz npm run admin:create
 *
 * Asks for the password (not echoed, not taken from the command line, where
 * it would land in the shell history). Only ever adds an account: an existing
 * one is left alone — change its password in /admin/users.
 */
import "dotenv/config";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

import { passwordProblem } from "../../src/lib/security/passwords";

function askHidden(question: string): Promise<string> {
  process.stdout.write(question);
  const silent = new Writable({ write: (_chunk, _enc, done) => done() });
  const rl = createInterface({ input: process.stdin, output: silent, terminal: true });
  return new Promise((resolve) =>
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    })
  );
}

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Укажите ADMIN_EMAIL — почту администратора");
  }
  const prisma = new PrismaClient();
  try {
    const host = new URL(process.env.DATABASE_URL ?? "").hostname;
    console.log(`База: ${host}. Новый администратор: ${email}`);
    if (await prisma.user.findFirst({ where: { email } })) {
      throw new Error("Такой пользователь уже есть — ничего не изменено");
    }
    const password = await askHidden("Пароль (не короче 12 символов): ");
    const problem = passwordProblem(password, "ADMIN");
    if (problem) throw new Error(problem);
    const user = await prisma.user.create({
      data: { email, role: "ADMIN", passwordHash: await hash(password, 10) },
    });
    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "User",
        entityId: user.id,
        summary: `Администратор создан скриптом admin:create: ${email}`,
      },
    });
    console.log("Готово.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
