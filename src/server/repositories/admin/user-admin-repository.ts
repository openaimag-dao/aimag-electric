import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const userAdminRepository = {
  list() {
    return prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { quotes: true } } },
    });
  },
  byId(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },
  /**
   * Finds an account whatever letter case its e-mail was saved in. Raw SQL on
   * purpose: Prisma's `mode: "insensitive"` compiles to ILIKE, where "_" and
   * "%" in the typed address would match other people's accounts.
   * Never returns the full row — no passwordHash.
   */
  async findByEmail(
    email: string
  ): Promise<{ id: string; name: string | null; email: string } | null> {
    const address = email.trim();
    const rows = await prisma.$queryRaw<{ id: string; name: string | null; email: string }[]>`
      SELECT "id", "name", "email" FROM "User"
      WHERE lower("email") = lower(${address})
      ORDER BY ("email" = ${address}) DESC
      LIMIT 1`;
    return rows[0] ?? null;
  },
  create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  },
  update(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data });
  },
  remove(id: string) {
    return prisma.user.delete({ where: { id } });
  },
};
