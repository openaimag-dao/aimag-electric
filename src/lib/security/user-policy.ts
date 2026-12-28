/**
 * Who may create, change and delete user accounts. Pure rules, no I/O, so
 * every combination is covered by user-policy.test.ts; the Server Actions in
 * server/actions/admin/user-actions.ts only fetch the facts and ask here.
 *
 * - ADMIN manages every account, except that nobody can lower their own role
 *   or delete themselves — so at least one administrator always remains.
 * - MANAGER works with customer accounts only: may create, edit and delete
 *   CUSTOMER users, never staff ones, and never grants a staff role.
 */
export interface PolicyUser {
  id: string;
  role: string;
}

const NOT_ALLOWED = "Недостаточно прав для этого действия";

export function createUserProblem(actor: PolicyUser, newRole: string): string | null {
  if (actor.role === "ADMIN") return null;
  if (actor.role === "MANAGER") {
    return newRole === "CUSTOMER"
      ? null
      : "Создавать сотрудников и администраторов может только администратор";
  }
  return NOT_ALLOWED;
}

export function updateUserProblem(
  actor: PolicyUser,
  target: PolicyUser,
  newRole: string
): string | null {
  if (actor.role === "ADMIN") {
    return actor.id === target.id && newRole !== "ADMIN"
      ? "Нельзя понизить собственную роль — попросите другого администратора"
      : null;
  }
  if (actor.role === "MANAGER") {
    if (target.role !== "CUSTOMER") {
      return "Изменять учётные записи сотрудников может только администратор";
    }
    return newRole === "CUSTOMER" ? null : "Назначать роли может только администратор";
  }
  return NOT_ALLOWED;
}

export function deleteUserProblem(actor: PolicyUser, target: PolicyUser): string | null {
  if (actor.id === target.id) return "Нельзя удалить собственную учётную запись";
  if (actor.role === "ADMIN") return null;
  if (actor.role === "MANAGER") {
    return target.role === "CUSTOMER"
      ? null
      : "Удалять учётные записи сотрудников может только администратор";
  }
  return NOT_ALLOWED;
}
