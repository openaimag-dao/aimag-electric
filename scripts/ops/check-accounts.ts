/**
 * Read-only check of the accounts in DATABASE_URL: who has a password that was
 * ever published in this repository, and who holds a staff role. Changes
 * nothing. Exit code 1 means something needs attention.
 *
 *   npm run accounts:check
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { compare } from "bcryptjs";

import { PUBLISHED_PASSWORDS } from "../../src/lib/security/passwords";

async function main() {
  const prisma = new PrismaClient();
  try {
    const users = await prisma.user.findMany({
      select: { email: true, role: true, passwordHash: true },
      orderBy: [{ role: "asc" }, { email: "asc" }],
    });
    const exposed: string[] = [];
    for (const user of users) {
      if (!user.passwordHash) continue;
      for (const password of PUBLISHED_PASSWORDS) {
        if (await compare(password, user.passwordHash))
          exposed.push(`${user.email} (${user.role})`);
      }
    }
    const staff = users.filter((u) => u.role !== "CUSTOMER");
    console.log(`Учётных записей: ${users.length}`);
    console.log("Сотрудники:", staff.map((u) => `${u.email} (${u.role})`).join(", ") || "нет");
    console.log("С опубликованным паролем:", exposed.join(", ") || "нет");
    process.exitCode = exposed.length > 0 ? 1 : 0;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
