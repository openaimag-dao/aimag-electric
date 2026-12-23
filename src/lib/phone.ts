/**
 * Reduces a phone number to its last 10 digits — the actual subscriber
 * number in Kazakhstan/Russia numbering, independent of how the country/
 * trunk prefix was written (`+7`, `8`, `7`, with or without spacing).
 * Returns null when there aren't enough digits to identify a real
 * subscriber, so short or garbage input never produces a false match.
 */
export function normalizePhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return digits.slice(-10);
}

/**
 * Pretty-prints a Kazakhstan/Russia mobile or city number once it is
 * complete — "87012345678", "7012345678", "+7(701)234-56-78" all become
 * "+7 701 234 56 78". Anything else (short, foreign, extensions) is
 * returned untouched, so formatting never changes what was meant.
 */
export function formatKzPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local =
    digits.length === 10
      ? digits
      : digits.length === 11 && (digits[0] === "7" || digits[0] === "8")
        ? digits.slice(1)
        : null;
  if (!local || /[a-zа-я]/i.test(phone)) return phone;
  return `+7 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6, 8)} ${local.slice(8)}`;
}
