import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const activityAdminRepository = {
  create(data: Prisma.ActivityCreateInput) {
    return prisma.activity.create({ data });
  },
  remove(id: string) {
    return prisma.activity.delete({ where: { id } });
  },
  toggleDone(id: string, done: boolean) {
    return prisma.activity.update({ where: { id }, data: { done } });
  },
};
