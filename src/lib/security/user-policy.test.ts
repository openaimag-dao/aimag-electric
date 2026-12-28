import { describe, expect, it } from "vitest";

import { createUserProblem, deleteUserProblem, updateUserProblem } from "./user-policy";

const admin = { id: "a1", role: "ADMIN" };
const otherAdmin = { id: "a2", role: "ADMIN" };
const manager = { id: "m1", role: "MANAGER" };
const otherManager = { id: "m2", role: "MANAGER" };
const customer = { id: "c1", role: "CUSTOMER" };

describe("менеджер", () => {
  it("не может создать администратора или менеджера", () => {
    expect(createUserProblem(manager, "ADMIN")).toBeTruthy();
    expect(createUserProblem(manager, "MANAGER")).toBeTruthy();
    expect(createUserProblem(manager, "CUSTOMER")).toBeNull();
  });
  it("не может повысить себя или клиента", () => {
    expect(updateUserProblem(manager, manager, "ADMIN")).toBeTruthy();
    expect(updateUserProblem(manager, customer, "ADMIN")).toBeTruthy();
    expect(updateUserProblem(manager, customer, "MANAGER")).toBeTruthy();
  });
  it("не может менять и удалять сотрудников, даже не трогая роль", () => {
    for (const target of [admin, otherManager]) {
      expect(updateUserProblem(manager, target, target.role)).toBeTruthy();
      expect(updateUserProblem(manager, target, "CUSTOMER")).toBeTruthy();
      expect(deleteUserProblem(manager, target)).toBeTruthy();
    }
  });
  it("по-прежнему ведёт учётные записи клиентов", () => {
    expect(updateUserProblem(manager, customer, "CUSTOMER")).toBeNull();
    expect(deleteUserProblem(manager, customer)).toBeNull();
  });
});

describe("администратор", () => {
  it("управляет всеми остальными", () => {
    expect(createUserProblem(admin, "ADMIN")).toBeNull();
    expect(updateUserProblem(admin, otherAdmin, "MANAGER")).toBeNull();
    expect(deleteUserProblem(admin, manager)).toBeNull();
  });
  it("не может понизить или удалить себя — хотя бы один всегда остаётся", () => {
    expect(updateUserProblem(admin, admin, "MANAGER")).toBeTruthy();
    expect(updateUserProblem(admin, admin, "ADMIN")).toBeNull();
    expect(deleteUserProblem(admin, admin)).toBeTruthy();
  });
});

it("клиент не управляет никем, включая себя", () => {
  expect(createUserProblem(customer, "CUSTOMER")).toBeTruthy();
  expect(updateUserProblem(customer, customer, "CUSTOMER")).toBeTruthy();
  expect(deleteUserProblem(customer, manager)).toBeTruthy();
});
