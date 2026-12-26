import { describe, expect, it } from "vitest";

import { notifyAtRisk, notifyHealth } from "./health";

describe("notifyHealth", () => {
  it("nothing configured is at risk", () => {
    const h = notifyHealth({});
    expect(h).toEqual({ telegram: false, email: false, emailSandboxSender: false });
    expect(notifyAtRisk(h)).toBe(true);
  });

  it("email from Resend's sandbox sender alone is at risk", () => {
    const h = notifyHealth({ RESEND_API_KEY: "k", NOTIFY_EMAIL_TO: "a@b" });
    expect(h.emailSandboxSender).toBe(true);
    expect(notifyAtRisk(h)).toBe(true);
  });

  it("email from an own sender, or Telegram, is fine", () => {
    expect(
      notifyAtRisk(
        notifyHealth({ RESEND_API_KEY: "k", NOTIFY_EMAIL_TO: "a@b", NOTIFY_EMAIL_FROM: "x <n@c>" })
      )
    ).toBe(false);
    expect(notifyAtRisk(notifyHealth({ TELEGRAM_BOT_TOKEN: "t", TELEGRAM_CHAT_ID: "1" }))).toBe(
      false
    );
  });
});
