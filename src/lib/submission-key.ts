import { createHash } from "node:crypto";

/**
 * Identifies one public form submission: the id the form made up plus what was
 * sent. A corrected resend has different content, so it is saved as new; the
 * bot-check token changes on every attempt and doesn't count.
 */
export function submissionKey(
  form: string,
  data: { submissionId?: string; turnstileToken?: string }
): string | null {
  if (!data.submissionId) return null;
  const { turnstileToken: _token, ...content } = data;
  return createHash("sha256")
    .update(form + JSON.stringify(content))
    .digest("hex");
}
