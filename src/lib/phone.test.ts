import { describe, it, expect } from "vitest";
import { formatKzPhone, normalizePhone, whatsappChatUrl } from "./phone";

describe("normalizePhone", () => {
  it("folds +7, 8, and bare 7 prefixes to the same subscriber number", () => {
    expect(normalizePhone("+7 701 234 56 78")).toBe(normalizePhone("8 701 234 56 78"));
    expect(normalizePhone("8 701 234 56 78")).toBe(normalizePhone("87012345678"));
  });
  it("ignores spacing, dashes, and parens", () => {
    expect(normalizePhone("+7 (701) 234-56-78")).toBe(normalizePhone("+77012345678"));
  });
  it("returns null when there aren't enough digits for a real number", () => {
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
  it("returns the last 10 digits", () => {
    expect(normalizePhone("+77012345678")).toBe("7012345678");
  });
});

describe("formatKzPhone", () => {
  it("formats complete Kazakhstan numbers however they were typed", () => {
    for (const raw of ["87012345678", "7012345678", "+7(701)234-56-78", "7 701 234 5678"]) {
      expect(formatKzPhone(raw)).toBe("+7 701 234 56 78");
    }
    expect(formatKzPhone("87252521234")).toBe("+7 725 252 12 34");
  });

  it("leaves short, foreign or annotated numbers as typed", () => {
    for (const raw of ["7012", "52-12-34", "+998 90 123 45 67", "+7 701 234 56 78 доб. 12", ""]) {
      expect(formatKzPhone(raw)).toBe(raw);
    }
  });
});

describe("whatsappChatUrl", () => {
  it("builds a wa.me link from any way of writing a +7 number", () => {
    expect(whatsappChatUrl("8 (701) 234-56-78")).toBe("https://wa.me/77012345678");
    expect(whatsappChatUrl("+7 701 234 56 78")).toBe("https://wa.me/77012345678");
    expect(whatsappChatUrl("7012345678")).toBe("https://wa.me/77012345678");
  });

  it("prefills the message", () => {
    expect(whatsappChatUrl("87012345678", "Здравствуйте, Ali!")).toBe(
      "https://wa.me/77012345678?text=%D0%97%D0%B4%D1%80%D0%B0%D0%B2%D1%81%D1%82%D0%B2%D1%83%D0%B9%D1%82%D0%B5%2C%20Ali!"
    );
  });

  it("gives no link for incomplete or foreign numbers", () => {
    expect(whatsappChatUrl("+7 701")).toBeNull();
    expect(whatsappChatUrl("123")).toBeNull();
    expect(whatsappChatUrl("+49 30 1234567")).toBeNull();
  });
});
