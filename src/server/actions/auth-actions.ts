"use server";

import { headers } from "next/headers";
import { hash } from "bcryptjs";

import { registerSchema } from "@/lib/validations/auth";
import { clientIp } from "@/lib/security/client-ip";
import { passwordProblem } from "@/lib/security/passwords";
import { sharedRateLimit } from "@/lib/security/shared-rate-limit";
import { botCheckProblem } from "@/lib/security/turnstile";
import { ok, fail, validate, prismaError, type ActionResult } from "@/server/actions/action-result";
import { audit } from "@/server/audit";
import { userAdminRepository } from "@/server/repositories/admin";

export async function registerUser(input: unknown): Promise<ActionResult> {
  const ip = clientIp(await headers());
  // Also caps how fast someone can probe which addresses are registered.
  const limit = await sharedRateLimit(`register:${ip}`, 10, 15 * 60_000);
  if (!limit.ok) return fail("Слишком много попыток. Подождите 15 минут и попробуйте снова.");

  const v = validate(registerSchema, input);
  if (!v.success) return v.result;

  const weak = passwordProblem(v.data.password, "CUSTOMER");
  if (weak) return fail(weak, { password: weak });

  const botProblem = await botCheckProblem("register", v.data.turnstileToken, ip);
  if (botProblem) return fail(botProblem);

  if (await userAdminRepository.findByEmail(v.data.email)) {
    return fail("Пользователь с таким e-mail уже зарегистрирован", {
      email: "Уже зарегистрирован — войдите в личный кабинет",
    });
  }

  try {
    const user = await userAdminRepository.create({
      name: v.data.name,
      email: v.data.email.toLowerCase(),
      company: v.data.company || null,
      phone: v.data.phone || null,
      passwordHash: await hash(v.data.password, 10),
      role: "CUSTOMER",
    });
    await audit({
      action: "CREATE",
      entity: "User",
      entityId: user.id,
      summary: `Регистрация: ${user.email}`,
      meta: { result: "ok", source: "register" },
      ip,
      actor: { id: user.id, email: user.email },
    });
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}
