import { beforeEach, describe, expect, it, vi } from "vitest";

import { passwordStamp } from "./password-stamp";

const getServerSession = vi.hoisted(() => vi.fn());
const findUnique = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("react", () => ({ cache: (fn: unknown) => fn }));
vi.mock("next-auth", () => ({ getServerSession }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique } } }));
vi.mock("@/server/auth/options", () => ({ authOptions: {} }));

import { currentUser } from "./session";

const account = { id: "u1", email: "a@b.kz", name: "А", role: "CUSTOMER", passwordHash: "hash" };
const session = (over = {}) => ({
  user: { id: "u1", role: "ADMIN", stamp: passwordStamp("hash"), ...over },
});

describe("currentUser", () => {
  beforeEach(() => {
    getServerSession.mockResolvedValue(session());
    findUnique.mockResolvedValue(account);
  });

  it("отдаёт id и роль из базы, а не из токена", async () => {
    expect(await currentUser()).toEqual({ id: "u1", email: "a@b.kz", name: "А", role: "CUSTOMER" });
  });
  it("удалённый пользователь не вошёл", async () => {
    findUnique.mockResolvedValue(null);
    expect(await currentUser()).toBeNull();
  });
  it("после смены пароля старая сессия недействительна", async () => {
    findUnique.mockResolvedValue({ ...account, passwordHash: "new" });
    expect(await currentUser()).toBeNull();
  });
  it("сессия без отметки пароля (выданная до обновления) недействительна", async () => {
    getServerSession.mockResolvedValue(session({ stamp: undefined }));
    expect(await currentUser()).toBeNull();
  });
});
