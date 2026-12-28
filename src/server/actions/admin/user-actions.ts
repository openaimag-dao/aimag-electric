"use server";

import { revalidatePath } from "next/cache";
import { hash } from "bcryptjs";

import { userAdminRepository } from "@/server/repositories/admin";
import { userFormSchema } from "@/lib/validations/admin";
import { ok, fail, validate, prismaError, type ActionResult } from "@/server/actions/action-result";
import { requireStaff } from "@/lib/security/rbac";
import { passwordProblem } from "@/lib/security/passwords";
import {
  createUserProblem,
  deleteUserProblem,
  updateUserProblem,
} from "@/lib/security/user-policy";
import { audit } from "@/server/audit";

const NOT_FOUND = "Пользователь не найден";

function revalidate() {
  revalidatePath("/admin/users");
}

/** A refused attempt to change accounts is itself worth a line in the journal. */
async function refuse(
  action: "CREATE" | "UPDATE" | "DELETE",
  problem: string,
  meta: Record<string, unknown>,
  entityId?: string
): Promise<ActionResult> {
  await audit({
    action,
    entity: "User",
    entityId,
    summary: `Отказано: ${problem}`,
    meta: { ...meta, result: "denied" },
  });
  return fail(problem);
}

export async function createUser(input: unknown): Promise<ActionResult> {
  const actor = await requireStaff();
  const v = validate(userFormSchema, input);
  if (!v.success) return v.result;

  const denied = createUserProblem(actor, v.data.role);
  if (denied) return refuse("CREATE", denied, { email: v.data.email, role: v.data.role });
  const weak = v.data.password ? passwordProblem(v.data.password, v.data.role) : null;
  if (weak) return fail(weak, { password: weak });

  try {
    if (await userAdminRepository.findByEmail(v.data.email)) {
      return fail("Пользователь с таким e-mail уже есть", { email: "Уже зарегистрирован" });
    }
    const user = await userAdminRepository.create({
      name: v.data.name || null,
      email: v.data.email.toLowerCase(),
      role: v.data.role,
      company: v.data.company || null,
      phone: v.data.phone || null,
      passwordHash: v.data.password ? await hash(v.data.password, 10) : null,
    });
    // Never include the password/hash in the audit meta — role and email are
    // the security-relevant fields, the credential itself is not audit data.
    await audit({
      action: "CREATE",
      entity: "User",
      entityId: user.id,
      summary: `Пользователь создан: ${user.email} (${user.role})`,
      meta: { email: user.email, role: user.role, result: "ok" },
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function updateUser(id: string, input: unknown): Promise<ActionResult> {
  const actor = await requireStaff();
  const v = validate(userFormSchema, input);
  if (!v.success) return v.result;

  const target = await userAdminRepository.byId(id);
  if (!target) return fail(NOT_FOUND);
  const denied = updateUserProblem(actor, target, v.data.role);
  if (denied) {
    return refuse("UPDATE", denied, { role: target.role, requestedRole: v.data.role }, id);
  }
  const weak = v.data.password ? passwordProblem(v.data.password, v.data.role) : null;
  if (weak) return fail(weak, { password: weak });

  try {
    await userAdminRepository.update(id, {
      name: v.data.name || null,
      email: v.data.email,
      role: v.data.role,
      company: v.data.company || null,
      phone: v.data.phone || null,
      // Blank password field on edit means "keep current password" — never
      // silently clear an existing hash just because the field was left empty.
      ...(v.data.password ? { passwordHash: await hash(v.data.password, 10) } : {}),
    });
    const roleChange =
      target.role === v.data.role ? v.data.role : `${target.role} → ${v.data.role}`;
    await audit({
      action: "UPDATE",
      entity: "User",
      entityId: id,
      summary: `Пользователь изменён: ${v.data.email} (${roleChange})${v.data.password ? ", пароль сброшен" : ""}`,
      meta: {
        before: { email: target.email, role: target.role },
        after: { email: v.data.email, role: v.data.role },
        passwordReset: Boolean(v.data.password),
        result: "ok",
      },
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function deleteUser(id: string): Promise<ActionResult> {
  const actor = await requireStaff();
  const target = await userAdminRepository.byId(id);
  if (!target) return fail(NOT_FOUND);
  const denied = deleteUserProblem(actor, target);
  if (denied) return refuse("DELETE", denied, { email: target.email, role: target.role }, id);

  try {
    await userAdminRepository.remove(id);
    await audit({
      action: "DELETE",
      entity: "User",
      entityId: id,
      summary: `Пользователь удалён: ${target.email} (${target.role})`,
      meta: { email: target.email, role: target.role, result: "ok" },
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}
