import { createHash } from "node:crypto";

/**
 * Short fingerprint of the stored password hash, kept in the (encrypted)
 * session token. Changing or resetting a password changes the stamp, which
 * signs out every session issued before it.
 */
export function passwordStamp(passwordHash: string | null): string {
  return createHash("sha256")
    .update(passwordHash ?? "")
    .digest("hex")
    .slice(0, 16);
}
