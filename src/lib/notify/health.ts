/**
 * Whether staff will actually hear about a new quote. Only booleans leave
 * this function — never a key, token or address.
 */
export interface NotifyHealth {
  telegram: boolean;
  email: boolean;
  /**
   * Email goes out from Resend's shared sandbox sender (no NOTIFY_EMAIL_FROM):
   * Resend then delivers only to the Resend account owner's own address.
   */
  emailSandboxSender: boolean;
}

export function notifyHealth(env: Record<string, string | undefined>): NotifyHealth {
  const email = Boolean(env.RESEND_API_KEY && env.NOTIFY_EMAIL_TO);
  return {
    telegram: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
    email,
    emailSandboxSender: email && !env.NOTIFY_EMAIL_FROM,
  };
}

/** No channel that reliably reaches a person: neither Telegram nor email from a real sender. */
export function notifyAtRisk(h: NotifyHealth): boolean {
  return !h.telegram && (!h.email || h.emailSandboxSender);
}
