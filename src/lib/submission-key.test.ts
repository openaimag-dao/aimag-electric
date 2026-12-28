import { describe, expect, it } from "vitest";

import { submissionKey } from "./submission-key";

const data = { submissionId: "a", turnstileToken: "t1", phone: "+7", message: "кабель" };

describe("submissionKey", () => {
  it("повтор той же отправки узнаётся, даже с новым токеном проверки", () => {
    expect(submissionKey("quote", { ...data, turnstileToken: "t2" })).toBe(
      submissionKey("quote", data)
    );
  });
  it("исправленная заявка, другая форма и новое заполнение — это другие заявки", () => {
    const key = submissionKey("quote", data);
    expect(submissionKey("quote", { ...data, phone: "+8" } as typeof data)).not.toBe(key);
    expect(submissionKey("dc-quote", data)).not.toBe(key);
    expect(submissionKey("quote", { ...data, submissionId: "b" })).not.toBe(key);
  });
  it("без номера отправки проверка не включается", () => {
    expect(submissionKey("quote", { ...data, submissionId: undefined })).toBeNull();
  });
});
