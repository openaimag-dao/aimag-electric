/**
 * Password rules shared by registration, the admin user form and sign-in.
 *
 * PUBLISHED_PASSWORDS are values that have ever been written down in this
 * repository's docs or seed. Anyone can read them, so they are never accepted
 * — not for a new account, and not at sign-in even if an old account still
 * has one. An administrator sets a new password in /admin/users to let such
 * an account back in.
 */
export const PUBLISHED_PASSWORDS: ReadonlySet<string> = new Set(["aimag123"]);

export const MIN_PASSWORD_LENGTH = 8;
export const MIN_STAFF_PASSWORD_LENGTH = 12;

export function isPublishedPassword(password: string): boolean {
  return PUBLISHED_PASSWORDS.has(password.trim().toLowerCase());
}

/** Returns a message when the password can't be used for this role, or null when it's fine. */
export function passwordProblem(password: string, role: string): string | null {
  if (isPublishedPassword(password)) {
    return "Этот пароль опубликован в открытом доступе — придумайте другой";
  }
  const staff = role === "ADMIN" || role === "MANAGER";
  const min = staff ? MIN_STAFF_PASSWORD_LENGTH : MIN_PASSWORD_LENGTH;
  if (password.length < min) {
    return staff ? `Для сотрудников — минимум ${min} символов` : `Минимум ${min} символов`;
  }
  return null;
}
