import "server-only";

import { cache } from "react";
import { getServerSession } from "next-auth";

import { prisma } from "@/lib/prisma";
import { authOptions } from "@/server/auth/options";
import { passwordStamp } from "@/server/auth/password-stamp";

export interface SessionUser {
  id: string;
  email: string;
  name?: string | null;
  role: string;
}

/** Returns the current session (or null) on the server. */
export function auth() {
  return getServerSession(authOptions);
}

/**
 * Returns the current user, or null if not signed in.
 *
 * The session token only says who signed in. The role — and whether the
 * account still exists with the same password — is read from the database,
 * so a demotion, deletion or password reset takes effect on the next request
 * instead of when the token expires. Cached per request.
 */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true, passwordHash: true },
  });
  if (!user || passwordStamp(user.passwordHash) !== session.user.stamp) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
});

/** True if the user holds a staff role (admin or manager). */
export function isStaff(role: string | undefined): boolean {
  return role === "ADMIN" || role === "MANAGER";
}
