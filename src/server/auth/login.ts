import "server-only";

import { compare } from "bcryptjs";

import { isPublishedPassword } from "@/lib/security/passwords";
import { sharedRateLimit } from "@/lib/security/shared-rate-limit";
import { audit } from "@/server/audit";
import { passwordStamp } from "@/server/auth/password-stamp";
import { userAdminRepository } from "@/server/repositories/admin/user-admin-repository";

/** Shown by the login form; NextAuth passes a thrown message through as `error`. */
export const LOGIN_RATE_LIMITED = "RateLimited";

const WINDOW_MS = 15 * 60_000;
/** Compared against when the account doesn't exist, so the answer takes as long either way. */
const DUMMY_HASH = "$2b$10$2tx7a04Nc1dIdUUP0sRdz.Zzd1ibnxK8c2a4F2.EmUFsAMoghWvY.";

function logFailure(email: string, ip: string, reason: string, userId?: string) {
  // People sometimes type the password into the e-mail field — only record
  // something that looks like an address.
  const shown = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.slice(0, 160) : "(не e-mail)";
  return audit({
    action: "LOGIN",
    entity: "User",
    entityId: userId,
    summary: `Неудачный вход: ${shown}`,
    meta: { result: "failed", reason },
    ip,
    actor: null,
  });
}

/**
 * Checks an e-mail + password pair. Attempts are counted per address and per
 * IP in a store shared by all server instances; every failure is audited.
 */
export async function verifyLogin(rawEmail: string, password: string, ip: string) {
  const email = rawEmail.trim();
  const key = email.toLowerCase();

  const limits = await Promise.all([
    sharedRateLimit(`login:${key}:${ip}`, 10, WINDOW_MS),
    sharedRateLimit(`login-ip:${ip}`, 50, WINDOW_MS),
    // Slows guessing one account from many addresses.
    sharedRateLimit(`login-email:${key}`, 50, WINDOW_MS),
  ]);
  if (limits.some((l) => !l.ok)) {
    // Once per window, not once per blocked request.
    if ((await sharedRateLimit(`login-blocked:${key}:${ip}`, 1, WINDOW_MS)).ok) {
      await logFailure(email, ip, "rate_limited");
    }
    throw new Error(LOGIN_RATE_LIMITED);
  }

  const found = await userAdminRepository.findByEmail(email);
  const user = found && (await userAdminRepository.byId(found.id));
  const valid = await compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user?.passwordHash || !valid) {
    await logFailure(email, ip, user ? "wrong_password" : "unknown_user", user?.id);
    return null;
  }
  if (isPublishedPassword(password)) {
    await logFailure(email, ip, "published_password", user.id);
    return null;
  }
  return {
    id: user.id,
    email: user.email,
    name: user.name ?? undefined,
    role: user.role,
    stamp: passwordStamp(user.passwordHash),
  };
}
