import "server-only";

import { headers } from "next/headers";

import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { clientIp } from "@/lib/security/client-ip";

type AuditAction = "LOGIN" | "LOGOUT" | "CREATE" | "UPDATE" | "DELETE" | "IMPORT" | "EXPORT";

interface AuditInput {
  action: AuditAction;
  entity: string;
  entityId?: string;
  summary: string;
  /** Never put passwords, tokens or secrets here. */
  meta?: Record<string, unknown>;
  /** Defaults to the current request's address. */
  ip?: string;
  /** Who did it. Defaults to the signed-in user; null = nobody signed in. */
  actor?: { id: string; email: string | null } | null;
}

async function requestIp(): Promise<string | null> {
  try {
    const ip = clientIp(await headers());
    return ip === "unknown" ? null : ip;
  } catch {
    return null; // not inside a request (a script, a background task)
  }
}

async function signedInUser() {
  // Imported lazily: session → auth options → audit would otherwise be a cycle.
  const { currentUser } = await import("@/server/auth/session");
  return currentUser();
}

/**
 * Records an audit entry and mirrors it to the structured log. Never throws —
 * auditing must not break the primary operation.
 */
export async function audit(input: AuditInput): Promise<void> {
  try {
    const actor = input.actor === undefined ? await signedInUser() : input.actor;
    await prisma.auditLog.create({
      data: {
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        summary: input.summary,
        meta: input.meta ? (input.meta as object) : undefined,
        actorId: actor?.id ?? null,
        actorEmail: actor?.email ?? null,
        ip: input.ip ?? (await requestIp()),
      },
    });
    logger.info("audit", {
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      actor: actor?.email,
    });
  } catch (e) {
    logger.error("audit.failed", { error: String(e), action: input.action, entity: input.entity });
  }
}
